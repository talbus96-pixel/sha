// Makes my.html, the personal version, from index.html: the same page, plus the files in my/.
// Run after changing index.html (tools/bump-version.mjs does it too):  node tools/make-personal.mjs
// Never edit my.html by hand: tests/check.mjs compares it with what this makes.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = f => `    <script src="my/${f}"></script>\n`;

const CHANGES = [
    ['<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Made from index.html by tools/make-personal.mjs. Do not edit here. -->\n'],
    ['    <link rel="manifest" href="manifest-sha.webmanifest">\n', '    <meta name="robots" content="noindex">\n    <link rel="manifest" href="manifest-my.webmanifest">\n'],
    ['    <link rel="stylesheet" href="css/style.css">\n', '    <link rel="stylesheet" href="css/style.css">\n    <link rel="stylesheet" href="my/my.css">\n'],
    // the additions join before the app starts…
    ['    <script src="js/dialogs.js"></script>\n', ['texts.js', 'access.js', 'technique.js', 'page.js'].map(script).join('') + '    <script src="js/dialogs.js"></script>\n'],
    // …and their buttons are connected once it has
    ['    <script src="js/app.js"></script>\n', '    <script src="js/app.js"></script>\n' + script('my.js')]
];

export function personalPage() {
    let html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    for (const [from, to] of CHANGES) {
        if (html.split(from).length !== 2) throw new Error(`index.html should have this line exactly once: ${from.trim()}`);
        html = html.replace(from, () => to);
    }
    return html;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    writeFileSync(path.join(ROOT, 'my.html'), personalPage());
    console.log('my.html made from index.html');
}
