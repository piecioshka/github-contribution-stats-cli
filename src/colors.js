const { styleText } = require('util');

let enabled = true;

function isColorSupported(stream = process.stdout) {
    if ('NO_COLOR' in process.env) {
        return false;
    }
    if ('FORCE_COLOR' in process.env) {
        return process.env.FORCE_COLOR !== '0';
    }
    return Boolean(stream.isTTY);
}

function setColorEnabled(value) {
    enabled = value;
}

function paint(format, text) {
    return enabled && isColorSupported()
        ? styleText(format, text, { validateStream: false })
        : text;
}

module.exports = {
    paint,
    setColorEnabled,
    isColorSupported
};
