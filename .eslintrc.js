module.exports = {
    extends: 'piecioshka',

    // https://eslint.org/docs/user-guide/configuring#specifying-environments
    env: {
        // browser: true,
        node: true,
        commonjs: true,
        es2022: true,
        // amd: true,
        mocha: true,
        // jasmine: true,
        jest: true,
        // jquery: true,
    },

    // https://eslint.org/docs/rules/
    rules: {
        'no-negated-condition': 'off',
        'require-jsdoc': 'off',
        'object-curly-newline': 'off',
        'no-console': 'off',
    },

    // List of global variables.
    globals: {
        fetch: 'readonly',
    },

    parserOptions: {
        ecmaVersion: 2022,

        // Support syntax ES2015 Import/Export
        sourceType: 'module'
    }
};
