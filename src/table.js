const SEPARATOR = '│';
// eslint-disable-next-line no-control-regex
const ANSI_REGEXP = /\u001b\[[0-9;]*m/g;

function visibleLength(text) {
    return text.replace(ANSI_REGEXP, '').length;
}

function pad(text, width, align) {
    const fill = ' '.repeat(width - visibleLength(text));
    return align === 'right' ? fill + text : text + fill;
}

function renderTable(rows, { align = [] } = {}) {
    const widths = [];
    rows.forEach((row) =>
        row.forEach((cell, i) => {
            widths[i] = Math.max(widths[i] || 0, visibleLength(cell));
        })
    );

    return rows
        .map((row) => {
            const cells = row.map((cell, i) => pad(cell, widths[i], align[i]));
            return `${SEPARATOR} ${cells.join(` ${SEPARATOR} `)} ${SEPARATOR}\n`;
        })
        .join('');
}

module.exports = { renderTable, visibleLength };
