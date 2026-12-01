const {
    fetchStats,
    parseCalendar,
    getStreaks,
    summarizeContributions
} = require('./github');

function day(ix, date, label) {
    return [
        `<td tabindex="0" data-ix="${ix}" data-date="${date}" id="contribution-day-component-${ix}" data-level="1" role="gridcell" class="ContributionCalendar-day"></td>`,
        `<tool-tip id="tooltip-${ix}" for="contribution-day-component-${ix}" popover="manual" class="sr-only">${label}</tool-tip>`
    ].join('\n');
}

const HTML = [
    '<table>',
    day(0, '2026-01-03', '1,234 contributions on January 3rd.'),
    day(1, '2026-01-01', '1 contribution on January 1st.'),
    day(2, '2026-01-02', 'No contributions on January 2nd.'),
    day(3, '2026-01-04', '2 contributions on January 4th.'),
    day(4, '2026-01-05', 'No contributions on January 5th.'),
    '<td class="ContributionCalendar-label">Mon</td>',
    '</table>'
].join('\n');

describe('github', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('parseCalendar reads days sorted by date with counts from tooltips', () => {
        expect(parseCalendar(HTML)).toEqual([
            { date: '2026-01-01', count: 1 },
            { date: '2026-01-02', count: 0 },
            { date: '2026-01-03', count: 1234 },
            { date: '2026-01-04', count: 2 },
            { date: '2026-01-05', count: 0 }
        ]);
    });

    test('getStreaks keeps current streak when today is empty', () => {
        const streaks = getStreaks(parseCalendar(HTML));
        const { currentStreak, longestStreak } = streaks;
        expect(currentStreak).toEqual({
            days: 2, start: '2026-01-03', end: '2026-01-04', unmeasurable: false
        });
        expect(longestStreak).toEqual(currentStreak);
    });

    test('getStreaks handles an empty list', () => {
        expect(getStreaks([]).currentStreak.days).toBe(0);
    });

    test('summarizeContributions finds total and busiest day', () => {
        expect(summarizeContributions(parseCalendar(HTML))).toEqual({
            busiestDay: { date: '2026-01-03', count: 1234 },
            start: '2026-01-01',
            end: '2026-01-05',
            total: 1237
        });
    });

    test('fetchStats throws USER_NOT_FOUND on 404', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue({ status: 404, ok: false });
        await expect(fetchStats('nobody')).rejects.toThrow('USER_NOT_FOUND');
    });

    test('fetchStats throws when markup cannot be parsed', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue({
            status: 200, ok: true, text: async () => '<div></div>'
        });
        await expect(fetchStats('piecioshka')).rejects.toThrow('CANNOT_PARSE_CONTRIBUTIONS');
    });

    test('fetchStats returns contributions, streaks and summary', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue({
            status: 200, ok: true, text: async () => HTML
        });
        const stats = await fetchStats('piecioshka');
        expect(stats.contributions).toHaveLength(5);
        expect(stats.currentStreak.days).toBe(2);
        expect(stats.summary.total).toBe(1237);
        expect(global.fetch.mock.calls[0][0]).toBe('https://github.com/users/piecioshka/contributions');
    });
});
