const js = require('@eslint/js');
const globals = require('globals');
const prettier = require('eslint-config-prettier');
const { builtinRules } = require('eslint/use-at-your-own-risk');
const piecioshkaRules = require('eslint-config-piecioshka/parts/rules');

// eslint-config-piecioshka targets ESLint 8; keep only rules ESLint 10 knows.
const supportedPiecioshkaRules = Object.fromEntries(
    Object.entries(piecioshkaRules).filter(([name]) => builtinRules.has(name))
);

module.exports = [
    { ignores: ['coverage/', 'dist/', 'tmp/', 'demo/'] },
    js.configs.recommended,
    {
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: { ...globals.node }
        },
        rules: {
            ...supportedPiecioshkaRules,
            'no-negated-condition': 'off',
            'no-magic-numbers': [
                'warn',
                {
                    ignore: [-1, 0, 1, 2],
                    ignoreArrayIndexes: true,
                    ignoreDefaultValues: true
                }
            ],
            // JSON from the GitHub API uses snake_case keys.
            camelcase: ['error', { properties: 'never' }],
            'no-console': 'off'
        }
    },
    {
        files: ['**/*.spec.js'],
        languageOptions: { globals: { ...globals.jest } },
        rules: {
            'no-magic-numbers': 'off',
            'max-lines-per-function': 'off',
            'max-statements': 'off',
            'no-undefined': 'off'
        }
    },
    // Formatting is Prettier's job.
    prettier
];
