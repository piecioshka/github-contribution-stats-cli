const colors = require('colors');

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
            ? colors.cyan(`${streak.days} days ${parseRange(streak)}`)
            : '<unmeasurable>'
    ];
}

function parseLongestStreak(streak) {
    return [
        '- Longest streak',
        (!streak.unmeasurable)
            ? colors.magenta(`${streak.days} days ${parseRange(streak)}`)
            : '<unmeasurable>'
    ];
}

function parseSummary(summary) {
    return [
        [
            '- Busiest day',
            summary.busiestDay
                ? colors.red(`${summary.busiestDay.count} contributions (${summary.busiestDay.date})`)
                : 'unknown'
        ],
        [
            '- Total contributions',
            summary.total
                ? colors.yellow(`${summary.total} contributions`)
                : 'unknown'
        ]
    ];
}

module.exports = {
    parseContributions,
    parseCurrentStreak,
    parseLongestStreak,
    parseSummary
};
