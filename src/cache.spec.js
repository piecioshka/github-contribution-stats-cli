const fs = require('fs');
const path = require('path');
const {
    FOREVER,
    getCacheDir,
    getDefaultTtlHours,
    readCache,
    writeCache
} = require('./cache');

const HOUR = 3600000;
const URL = 'https://github.com/users/x/contributions';

describe('cache', () => {
    const env = { ...process.env };
    let dir = null;

    beforeEach(() => {
        const root = path.join(__dirname, '..', 'tmp');
        fs.mkdirSync(root, { recursive: true });
        dir = fs.mkdtempSync(path.join(root, 'cache-spec-'));
        process.env = { ...env, XDG_CACHE_HOME: dir };
        delete process.env.NO_CACHE;
        delete process.env.CACHE_TTL_HOURS;
    });

    afterEach(() => {
        fs.rmSync(dir, { recursive: true, force: true });
        process.env = { ...env };
    });

    test('stores entries under XDG_CACHE_HOME', () => {
        expect(getCacheDir())
            .toBe(path.join(dir, 'github-contribution-stats'));
    });

    test('returns a fresh entry and drops a stale one', () => {
        writeCache(URL, '<html>');
        expect(readCache(URL, 1)).toBe('<html>');
        expect(readCache(URL, 1, Date.now() + (2 * HOUR))).toBeNull();
    });

    test('keeps entries forever with TTL 0', () => {
        writeCache(URL, '<html>');
        const muchLater = Date.now() + (1000 * HOUR);
        expect(readCache(URL, FOREVER, muchLater)).toBe('<html>');
    });

    test('NO_CACHE=true skips reading and writing', () => {
        process.env.NO_CACHE = 'true';
        writeCache(URL, '<html>');
        expect(fs.existsSync(getCacheDir())).toBe(false);
    });

    test('ignores a corrupted entry', () => {
        writeCache(URL, '<html>');
        const [file] = fs.readdirSync(getCacheDir());
        fs.writeFileSync(path.join(getCacheDir(), file), 'null');
        expect(readCache(URL, FOREVER)).toBeNull();
    });

    test('CACHE_TTL_HOURS: empty string means default, 0 means forever', () => {
        process.env.CACHE_TTL_HOURS = '';
        expect(getDefaultTtlHours()).toBe(1);
        process.env.CACHE_TTL_HOURS = '0';
        expect(getDefaultTtlHours()).toBe(0);
    });
});
