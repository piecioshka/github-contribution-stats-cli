const { paint } = require('./colors');

const BAR_WIDTH = 24;
const FILLED_CHAR = '\u2588';
const EMPTY_CHAR = '\u2591';
const SEPARATOR = '\u2502';

function renderBar(count, maxCount) {
    const filled = maxCount ? Math.round(BAR_WIDTH * count / maxCount) : 0;
    return FILLED_CHAR.repeat(filled) + EMPTY_CHAR.repeat(BAR_WIDTH - filled);
}

function parseContributions(list, days) {
    const croppedList = list.slice(-days);
    const counts = croppedList.map((item) => item.count);
    const maxCount = Math.max(0, ...counts);
    const countWidth = Math.max(0, ...counts.map((c) => String(c).length));

    return croppedList
        .map(({ date, count }) => [
            '',
            ` ${date} `,
            ` ${String(count).padStart(countWidth)} `,
            ` ${renderBar(count, maxCount)} `,
            ''
        ].join(SEPARATOR))
        .map((line) => `${line}\n`)
        .join('');
}

function parseRange(range) {
    if (!range.start) {
        return '';
    }
    return `(${range.start} - ${range.end})`;
}

function parseCurrentStreak(streak) {
    return [
        '- Current streak',
        (!streak.unmeasurable)
            ? paint('cyan', `${streak.days} days ${parseRange(streak)}`)
            : '<unmeasurable>'
    ];
}

function parseLongestStreak(streak) {
    return [
        '- Longest streak (all time)',
        (!streak.unmeasurable)
            ? paint('magenta', `${streak.days} days ${parseRange(streak)}`)
            : '<unmeasurable>'
    ];
}

function parseBusiestDay(busiestDay) {
    return [
        '- Busiest day (all time)',
        busiestDay
            ? paint('red', `${busiestDay.count} contributions (${busiestDay.date})`)
            : 'unknown'
    ];
}

function parseTotal(label, summary) {
    return [
        `- Contributions, ${label}`,
        summary && summary.start
            ? paint('yellow', `${summary.total} ${parseRange(summary)}`)
            : 'unknown'
    ];
}

function parseTotals(totals = {}, year = '') {
    return [
        parseTotal('last year', totals.lastYear),
        parseTotal(year || 'this year', totals.thisYear),
        parseTotal('all time', totals.allTime)
    ];
}

module.exports = {
    parseContributions,
    parseCurrentStreak,
    parseLongestStreak,
    parseBusiestDay,
    parseTotals
};
