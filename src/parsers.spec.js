const {
    parseContributions,
    parseCurrentStreak,
    parseLongestStreak,
    parseBusiestDay,
    parseTotals
} = require('./parsers');

describe('parsers', () => {
    describe('parseContributions', () => {
        test('should return histogram string from contributions', () => {
            const contributions = [
                { date: '2026-01-01', count: 5 },
                { date: '2026-01-02', count: 10 },
                { date: '2026-01-03', count: 3 }
            ];
            const result = parseContributions(contributions, 3);
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);
        });

        test('should crop list to specified number of days', () => {
            const contributions = [
                { date: '2026-01-01', count: 5 },
                { date: '2026-01-02', count: 10 },
                { date: '2026-01-03', count: 3 },
                { date: '2026-01-04', count: 7 }
            ];
            const result = parseContributions(contributions, 2);
            expect(typeof result).toBe('string');
            // Should only show last 2 days
            expect(result.includes('2026-01-03')).toBe(true);
            expect(result.includes('2026-01-04')).toBe(true);
        });

        test('should draw no bar for days without contributions', () => {
            const result = parseContributions(
                [
                    { date: '2026-01-01', count: 0 },
                    { date: '2026-01-02', count: 4 }
                ],
                2
            );
            const [zeroLine, fullLine] = result.trim().split('\n');
            expect(zeroLine).toBe(`│ 2026-01-01 │ 0 │ ${'░'.repeat(24)} │`);
            expect(fullLine).toBe(`│ 2026-01-02 │ 4 │ ${'█'.repeat(24)} │`);
        });

        test('should handle empty contributions', () => {
            const result = parseContributions([], 5);
            expect(typeof result).toBe('string');
        });
    });

    describe('parseCurrentStreak', () => {
        test('should format measurable streak', () => {
            const streak = {
                days: 10,
                start: '2026-01-01',
                end: '2026-01-10',
                unmeasurable: false
            };
            const result = parseCurrentStreak(streak);
            expect(Array.isArray(result)).toBe(true);
            expect(result[0]).toBe('Current streak');
            expect(result[1]).toContain('10 days');
            expect(result[1]).toContain('2026-01-01');
            expect(result[1]).toContain('2026-01-10');
        });

        test('should handle unmeasurable streak', () => {
            const streak = {
                unmeasurable: true
            };
            const result = parseCurrentStreak(streak);
            expect(Array.isArray(result)).toBe(true);
            expect(result[0]).toBe('Current streak');
            expect(result[1]).toBe('<unmeasurable>');
        });

        test('should handle streak without start date', () => {
            const streak = {
                days: 0,
                unmeasurable: false
            };
            const result = parseCurrentStreak(streak);
            expect(Array.isArray(result)).toBe(true);
            expect(result[1]).toContain('0 days');
        });
    });

    describe('parseLongestStreak', () => {
        test('should format measurable streak', () => {
            const streak = {
                days: 20,
                start: '2025-12-01',
                end: '2025-12-20',
                unmeasurable: false
            };
            const result = parseLongestStreak(streak);
            expect(Array.isArray(result)).toBe(true);
            expect(result[0]).toBe('Longest streak (all time)');
            expect(result[1]).toContain('20 days');
            expect(result[1]).toContain('2025-12-01');
            expect(result[1]).toContain('2025-12-20');
        });

        test('should handle unmeasurable streak', () => {
            const streak = {
                unmeasurable: true
            };
            const result = parseLongestStreak(streak);
            expect(Array.isArray(result)).toBe(true);
            expect(result[0]).toBe('Longest streak (all time)');
            expect(result[1]).toBe('<unmeasurable>');
        });
    });

    describe('parseBusiestDay', () => {
        test('should format busiest day', () => {
            const result = parseBusiestDay({ date: '2026-01-05', count: 15 });
            expect(result[0]).toBe('Busiest day (all time)');
            expect(result[1]).toContain('15 contributions (2026-01-05)');
        });

        test('should handle missing busiest day', () => {
            expect(parseBusiestDay(null)[1]).toBe('unknown');
        });
    });

    describe('parseTotals', () => {
        const summary = (total) => ({
            total,
            start: '2026-01-01',
            end: '2026-01-05'
        });

        test('should format three periods with date ranges', () => {
            const result = parseTotals(
                {
                    lastYear: summary(100),
                    thisYear: summary(50),
                    allTime: summary(0)
                },
                '2026'
            );
            expect(result.map(([label]) => label)).toEqual([
                'Contributions, last year',
                'Contributions, 2026',
                'Contributions, all time'
            ]);
            expect(result[0][1]).toContain('100 (2026-01-01 - 2026-01-05)');
            expect(result[2][1]).toContain('0 (2026-01-01 - 2026-01-05)');
        });

        test('should handle missing totals', () => {
            const result = parseTotals();
            expect(result.map(([, value]) => value)).toEqual([
                'unknown',
                'unknown',
                'unknown'
            ]);
        });
    });
});
