const {
    FOREVER,
    getDefaultTtlHours,
    readCache,
    writeCache
} = require('./cache');

const CONTRIBUTIONS_URL = 'https://github.com/users/{login}/contributions';
const USER_API_URL = 'https://api.github.com/users/{login}';
const USER_AGENT = 'github-contribution-stats-cli';
// GitHub launched in 2008, so no account has contributions before that year.
const FALLBACK_FIRST_YEAR = 2008;
const PARALLEL_REQUESTS = 4;
const HTTP_NOT_FOUND = 404;
const HTTP_TOO_MANY_REQUESTS = 429;
const YEAR_LENGTH = 4;
const ISO_DATE_LENGTH = 10;

const DAY_CELL_REGEXP = /<td\b[^>]*\bContributionCalendar-day\b[^>]*>/g;
const TOOLTIP_REGEXP =
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g;
const COUNT_REGEXP = /^([\d,]+)\s+contributions?\b/i;

function readAttribute(tag, name) {
    const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
    return match ? match[1] : null;
}

function parseCount(label) {
    const match = label.trim().match(COUNT_REGEXP);
    return match ? Number(match[1].replace(/,/g, '')) : 0;
}

function parseTooltips(html) {
    const counts = new Map();
    for (const [, id, label] of html.matchAll(TOOLTIP_REGEXP)) {
        counts.set(id, parseCount(label));
    }
    return counts;
}

function parseCalendar(html) {
    const counts = parseTooltips(html);
    const contributions = [];

    for (const [tag] of html.matchAll(DAY_CELL_REGEXP)) {
        const date = readAttribute(tag, 'data-date');
        if (date) {
            const id = readAttribute(tag, 'id');
            contributions.push({ date, count: counts.get(id) || 0 });
        }
    }

    return contributions.sort((a, b) => a.date.localeCompare(b.date));
}

function createStreak() {
    return { days: 0, start: null, end: null, unmeasurable: false };
}

function getStreaks(contributions) {
    if (contributions.length === 0) {
        return { currentStreak: createStreak(), longestStreak: createStreak() };
    }

    const start = contributions[0].date;
    const end = contributions[contributions.length - 1].date;
    let currentStreak = createStreak();
    let longestStreak = createStreak();

    contributions.forEach(({ date, count }) => {
        if (count > 0) {
            currentStreak.days += 1;
            currentStreak.end = date;
            currentStreak.start = currentStreak.start || date;
            if (currentStreak.days >= longestStreak.days) {
                longestStreak = { ...currentStreak };
            }
        } else if (date !== end) {
            // Today without contributions does not break the streak yet.
            currentStreak = createStreak();
        }
    });

    if (currentStreak.start === start && currentStreak.end === end) {
        currentStreak.unmeasurable = true;
        longestStreak.unmeasurable = true;
    }

    return { currentStreak, longestStreak };
}

function summarizeContributions(contributions) {
    let busiestDay = null;
    let total = 0;

    contributions.forEach((day) => {
        if (day.count > 0 && (!busiestDay || day.count > busiestDay.count)) {
            busiestDay = day;
        }
        total += day.count;
    });

    return {
        busiestDay,
        start: contributions.length ? contributions[0].date : null,
        end: contributions.length
            ? contributions[contributions.length - 1].date
            : null,
        total
    };
}

function toLocalIsoDate(date) {
    const pad = (value) => String(value).padStart(2, '0');
    const month = pad(date.getMonth() + 1);
    return `${date.getFullYear()}-${month}-${pad(date.getDate())}`;
}

function cropToRange(contributions, from, to) {
    return contributions.filter(({ date }) => date >= from && date <= to);
}

function assertResponseOk(response) {
    if (response.status === HTTP_NOT_FOUND) {
        throw new Error('USER_NOT_FOUND');
    }
    if (response.status === HTTP_TOO_MANY_REQUESTS) {
        const retryAfter =
            response.headers && response.headers.get('retry-after');
        const error = new Error('RATE_LIMITED');
        error.retryAfter = retryAfter ? Number(retryAfter) : null;
        throw error;
    }
    if (!response.ok) {
        throw new Error(`CANNOT_FETCH_DATA (HTTP ${response.status})`);
    }
}

async function fetchText(url, ttlHours = getDefaultTtlHours()) {
    const cached = readCache(url, ttlHours);
    if (cached !== null) {
        return cached;
    }

    const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT }
    });
    assertResponseOk(response);
    const body = await response.text();
    writeCache(url, body);
    return body;
}

async function fetchCalendar(login, query = '', ttlHours = null) {
    const url = CONTRIBUTIONS_URL.replace('{login}', encodeURIComponent(login));
    const html = await fetchText(url + query, ttlHours ?? getDefaultTtlHours());
    const contributions = parseCalendar(html);

    if (contributions.length === 0) {
        throw new Error(
            'CANNOT_PARSE_CONTRIBUTIONS (GitHub markup may have changed)'
        );
    }
    return contributions;
}

function fetchYear(login, year, currentYear) {
    // Past years do not change any more, so they are cached forever.
    const ttlHours = year < currentYear ? FOREVER : null;
    const query = `?from=${year}-01-01&to=${year}-12-31`;
    return fetchCalendar(login, query, ttlHours);
}

async function fetchAccountCreatedAt(login) {
    const url = USER_API_URL.replace('{login}', encodeURIComponent(login));
    try {
        const user = JSON.parse(await fetchText(url, FOREVER));
        return user && typeof user.created_at === 'string'
            ? user.created_at.slice(0, ISO_DATE_LENGTH)
            : null;
    } catch {
        // The REST API has a low anonymous rate limit; fall back silently.
        return null;
    }
}

async function mapInBatches(items, size, fn) {
    const results = [];
    for (let i = 0; i < items.length; i += size) {
        const batch = items.slice(i, i + size);
        results.push(...(await Promise.all(batch.map(fn))));
    }
    return results;
}

function range(first, last) {
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

async function fetchAllTime(login, today) {
    const createdAt = await fetchAccountCreatedAt(login);
    const firstYear = createdAt
        ? Number(createdAt.slice(0, YEAR_LENGTH))
        : FALLBACK_FIRST_YEAR;
    const currentYear = Number(today.slice(0, YEAR_LENGTH));
    const years = range(firstYear, currentYear);
    const calendars = await mapInBatches(years, PARALLEL_REQUESTS, (year) =>
        fetchYear(login, year, currentYear)
    );
    const all = calendars.flat();
    const from = createdAt || all.find((day) => day.count > 0)?.date || today;

    return cropToRange(all, from, today);
}

async function fetchStats(login, { now = new Date() } = {}) {
    const today = toLocalIsoDate(now);
    const [lastYear, allTime] = await Promise.all([
        fetchCalendar(login),
        fetchAllTime(login, today)
    ]);
    const lastYearDays = cropToRange(lastYear, '0000-00-00', today);
    const thisYear = cropToRange(
        allTime,
        `${today.slice(0, YEAR_LENGTH)}-01-01`,
        today
    );
    const allTimeSummary = summarizeContributions(allTime);

    return {
        contributions: lastYearDays,
        ...getStreaks(allTime),
        busiestDay: allTimeSummary.busiestDay,
        totals: {
            lastYear: summarizeContributions(lastYearDays),
            thisYear: summarizeContributions(thisYear),
            allTime: allTimeSummary
        }
    };
}

module.exports = {
    fetchStats,
    parseCalendar,
    getStreaks,
    summarizeContributions,
    toLocalIsoDate
};
