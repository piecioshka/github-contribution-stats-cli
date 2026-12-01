const CONTRIBUTIONS_URL = 'https://github.com/users/{login}/contributions';
const USER_AGENT = 'github-contribution-stats-cli';

const DAY_CELL_REGEXP = /<td\b[^>]*\bContributionCalendar-day\b[^>]*>/g;
const TOOLTIP_REGEXP = /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g;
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
        if (!date) {
            continue;
        }
        const id = readAttribute(tag, 'id');
        contributions.push({ date, count: counts.get(id) || 0 });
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

async function fetchContributionsHtml(login) {
    const url = CONTRIBUTIONS_URL.replace('{login}', encodeURIComponent(login));
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

    if (response.status === 404) {
        throw new Error('USER_NOT_FOUND');
    }
    if (!response.ok) {
        throw new Error(`CANNOT_FETCH_DATA (HTTP ${response.status})`);
    }
    return response.text();
}

async function fetchStats(login) {
    const html = await fetchContributionsHtml(login);
    const contributions = parseCalendar(html);

    if (contributions.length === 0) {
        throw new Error('CANNOT_PARSE_CONTRIBUTIONS (GitHub markup may have changed)');
    }

    return {
        contributions,
        ...getStreaks(contributions),
        summary: summarizeContributions(contributions)
    };
}

module.exports = {
    fetchStats,
    parseCalendar,
    getStreaks,
    summarizeContributions
};
