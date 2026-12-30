// Automatic checks for Sha. Run with:  node tests/check.mjs
// No installs needed. Each check prints ✓ or ✗; the script exits with an error if any fail,
// so GitHub can mark a change as broken before it reaches the live app.
//
// Optional: node tests/check.mjs --base <git ref>
//   Also checks that CACHE_VERSION in service-worker.js was bumped if any app file changed
//   since that ref (GitHub runs this for pull requests).

import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { personalPage } from '../tools/make-personal.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
let failed = 0;

function check(name, fn) {
    try {
        const problems = fn() || [];
        if (problems.length) {
            failed++;
            console.log(`✗ ${name}`);
            problems.slice(0, 30).forEach(p => console.log(`    - ${p}`));
            if (problems.length > 30) console.log(`    … and ${problems.length - 30} more`);
        } else {
            console.log(`✓ ${name}`);
        }
    } catch (e) {
        failed++;
        console.log(`✗ ${name}\n    - ${e.message}`);
    }
}

// ---------- the offline file (service worker) ----------

const sw = read('service-worker.js');
const swVersion = (sw.match(/CACHE_VERSION\s*=\s*'([^']+)'/) || [])[1];
const appFiles = [...(sw.match(/APP_FILES\s*=\s*\[([\s\S]*?)\]/) || [, ''])[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

check('service-worker.js is not empty and has a CACHE_VERSION', () => {
    const p = [];
    if (sw.trim().length < 200) p.push('service-worker.js is empty or almost empty — the app will not work offline');
    if (!swVersion) p.push('no CACHE_VERSION found');
    if (!appFiles.length) p.push('no APP_FILES list found');
    return p;
});

check('every file in the offline list exists', () =>
    appFiles.filter(f => f !== './').filter(f => !existsSync(path.join(ROOT, f))).map(f => `${f} is listed but missing`));

check('every file index.html loads is in the offline list', () => {
    const html = read('index.html');
    const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => './' + m[1].replace(/^\.\//, ''));
    return [...new Set(refs)].filter(f => !appFiles.includes(f)).map(f => `${f} is used by index.html but not in APP_FILES`);
});

// ---------- the code itself ----------

const jsFiles = ['service-worker.js', ...readdirJs('js'), ...readdirJs('my')];
function readdirJs(dir) {
    return execFileSync('ls', [path.join(ROOT, dir)], { encoding: 'utf8' })
        .split('\n').filter(f => f.endsWith('.js')).map(f => `${dir}/${f}`);
}

check('every JavaScript file is valid (no typos that stop the app)', () => {
    const p = [];
    for (const f of jsFiles) {
        try { new vm.Script(read(f), { filename: f }); } catch (e) { p.push(`${f}: ${e.message}`); }
    }
    return p;
});

check('no JavaScript file is empty', () =>
    jsFiles.filter(f => statSync(path.join(ROOT, f)).size === 0).map(f => `${f} is empty`));

// Scripts without a wrapper (the app-*.js files and app.js) share one space for names. Declaring the
// same name at the top of two files, or a name the browser already uses for itself, stops the app.
const BROWSER_NAMES = ['stop', 'close', 'open', 'print', 'focus', 'blur', 'find', 'alert', 'confirm', 'prompt',
    'name', 'status', 'length', 'top', 'parent', 'self', 'frames', 'opener', 'event', 'origin', 'screen', 'history',
    'location', 'navigator', 'document', 'window', 'scroll', 'scrollTo', 'scrollBy', 'postMessage', 'fetch', 'external'];
check('no name is declared twice across the scripts, or clashes with the browser', () => {
    const p = [], seen = {};
    for (const f of [...readdirJs('js'), ...readdirJs('my')]) {
        for (const m of read(f).matchAll(/^(?:const|let|var|(?:async\s+)?function\*?)\s+([\w$]+)/gm)) {
            const n = m[1];
            if (seen[n]) p.push(`'${n}' is declared in both ${seen[n]} and ${f}`);
            else seen[n] = f;
            if (BROWSER_NAMES.includes(n)) p.push(`${f}: '${n}' is a name the browser already uses; pick another`);
        }
    }
    return p;
});

check('index.html loads every script in js/', () => {
    const html = read('index.html');
    return readdirJs('js').filter(f => !html.includes(`src="${f}"`)).map(f => `${f} exists but index.html doesn't load it`);
});

// ---------- two versions: the public one (index.html) and the personal one (my.html, my/) ----------

const myFiles = [...(sw.match(/MY_FILES\s*=\s*\[([\s\S]*?)\]/) || [, ''])[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

check('my.html is up to date with index.html', () =>
    read('my.html') === personalPage() ? [] : ['run: node tools/make-personal.mjs (never edit my.html by hand)']);

check('everything the personal version adds exists and is in its offline list', () => {
    const p = myFiles.filter(f => !existsSync(path.join(ROOT, f))).map(f => `${f} is listed but missing`);
    const refs = [...read('my.html').matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => './' + m[1]);
    refs.filter(f => !appFiles.includes(f) && !myFiles.includes(f)).forEach(f => p.push(`${f} is used by my.html but not in MY_FILES`));
    readdirJs('my').filter(f => !refs.includes('./' + f)).forEach(f => p.push(`${f} exists but my.html doesn't load it`));
    return p;
});

check('the public version has no trace of the Wim Hof method', () =>
    ['index.html', 'css/style.css', 'manifest-sha.webmanifest', 'service-worker.js', ...readdirJs('js')]
        .filter(f => /wim[\s-]*hof|וים הוף|Вим[а-я]* Хоф/i.test(read(f))).map(f => `${f} mentions it: it belongs in my/`));

// ---------- the gentle technique stays gentle ----------

check("'wake' (long breath in, short breath out) stays gentle: one steady rhythm, no holds, not fast, never completely full lungs", () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/programs.js') + ';globalThis.P = Programs;', sandbox);
    const P = sandbox.P, p = [];
    const paces = P.TECHNIQUES.wake.controls[0].options.map(o => o[0]);
    for (const pace of [...paces, 'unknown']) {
        const steps = P.build({ technique: 'wake', wake: { pace } }).cycle;
        if (steps.map(s => s.kind).join() !== 'in,out') { p.push(`${pace}: only one breath in and one breath out are allowed`); continue; }
        const [i, o] = steps;
        if (!(i.secs > o.secs)) p.push(`${pace}: the breath in should be the longer one`);
        if (!(i.to < 1)) p.push(`${pace}: fills the lungs completely`);
        if (60 / (i.secs + o.secs) > 10.01) p.push(`${pace}: faster than 10 breaths a minute`);
    }
    return p;
});

check("'nostril' goes in left, out right, in right, out left, with no holds", () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/programs.js') + ';globalThis.P = Programs;', sandbox);
    const order = sandbox.P.build({ technique: 'nostril', nostril: { seconds: 4 } }).cycle.map(s => s.label).join();
    return order === 'step.in.left,step.out.right,step.in.right,step.out.left' ? [] : [`the order is ${order}`];
});

check('4-7-8 is a short exercise: it stops by itself after a few rounds (never more than 6)', () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/programs.js') + ';globalThis.P = Programs;', sandbox);
    const P = sandbox.P, p = [];
    const paces = P.TECHNIQUES.windDown.controls.find(c => c.key === 'pace').options.map(o => o[0]);
    for (const pace of paces) for (const rounds of [undefined, null, 0, 2, 4, 6, 7, 500, 'x']) {
        const prog = P.build({ technique: 'windDown', windDown: { pace, rounds } });
        const line = P.timeline(prog), end = prog.rounds * P.cycleSeconds(prog);
        if (!(prog.rounds >= 2 && prog.rounds <= 6)) p.push(`${pace}, rounds ${rounds}: gives ${prog.rounds} rounds`);
        else if (!line.stepAt(end - 0.1) || line.stepAt(end + 0.1)) p.push(`${pace}, rounds ${rounds}: doesn't stop after ${prog.rounds} rounds`);
    }
    return p;
});

check('"My own rhythm" is never faster than 15 breaths a minute, whatever was saved', () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/programs.js') + ';globalThis.P = Programs;', sandbox);
    const P = sandbox.P;
    return [[1, 0, 1, 0], [1, 0, 2.5, 0], [1, 1, 1, 0], [2, 0, 2, 0], [4, 0, 6, 0]]
        .filter(pattern => P.cycleSeconds(P.build({ technique: 'custom', custom: { pattern } })) < 4).map(p => p.join('-') + ' is too fast');
});

check('every technique that holds the breath has a word of caution, in every language', () => {
    const src = read('js/programs.js') + ';globalThis.Research = { add() {} };' + read('my/technique.js') + ';globalThis.P = Programs;';
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(src, sandbox);
    const P = sandbox.P, strings = loadStrings({ mine: true }), p = [];
    const defaults = { sigh: {}, box: { count: 4 }, nostril: { seconds: 4 }, wake: {}, wimhof: { breaths: 30, rounds: 3 }, coherent: { seconds: 5 }, windDown: {} };
    for (const id of Object.keys(P.TECHNIQUES)) {
        const prog = P.build({ ...defaults, technique: id });
        const holds = (prog.cycle || prog.list).some(s => s.kind === 'holdIn' || s.kind === 'holdOut');
        if (holds) for (const l of Object.keys(strings)) if (!strings[l][`${id}.caution`]) p.push(`'${id}.caution' missing in ${l}`);
    }
    return p;
});

check('the owner\'s private key is not in the app', () =>
    ['index.html', 'my.html', 'service-worker.js', ...readdirJs('js'), ...readdirJs('my')].filter(f => /#owner=[\w-]{20,}|\bd:\s*'[\w-]{40,}'/.test(read(f)))
        .map(f => `${f} seems to contain the owner's private key: remove it and make a new pair of keys`));

// ---------- light and dark ----------

check('every theme has its colours, and the dark ones are marked dark both in style.css and in the app', () => {
    const css = read('css/style.css');
    const ids = [...read('js/app-settings.js').match(/const THEMES = \[([\s\S]*?)\n\]/)[1].matchAll(/id: '(\w+)'/g)].map(m => m[1]);
    const dark = [...read('js/app-menu.js').match(/const DARK_THEMES = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
    const p = ids.length ? [] : ['no themes found in THEMES'];
    dark.filter(id => !ids.includes(id)).forEach(id => p.push(`'${id}' is in DARK_THEMES but not in THEMES`));
    for (const id of ids) {
        const block = (css.match(new RegExp(`\\[data-theme="${id}"\\] \\{([^}]*)\\}`)) || [])[1];
        if (!block) { p.push(`'${id}' has no colours in style.css`); continue; }
        const want = dark.includes(id) ? 'dark' : 'light';
        if (!block.includes(`color-scheme: ${want};`)) p.push(`'${id}' should say "color-scheme: ${want};" in style.css`);
    }
    return p;
});

// ---------- translations ----------

// The texts of the public version, or with { mine: true } those of the personal one.
function loadStrings({ mine = false } = {}) {
    // Run i18n.js in a sandbox and pull out its STRINGS table.
    const src = read('js/i18n.js').replace('const STRINGS = {', 'const STRINGS = globalThis.__STRINGS = {');
    const sandbox = { navigator: { languages: ['en'] }, document: {} };
    vm.createContext(sandbox);
    vm.runInContext(src + (mine ? read('my/texts.js') : ''), sandbox);
    return sandbox.__STRINGS;
}
const STRINGS = loadStrings(), MY_STRINGS = loadStrings({ mine: true });
const langs = Object.keys(STRINGS);

check('Hebrew and Russian have every English text', () => {
    const p = [];
    for (const l of langs.filter(l => l !== 'en')) {
        for (const k of Object.keys(MY_STRINGS.en)) if (!(k in MY_STRINGS[l])) p.push(`'${k}' missing in ${l}`);
        if (STRINGS[l]['notes.questions'].length !== STRINGS.en['notes.questions'].length) p.push(`'notes.questions' has a different number of questions in ${l}`);
    }
    return p;
});

check('no text exists only in Hebrew or Russian (a likely typo in the key)', () => {
    const p = [];
    for (const l of langs.filter(l => l !== 'en')) {
        for (const k of Object.keys(MY_STRINGS[l])) if (!(k in MY_STRINGS.en)) p.push(`'${k}' in ${l} but not in English`);
    }
    return p;
});

check('every text the page asks for (data-i18n) exists', () => {
    const p = [];
    for (const f of ['index.html', 'my/page.js']) {
        const texts = f.startsWith('my') ? MY_STRINGS : STRINGS;
        for (const m of read(f).matchAll(/data-i18n(?:-html|-aria)?="([^"]+)"/g)) {
            if (!(m[1] in texts.en)) p.push(`${f}: '${m[1]}'`);
        }
    }
    return [...new Set(p)];
});

check('every text the code asks for with t(\'…\') exists', () => {
    const p = [];
    for (const f of [...readdirJs('js').filter(f => f !== 'js/i18n.js'), ...readdirJs('my')]) {
        const texts = f.startsWith('my') ? MY_STRINGS : STRINGS;
        for (const m of read(f).matchAll(/\bt\('([a-zA-Z0-9_.-]+)'/g)) {
            // keys ending in '.' are built from pieces, like t('amb.' + id): skip those
            if (!m[1].endsWith('.') && !(m[1] in texts.en)) p.push(`${f}: '${m[1]}'`);
        }
    }
    return [...new Set(p)];
});

check('the tour and the questionnaire have all their texts', () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/survey.js') + ';globalThis.S = Survey;', sandbox);
    const stops = [...read('js/tour.js').matchAll(/\{ key: '(\w+)'/g)].map(m => m[1]);
    const keys = stops.flatMap(k => [`tour.${k}.title`, `tour.${k}.text`]);
    for (const q of sandbox.S.QUESTIONS) keys.push(`survey.q.${q.id}`, `survey.msg.${q.id}`, ...(q.options || []).map(o => `survey.${q.id}.${o}`));
    keys.push('survey.copied', 'survey.thanks', 'survey.msg.title', 'survey.msg.pass', 'survey.feel.low', 'survey.feel.high');
    const p = keys.filter(k => !(k in STRINGS.en)).map(k => `'${k}'`);
    for (const [, id] of read('js/tour.js').matchAll(/target: '#([\w-]+)'/g)) if (!read('index.html').includes(`id="${id}"`)) p.push(`the tour points at #${id}, which isn't in index.html`);
    if (!stops.length || stops.length > 6) p.push(`the tour has ${stops.length} stops; it should stay at 6 or fewer`);
    return p;
});

// ---------- the Learn page ----------

check('Learn: every article is complete in every language, and its links and sources exist', () => {
    const sandbox = { I18n: { t: k => k, has: () => false } };
    vm.createContext(sandbox);
    vm.runInContext(read('js/programs.js') + read('js/research.js') + read('my/technique.js') + ';globalThis.P = Programs; globalThis.R = Research;', sandbox);
    const { ARTICLES, SOURCES } = sandbox.R, p = [], used = new Set();
    for (const [id, a] of Object.entries(ARTICLES)) {
        const tech = a.kind === 'tech';
        if (tech !== !!sandbox.P.TECHNIQUES[id]) p.push(`${id}: kind 'tech' is for techniques, and only for them`);
        if (tech && ![1, 2, 3].includes(a.level)) p.push(`${id}: level must be 1, 2 or 3`);
        a.sources.forEach(s => { used.add(s); if (!SOURCES[s]) p.push(`${id}: unknown source '${s}'`); });
        if (!a.sources.length) p.push(`${id}: has no source`);
        a.related.forEach(r => { if (!ARTICLES[r]) p.push(`${id}: related article '${r}' doesn't exist`); });
        for (const l of langs) {
            for (const f of [...(tech ? [] : ['title']), 'short', 'tested', 'found', ...(a.en.note ? ['note'] : [])]) {
                if (!a[l] || !a[l][f]) { p.push(`${id}: '${f}' missing in ${l}`); continue; }
                for (const m of a[l][f].matchAll(/\[\[(\w+)(\|)?/g)) {
                    const to = ARTICLES[m[1]];
                    if (!to) p.push(`${id} (${l}): links to '${m[1]}', which doesn't exist`);
                    else if ((to.kind === 'tech') === !!m[2]) p.push(`${id} (${l}): '${m[1]}': write [[id]] for a technique (its name is filled in) and [[id|words]] for any other article`);
                }
            }
        }
    }
    for (const id of Object.keys(sandbox.P.TECHNIQUES)) if (!ARTICLES[id]) p.push(`technique '${id}' has no article`);
    for (const s of Object.keys(SOURCES)) if (!used.has(s)) p.push(`source '${s}' isn't used`);
    return p;
});

// ---------- CACHE_VERSION bumped? (only with --base) ----------

const baseIdx = process.argv.indexOf('--base');
if (baseIdx > -1) {
    const base = process.argv[baseIdx + 1];
    check(`CACHE_VERSION was bumped (compared with ${base})`, () => {
        const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: ROOT, encoding: 'utf8' })
            .split('\n').filter(Boolean);
        const appChanged = changed.filter(f => [...appFiles, ...myFiles].includes('./' + f) && f !== 'service-worker.js');
        if (!appChanged.length) return [];
        const oldSw = execFileSync('git', ['show', `${base}:service-worker.js`], { cwd: ROOT, encoding: 'utf8' });
        const oldVersion = (oldSw.match(/CACHE_VERSION\s*=\s*'([^']+)'/) || [])[1];
        return oldVersion === swVersion
            ? [`app files changed (${appChanged.join(', ')}) but CACHE_VERSION is still '${swVersion}'. Run: node tools/bump-version.mjs`]
            : [];
    });
}

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
