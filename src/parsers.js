const colors = require('colors');

const BAR_WIDTH = 60;
const BAR_CHAR = '#';

function parseContributions(list, days) {
    const croppedList = list.slice(-days);
    const maxCount = Math.max(0, ...croppedList.map((item) => item.count));

    return croppedList
        .map(({ date, count }) => {
            const filled = maxCount
                ? Math.round(BAR_WIDTH * count / maxCount)
                : 0;
            const bar = BAR_CHAR.repeat(filled).padEnd(BAR_WIDTH);
            return `  ${date} | ${bar} | ${count}\n`;
        })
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
