const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const TOOL_NAME = 'github-contribution-stats';
const KEY_LENGTH = 32;
const MS_PER_HOUR = 3600000;
const DEFAULT_TTL_HOURS = 1;
const FOREVER = 0;

function getCacheDir() {
    const base =
        process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
    return path.join(base, TOOL_NAME);
}

function isCacheDisabled() {
    return process.env.NO_CACHE === 'true' || process.env.NO_CACHE === '1';
}

function getDefaultTtlHours() {
    const value = process.env.CACHE_TTL_HOURS;
    // An empty string means "not set", not 0 (forever).
    if (typeof value !== 'string' || value.trim() === '') {
        return DEFAULT_TTL_HOURS;
    }
    const hours = Number(value);
    return Number.isFinite(hours) && hours >= 0 ? hours : DEFAULT_TTL_HOURS;
}

function getCachePath(url) {
    const hash = crypto.createHash('sha256').update(url).digest('hex');
    return path.join(getCacheDir(), `${hash.slice(0, KEY_LENGTH)}.json`);
}

function isFresh(entry, ttlHours, now) {
    if (ttlHours === FOREVER) {
        return true;
    }
    return now - Date.parse(entry.savedAt) < ttlHours * MS_PER_HOUR;
}

function readCache(url, ttlHours, now = Date.now()) {
    if (isCacheDisabled()) {
        return null;
    }
    try {
        const entry = JSON.parse(fs.readFileSync(getCachePath(url), 'utf8'));
        const isValid =
            entry !== null &&
            typeof entry === 'object' &&
            entry.url === url &&
            typeof entry.body === 'string';
        return isValid && isFresh(entry, ttlHours, now) ? entry.body : null;
    } catch {
        return null;
    }
}

function writeCache(url, body, headers = {}) {
    if (isCacheDisabled()) {
        return;
    }
    try {
        fs.mkdirSync(getCacheDir(), { recursive: true });
        const entry = { url, savedAt: new Date().toISOString(), headers, body };
        fs.writeFileSync(getCachePath(url), JSON.stringify(entry));
    } catch {
        // A read-only or full disk must not break the CLI.
    }
}

module.exports = {
    FOREVER,
    getCacheDir,
    getDefaultTtlHours,
    readCache,
    writeCache
};
