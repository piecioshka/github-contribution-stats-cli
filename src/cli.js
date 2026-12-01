const minimist = require('minimist');

const fetcher = require('./index');
const fetchPackageMetadata = require('./pkg');
const { paint, setColorEnabled } = require('./colors');
const {
    parseContributions,
    parseCurrentStreak,
    parseLongestStreak,
    parseBusiestDay,
    parseTotals,
    renderSummary
} = require('./parsers');

const DEFAULT_DAYS = 20;
const EXIT_FAILURE = 1;
const EXIT_USAGE = 2;

const ARGV_OPTIONS = {
    boolean: ['help', 'version', 'color', 'cache'],
    string: ['days'],
    alias: { d: 'days', h: 'help', v: 'version' },
    default: { color: true, cache: true }
};

function showHelp() {
    console.log(`Usage: github-contribution-stats <login> [options]

Shows GitHub contributions of <login>: a bar chart of recent days,
streaks, the busiest day and totals for last year, this year and all time.

Options:
  -d, --days <n>  Number of recent days in the bar chart (default: ${DEFAULT_DAYS})
  --no-color      Disable colors (also: NO_COLOR environment variable)
  --no-cache      Fetch fresh data from GitHub (also: NO_CACHE=true)
  -v, --version   Show version number
  -h, --help      Show this help

Cache:
  Responses are cached in $XDG_CACHE_HOME/github-contribution-stats
  (default: ~/.cache/github-contribution-stats). Past years are kept
  forever, everything else for CACHE_TTL_HOURS (default: 1, 0 = forever).

Examples:
  github-contribution-stats piecioshka
  github-contribution-stats piecioshka -d 30`);
}

function parseDays(value) {
    if (typeof value === 'undefined') {
        return DEFAULT_DAYS;
    }
    const days = Number(value);
    return Number.isInteger(days) && days > 0 ? days : null;
}

function describeError(err, login) {
    if (err.message === 'USER_NOT_FOUND') {
        return `user "${login}" not found on GitHub`;
    }
    if (err.message === 'RATE_LIMITED') {
        const wait = err.retryAfter ? ` in ${err.retryAfter} s` : ' later';
        return `GitHub rate limit reached (HTTP 429), try again${wait}`;
    }
    if (err.message === 'fetch failed') {
        const cause = err.cause && err.cause.code ? ` (${err.cause.code})` : '';
        return `cannot reach GitHub${cause}`;
    }
    return err.message;
}

function fail(message, exitCode) {
    console.error(paint('red', `Error: ${message}`));
    process.exitCode = exitCode;
}

function render(stats, days) {
    console.log(parseContributions(stats.contributions, days));

    const items = [
        parseCurrentStreak(stats.currentStreak),
        parseLongestStreak(stats.longestStreak),
        parseBusiestDay(stats.busiestDay),
        ...parseTotals(stats.totals, String(new Date().getFullYear()))
    ];
    console.log(renderSummary(items));
}

function exitQuietlyOnClosedPipe() {
    // `github-contribution-stats x | head` closes stdout early.
    process.stdout.on('error', (err) => {
        if (err.code !== 'EPIPE') {
            throw err;
        }
        process.exit(0);
    });
}

function applyGlobalOptions(argv) {
    exitQuietlyOnClosedPipe();
    setColorEnabled(argv.color);
    if (!argv.cache) {
        process.env.NO_CACHE = 'true';
    }
}

// Returns true when the command was fully handled (help, version, errors).
async function handleMetaCommands(argv, login, days) {
    if (argv.version) {
        console.log((await fetchPackageMetadata()).version);
        return true;
    }
    if (argv.help || !login) {
        showHelp();
        process.exitCode = argv.help ? 0 : EXIT_USAGE;
        return true;
    }
    if (days === null) {
        fail(
            `--days must be a positive integer, got "${argv.days}"`,
            EXIT_USAGE
        );
        return true;
    }
    return false;
}

async function run(args) {
    const argv = minimist(args, ARGV_OPTIONS);
    const login = String(argv._[0] || '');
    const days = parseDays(argv.days);

    applyGlobalOptions(argv);
    if (await handleMetaCommands(argv, login, days)) {
        return;
    }

    const pkg = await fetchPackageMetadata();
    console.log(
        `GitHub contributions statistics: ${paint(['bold', 'blue'], login)}`
    );
    console.log(paint('gray', `Version: ${pkg.version}\n`));

    try {
        render(await fetcher({ login }), days);
    } catch (err) {
        fail(describeError(err, login), EXIT_FAILURE);
    }
}

module.exports = { run };
