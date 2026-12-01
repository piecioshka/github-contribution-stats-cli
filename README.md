# github-contribution-stats-cli 🔨

<!-- prettier-ignore-start -->
[![cli-available](https://badgen.net/static/cli/available/?icon=terminal)](#usage-)
[![license](https://badgen.net/github/license/piecioshka/github-contribution-stats-cli)](https://piecioshka.mit-license.org)
[![github-ci](https://github.com/piecioshka/github-contribution-stats-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/github-contribution-stats-cli/actions/workflows/ci.yml)
<!-- prettier-ignore-end -->

> CLI to read GitHub contributions and streaks of any user, straight in the terminal 📊

[![github-contribution-stats - demo](demo/github-contribution-stats.png)](demo/github-contribution-stats.gif)

## Features ✨

- 🔑 No token needed _(reads the public contribution calendar, the same numbers as on the GitHub profile)_
- 📊 Bar chart of the most recent days _(`-d` sets how many)_
- 🔥 Current streak and the longest streak in the whole history
- 🏆 Busiest day of all time
- 📅 Totals for the last year, the current year and all time, each with its date range
- ⚡ Disk cache _(past years are fetched once, a repeated run takes well under a second)_
- 🎨 Colors that respect `NO_COLOR`, `FORCE_COLOR` and `--no-color`
- 🪶 One runtime dependency

## Installation 📦

```bash
npm install -g github:piecioshka/github-contribution-stats-cli
```

> [!NOTE]
>
> The package is not published to the npm registry, it installs straight from GitHub. Requires Node.js 20.12 or newer.

## Usage 🚀

```bash
github-contribution-stats <login> [options]
```

```bash
github-contribution-stats piecioshka         # last 20 days in the chart
github-contribution-stats piecioshka -d 30   # last 30 days in the chart
github-contribution-stats piecioshka --no-cache
```

Run `github-contribution-stats --help` for all options.

## Contributing 🤝

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License 📄

[The MIT License](https://piecioshka.mit-license.org) @ 2019
