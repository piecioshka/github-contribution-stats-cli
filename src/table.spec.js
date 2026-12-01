const { renderTable, visibleLength } = require('./table');

describe('table', () => {
    test('pads columns and aligns them', () => {
        const result = renderTable(
            [
                ['a', '1'],
                ['bbb', '22']
            ],
            {
                align: ['left', 'right']
            }
        );
        expect(result).toBe('│ a   │  1 │\n│ bbb │ 22 │\n');
    });

    test('ignores ANSI colors when measuring width', () => {
        expect(visibleLength('\u001b[31mabc\u001b[39m')).toBe(3);
    });

    test('returns empty string for no rows', () => {
        expect(renderTable([])).toBe('');
    });
});
