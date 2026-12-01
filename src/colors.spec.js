const { paint, setColorEnabled, isColorSupported } = require('./colors');

describe('colors', () => {
    const env = { ...process.env };

    afterEach(() => {
        process.env = { ...env };
        setColorEnabled(true);
    });

    test('NO_COLOR disables colors', () => {
        process.env.NO_COLOR = '';
        expect(isColorSupported({ isTTY: true })).toBe(false);
    });

    test('FORCE_COLOR enables colors without a TTY', () => {
        delete process.env.NO_COLOR;
        process.env.FORCE_COLOR = '1';
        expect(isColorSupported({ isTTY: false })).toBe(true);
        expect(paint('red', 'x')).toBe('\u001b[31mx\u001b[39m');
    });

    test('setColorEnabled(false) returns plain text', () => {
        delete process.env.NO_COLOR;
        process.env.FORCE_COLOR = '1';
        setColorEnabled(false);
        expect(paint('red', 'x')).toBe('x');
    });
});
