// The notebook: pages to write on, kept only on this phone, and pages that are never kept and end in fire.
//
// It fills the whole screen (#notes) and has three stages:
//   1. home: one question to think about (never a form: it can be swapped, or ignored), a blank page, a page to
//      burn, and the pages written so far.
//   2. a page: saves itself while you write. A page to burn is never written to the phone's storage at all.
//   3. after the fire: one line saying the page is gone. Burning is also how a kept page is deleted.
// Texts are in i18n.js under 'notes.*'; the questions are the list 'notes.questions'.
// app.js opens it (openNotes). The personal version (my/) adds topics with useTopics().
const Notes = (() => {
    const KEY = 'sha.notes.v1';   // [{ id, title, body, q, cat, src, created, updated }]; title, cat and src: older pages and topics
    const SEARCH_FROM = 7;        // pages; with fewer, looking is quicker than searching
    const t = (key, vars) => I18n.t(key, vars);
    const $ = id => document.getElementById(id);
    const root = () => $('notes');
    const isOpen = () => !root().hidden;

    let pages = [], current = null, burning = false;   // current: the open page; { burn: true } for one that is never kept
    let stage = 'home', saveTimer = null, asked = 0, topic = null;
    let topics = [];                                   // ids; their names are 'notes.topic.<id>'

    function load() {
        try {
            const list = JSON.parse(localStorage.getItem(KEY));
            pages = Array.isArray(list) ? list.filter(n => n && typeof n.id === 'string' && typeof n.body === 'string') : [];
        } catch (e) { pages = []; }
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(pages)); return true; } catch (e) { return false; }
    }

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function showStage(name) {
        stage = name;
        ['home', 'page', 'gone'].forEach(s => { $('notes-' + s).hidden = s !== name; });
        $('btn-notes-close').hidden = name === 'page';
        $('btn-notes-back').hidden = name !== 'page';
        $('notes-title').textContent = t(name === 'page' && current.burn ? 'notes.burnPage' : 'notes.title');
        root().scrollTop = 0;
    }

    // ---------- 1. home ----------

    const questions = () => t('notes.questions');
    // a different question every day, and the next one in the list when asked for another
    const todaysQuestion = () => Math.floor(Date.now() / 86400000) % questions().length;
    const nextQuestion = () => { asked = (asked + 1) % questions().length; return questions()[asked]; };

    const topicOf = n => (topics.includes(n.cat) ? n.cat : topics[topics.length - 1]);
    const dateOf = ms => new Date(ms).toLocaleDateString(I18n.lang, { day: 'numeric', month: 'short', year: 'numeric' });

    function goHome() {
        current = null;
        $('notes-question').textContent = questions()[asked];
        renderPages();
        showStage('home');
    }

    function renderPages() {
        $('notes-mine').hidden = !pages.length;
        $('btn-notes-copy').hidden = $('btn-notes-export').hidden = !pages.length;
        $('notes-search').hidden = pages.length < SEARCH_FROM;
        $('notes-search').placeholder = t('notes.search');
        if ($('notes-search').hidden) $('notes-search').value = '';
        renderTopics();
        const find = $('notes-search').value.trim().toLowerCase();
        const shown = pages
            .filter(n => (!topic || topicOf(n) === topic) && (!find || [n.title, n.q, n.body, n.src].join(' ').toLowerCase().includes(find)))
            .sort((a, b) => b.updated - a.updated);
        $('notes-list').replaceChildren(...shown.map(n => {
            // the first line stands for the page, as on a real one; what follows is a taste of the rest
            const lines = [n.title, ...n.body.split('\n')].map(l => (l || '').trim()).filter(Boolean);
            const row = el('button', 'notes-item');
            const first = el('strong', '', lines[0] || n.q || '…');
            const rest = el('span', '', lines.slice(1).join(' '));
            first.dir = rest.dir = 'auto';
            row.append(first, rest, el('small', '', dateOf(n.updated)));
            row.addEventListener('click', () => openPage(n));
            return row;
        }));
        $('notes-none').hidden = shown.length > 0;
    }

    function renderTopics() {
        $('notes-topics').hidden = !topics.length;
        if (!topics.length) return;
        $('notes-topics').replaceChildren(...[null, ...topics].map(id => {
            const chip = el('button', 'chip' + (topic === id ? ' selected' : ''), t('notes.topic.' + (id || 'all')));
            chip.setAttribute('aria-pressed', topic === id);
            chip.addEventListener('click', () => { topic = id; renderPages(); });
            return chip;
        }));
    }

    // ---------- 2. a page ----------

    function newPage(question = '') {
        openPage({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), title: '', body: '', q: question, cat: topic || 'page', src: '', created: Date.now(), updated: Date.now(), isNew: true });
    }
    function newBurnPage() {
        openPage({ burn: true, title: '', body: '', q: '' });
    }

    function openPage(page) {
        current = page;
        const text = $('notes-text');
        text.value = page.body;
        text.placeholder = t(page.burn ? 'notes.burnHint' : 'notes.pageHint');
        // the keyboard's own spelling marks would send some eyes elsewhere, and a burnt page shouldn't teach it words
        text.spellcheck = !page.burn;
        $('notes-page-title').hidden = !page.title;
        $('notes-page-title').value = page.title || '';
        $('notes-burn-line').hidden = !page.burn;
        $('btn-notes-burn-now').hidden = !page.burn;
        $('btn-notes-burn-kept').hidden = page.burn;
        $('notes-saved').textContent = '';
        $('notes-topic-row').hidden = page.burn || !topics.length;
        if (!$('notes-topic-row').hidden) {
            $('notes-topic').replaceChildren(...topics.map(id => { const o = el('option', '', t('notes.topic.' + id)); o.value = id; return o; }));
            $('notes-topic').value = topicOf(page);
            $('notes-source').value = page.src || '';
        }
        showQuestion();
        refreshBurn();
        showStage('page');
        if (!page.body) text.focus();
    }

    function showQuestion() {
        $('notes-asked').hidden = !current.q;
        $('notes-asked-text').textContent = current.q || '';
        $('btn-notes-ask').hidden = !!current.q;
    }
    function setQuestion(q) {
        current.q = q;
        showQuestion();
        if (!current.isNew || current.body.trim()) touch();   // a question alone isn't a page yet
    }

    const refreshBurn = () => {
        const empty = !$('notes-text').value.trim();
        $('btn-notes-burn-now').disabled = empty;
        $('btn-notes-burn-kept').hidden = current.burn || empty;
    };

    // Saves a moment after the typing stops. A page to burn stays in this variable only.
    function touch() {
        if (!current) return;
        current.body = $('notes-text').value;
        refreshBurn();
        if (current.burn) return;
        if (!$('notes-page-title').hidden) current.title = $('notes-page-title').value;
        if (!$('notes-topic-row').hidden) {
            current.cat = $('notes-topic').value;
            current.src = $('notes-source').value.trim();
        }
        current.updated = Date.now();
        if (current.isNew) {
            delete current.isNew;
            pages.push(current);
            // ask the browser not to clear this away when the phone is short of space
            if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        }
        $('notes-saved').textContent = '';
        clearTimeout(saveTimer);
        saveTimer = setTimeout(flush, 500);
    }
    function flush() {
        if (!saveTimer) return;
        clearTimeout(saveTimer);
        saveTimer = null;
        $('notes-saved').textContent = t(save() ? 'notes.saved' : 'notes.notSaved');
    }

    function leavePage() {
        if (burning) return;
        if (current.burn) {
            if (current.body.trim() && !window.confirm(t('notes.leaveConfirm'))) return;
            $('notes-text').value = '';
        } else {
            flush();
            // an emptied page is not worth keeping
            if (!current.isNew && !current.body.trim() && !(current.title || '').trim() && !current.src) forget(current);
        }
        goHome();
        $('btn-notes-new').focus();
    }

    function forget(page) {
        clearTimeout(saveTimer);
        saveTimer = null;
        pages = pages.filter(n => n !== page);
        return save();
    }

    // ---------- 3. the fire ----------

    async function burn() {
        if (burning || !current) return;
        if (!current.burn) {
            if (!window.confirm(t('notes.burnConfirm'))) return;
            forget(current);   // gone from the phone before the first flame
        }
        burning = true;
        $('notes-text').blur();
        root().classList.add('burning');
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(done => setTimeout(done, 700));   // fades (style.css)
        else await fire($('notes-paper'), $('notes-fire'));
        $('notes-text').value = '';
        $('notes-paper').style.clipPath = '';
        root().classList.remove('burning');
        burning = false;
        current = null;
        showStage('gone');
        $('btn-notes-gone').focus();
    }

    // The page burns from the bottom up: its lower edge is cut to an uneven line that climbs, and the canvas over it
    // draws the glowing edge and the sparks that rise from it.
    const FIRE_SECONDS = 3.4, EDGE_POINTS = 90, ROOM = 60;   // ROOM: px around the page where sparks can fly (as in style.css)
    function fire(paper, canvas) {
        const w = paper.offsetWidth, h = paper.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = w + 2 * ROOM, ch = h + 2 * ROOM;
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
        canvas.style.width = cw + 'px';
        canvas.style.height = ch + 'px';
        const ctx = canvas.getContext('2d');
        const phase = Array.from({ length: 4 }, () => Math.random() * 7);
        // how far the line runs ahead or behind at each point: slow waves and small teeth
        const uneven = (x, s) => 20 * Math.sin(x * 4.1 + phase[0] + s * 0.7) + 11 * Math.sin(x * 11 + phase[1] - s) + 4 * Math.sin(x * 37 + phase[2]) + 2.5 * Math.sin(x * 83 + phase[3]) + 1.8 * Math.sin(x * 157 + phase[0]);
        const sparks = [];
        return new Promise(done => {
            const began = performance.now();
            let last = began;
            const frame = now => {
                const s = (now - began) / 1000, dt = Math.min(0.05, (now - last) / 1000);
                last = now;
                const p = Math.min(1, s / FIRE_SECONDS);
                const base = h + 40 - (h + 90) * (0.35 * p + 0.65 * p * p);   // catches slowly, then goes
                const edge = Array.from({ length: EDGE_POINTS + 1 }, (_, i) => [w * i / EDGE_POINTS, base + uneven(i / EDGE_POINTS, s)]);
                paper.style.clipPath = `polygon(0 0, 100% 0, ${edge.slice().reverse().map(([x, y]) => `${x.toFixed(1)}px ${Math.min(h, Math.max(0, y)).toFixed(1)}px`).join(', ')})`;

                ctx.setTransform(dpr, 0, 0, dpr, ROOM * dpr, ROOM * dpr);
                ctx.clearRect(-ROOM, -ROOM, cw, ch);
                ctx.save();
                ctx.beginPath();
                ctx.rect(0, 0, w, h);
                ctx.clip();
                const line = (color, width, lift, blur) => {
                    ctx.beginPath();
                    ctx.moveTo(-20, edge[0][1] - lift);
                    edge.forEach(([x, y]) => ctx.lineTo(x, y - lift));
                    ctx.lineTo(w + 20, edge[EDGE_POINTS][1] - lift);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = width;
                    ctx.shadowColor = color;
                    ctx.shadowBlur = blur * dpr;   // shadows are measured in the screen's own pixels
                    ctx.stroke();
                };
                ctx.lineJoin = 'round';
                // the paper goes brown before the flame reaches it: only the soft shadow of a line drawn far off the page
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(-20, -20);
                edge.forEach(([x, y]) => ctx.lineTo(x, y));
                ctx.lineTo(w + 20, -20);
                ctx.clip();
                ctx.shadowOffsetY = 2 * ch * dpr;
                line('rgba(116, 66, 30, 0.55)', 46, 2 * ch, 34);
                line('rgba(74, 38, 18, 0.7)', 16, 2 * ch, 14);
                ctx.restore();
                line('rgba(34, 20, 13, 0.92)', 5, 2, 3);           // charred
                line('#ff7a2a', 3, 0, 10);                           // the glow
                line('#ffd98a', 1.1, -0.5, 3);
                ctx.restore();

                if (p < 1) for (let i = 0; i < 2; i++) {
                    const [x, y] = edge[Math.floor(Math.random() * edge.length)];
                    if (y < h && y > 0) sparks.push({ x, y, vx: (Math.random() - 0.5) * 26, vy: -30 - Math.random() * 70, age: 0, life: 0.6 + Math.random() * 0.9, r: 0.7 + Math.random() * 1.3 });
                }
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const k = sparks[i];
                    k.age += dt;
                    if (k.age > k.life) { sparks.splice(i, 1); continue; }
                    k.x += (k.vx + 14 * Math.sin(k.age * 6 + k.y * 0.05)) * dt;
                    k.y += k.vy * dt;
                    const left = 1 - k.age / k.life;
                    ctx.beginPath();
                    ctx.arc(k.x, k.y, k.r, 0, 7);
                    ctx.fillStyle = left > 0.35 ? `rgba(255, ${Math.round(120 + 110 * left)}, 70, ${left})` : `rgba(130, 120, 115, ${left * 1.6})`;
                    ctx.fill();
                }
                if (p < 1 || sparks.length) requestAnimationFrame(frame);
                else { ctx.clearRect(-ROOM, -ROOM, cw, ch); done(); }
            };
            requestAnimationFrame(frame);
        });
    }

    // ---------- a copy of the notebook ----------

    const say = text => { $('notes-copy-status').textContent = text; };

    $('btn-notes-copy').addEventListener('click', async () => {
        const text = pages.slice().sort((a, b) => b.updated - a.updated)
            .map(n => [dateOf(n.updated), n.title, n.q, n.src, n.body.trim()].filter(Boolean).join('\n')).join('\n\n---\n\n');
        try { await navigator.clipboard.writeText(text); say(t('notes.copied')); } catch (e) { say(t('notes.copyFailed')); }
    });

    $('btn-notes-export').addEventListener('click', () => {
        const link = el('a');
        link.href = URL.createObjectURL(new Blob([JSON.stringify(pages, null, 2)], { type: 'application/json' }));
        link.download = `sha-notebook-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        say(t('notes.exported'));
    });

    $('btn-notes-import').addEventListener('click', () => $('notes-file').click());
    $('notes-file').addEventListener('change', async e => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
            const list = JSON.parse(await file.text());
            if (!Array.isArray(list)) throw new Error('not a notebook');
            const have = new Set(pages.map(n => n.id));
            const added = list.filter(n => n && typeof n.id === 'string' && typeof n.body === 'string' && !have.has(n.id))
                .map(n => ({ id: n.id, title: String(n.title || ''), body: n.body, q: String(n.q || ''), cat: String(n.cat || 'page'), src: String(n.src || ''), created: +n.created || Date.now(), updated: +n.updated || Date.now() }));
            pages.push(...added);
            if (!save()) { load(); renderPages(); return say(t('notes.notSaved')); }
            renderPages();
            say(t(added.length ? 'notes.imported' : 'notes.nothingNew', { n: added.length }));
        } catch (err) { say(t('notes.badFile')); }
    });

    // ---------- open / close ----------

    // While the on-screen keyboard is up, the notebook takes only the part of the screen above it.
    const viewport = window.visualViewport;
    function fit() {
        const covered = viewport && isOpen() && viewport.scale < 1.05 && window.innerHeight - viewport.height > 80;
        root().style.height = covered ? viewport.height + 'px' : '';
        root().style.top = covered ? viewport.offsetTop + 'px' : '';
        root().classList.toggle('typing', !!covered);
    }
    if (viewport) ['resize', 'scroll'].forEach(type => viewport.addEventListener(type, fit));

    function open() {
        load();
        asked = todaysQuestion();
        topic = null;
        $('notes-search').value = '';
        $('notes-keep').open = false;
        say('');
        root().hidden = false;
        goHome();
    }

    function close() {
        if (!isOpen() || stage === 'page') return;
        root().hidden = true;
        fit();
    }

    // one step back: from a page to the notebook, from the notebook to the app
    function back() {
        if (stage === 'page') leavePage();
        else close();
    }

    $('btn-notes-close').addEventListener('click', close);
    $('btn-notes-back').addEventListener('click', leavePage);
    $('btn-notes-other').addEventListener('click', () => { $('notes-question').textContent = nextQuestion(); });
    $('btn-notes-answer').addEventListener('click', () => newPage(questions()[asked]));
    $('btn-notes-new').addEventListener('click', () => newPage());
    $('btn-notes-burn').addEventListener('click', newBurnPage);
    $('btn-notes-ask').addEventListener('click', () => setQuestion(nextQuestion()));
    $('btn-notes-ask-other').addEventListener('click', () => setQuestion(nextQuestion()));
    $('btn-notes-ask-none').addEventListener('click', () => setQuestion(''));
    $('btn-notes-burn-now').addEventListener('click', burn);
    $('btn-notes-burn-kept').addEventListener('click', burn);
    $('btn-notes-gone').addEventListener('click', () => { goHome(); $('btn-notes-new').focus(); });
    $('notes-search').addEventListener('input', renderPages);
    ['notes-text', 'notes-page-title', 'notes-source'].forEach(id => $(id).addEventListener('input', touch));
    $('notes-topic').addEventListener('change', touch);
    // never lose the last words
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

    return { open, close, back, isOpen, useTopics: ids => { topics = ids; } };
})();
