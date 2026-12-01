# Contributing

## Setup

```bash
git clone https://github.com/piecioshka/github-contribution-stats-cli.git
cd github-contribution-stats-cli
npm install
node bin/cli.js piecioshka
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm test` | Runs unit tests (Jest) |
| `npm run coverage` | Runs tests with a coverage report |
| `npm run lint` | Runs ESLint |
| `npm run format` | Formats all files with Prettier |
| `npm run format:check` | Checks formatting without changing files |
| `npm run ci` | Runs everything CI runs: `format:check`, `lint` and `test` |

The husky `pre-push` hook runs `npm run ci`, the same steps as the GitHub Actions workflow (Node.js 20, 22 and 24).

## How it works

- `src/github.js` downloads `https://github.com/users/<login>/contributions` (no token needed) and parses the calendar: every day is a `<td class="ContributionCalendar-day" data-date="...">` cell, its count is in the matching `<tool-tip for="...">` label (`"12 contributions on ..."`). If GitHub changes this markup, the CLI fails with `CANNOT_PARSE_CONTRIBUTIONS`.
- The page without parameters covers the last year (GitHub pads it to full weeks, so it is 365-371 days). Calendar years come from `?from=YYYY-01-01&to=YYYY-12-31`, and days after today are cropped.
- "All time" starts at the account creation date from `https://api.github.com/users/<login>`. That endpoint allows 60 anonymous requests per hour; when it fails, the CLI starts from 2008 (GitHub launch year) and the totals stay the same.
- `src/cache.js` stores responses in `$XDG_CACHE_HOME/github-contribution-stats` (fallback `~/.cache/github-contribution-stats`), one JSON file per URL named after 32 characters of its SHA-256. Past years and the account creation date are kept forever, everything else for `CACHE_TTL_HOURS` hours (default 1, `0` means forever). `--no-cache` or `NO_CACHE=true` skips the cache.
- GitHub answers too many requests with HTTP 429 and `Retry-After`; the CLI reports it and exits with code 1. Years already downloaded stay in the cache.

## Exit codes

| Code | Meaning                                                   |
| ---- | --------------------------------------------------------- |
| `0`  | Success, also `--help` and `--version`                    |
| `1`  | GitHub error: user not found, network failure, rate limit |
| `2`  | Usage error: missing login, invalid `--days`              |

## Demo

The GIF is recorded with [VHS](https://github.com/charmbracelet/vhs) from `demo/github-contribution-stats.tape`:

```bash
vhs demo/github-contribution-stats.tape
```

Then cut a static poster from the fullest frame with ImageMagick, for example:

```bash
magick 'demo/github-contribution-stats.gif[<frame>]' -coalesce -strip -colors 128 demo/github-contribution-stats.png
```
