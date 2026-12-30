// Practice history: a small log kept on the phone, and the calm "Your practice" screen.
// Nothing is sent anywhere. The screen shows what you did, never what you missed.
const Stats = (() => {
    const KEY = 'breathe.history.v1';
    const MAX_ENTRIES = 3000;
    const WEEKS = 5;
    const GOOD_WEEK = 4; // sessions in one week that make it a good week
    const t = (k, v) => I18n.t(k, v);

    function load() {
        try {
            const list = JSON.parse(localStorage.getItem(KEY));
            return Array.isArray(list) ? list : [];
        } catch (e) { return []; }
    }

    function save(list) {
        try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX_ENTRIES))); } catch (e) {}
    }

    // entry: { tech, secs, breaths, holds, detail, start }
    // Seconds are rounded down, the same way the live timer and the "Well done" screen show them,
    // so the journal never disagrees with them by a second.
    // 'at' is when the session was logged (used to bucket it by day); 'start' is when it
    // actually began, kept separately so a session that runs past midnight still lands on
    // the day it was practised, and so the journal can show "when" apart from "how long".
    function add(entry) {
        const list = load();
        list.push({
            at: Date.now(),
            tech: entry.tech,
            secs: Math.floor(entry.secs),
            breaths: entry.breaths || 0,
            holds: (entry.holds || []).map(Math.floor),
            detail: entry.detail,
            start: entry.start || (Date.now() - Math.floor(entry.secs) * 1000)
        });
        save(list);
    }

    function clear() {
        try { localStorage.removeItem(KEY); } catch (e) {}
    }

    // One-time fix, run once per phone: a bug dropped the "detail" field on every entry
    // until now, so nothing recorded its pace/pattern. Box and Coherent are the only
    // techniques this app has ever logged without it that we can state with confidence
    // (the owner confirmed: Box at 5 s, and Coherent at 5.5 s — back when it had no
    // technique of its own and was saved as Custom). Everything else is left untouched.
    function fixMissingDetail() {
        const FLAG = 'breathe.history.detailFixed.v1';
        try {
            if (localStorage.getItem(FLAG)) return;
            const list = load();
            let changed = false;
            list.forEach(e => {
                if (e.detail !== undefined) return;
                if (e.tech === 'box') { e.detail = { count: 5 }; changed = true; }
                else if (e.tech === 'custom') { e.tech = 'coherent'; e.detail = { seconds: 5.5 }; changed = true; }
            });
            if (changed) save(list);
            localStorage.setItem(FLAG, '1');
        } catch (err) {}
    }
    fixMissingDetail();

    const pad = n => String(n).padStart(2, '0');
    const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const minutes = secs => Math.round(secs / 60);

    function summarise(list, now = new Date()) {
        const byDay = {};
        const byTech = {};
        const lastDetail = {};
        let secs = 0, breaths = 0, bestHold = 0;
        list.forEach(e => {
            const k = dayKey(new Date(e.at));
            byDay[k] = (byDay[k] || 0) + e.secs;
            byTech[e.tech] = (byTech[e.tech] || 0) + e.secs;
            if (e.detail !== undefined) lastDetail[e.tech] = e.detail; // list is chronological, so the last one wins
            secs += e.secs;
            breaths += e.breaths;
            (e.holds || []).forEach(h => { bestHold = Math.max(bestHold, h); });
        });
        return { byDay, byTech, lastDetail, secs, breaths, bestHold, sessions: list.length };
    }

    // How a technique was set up, in the same short form shown elsewhere in the app.
    // Box: seconds per side. Cyclic sighing / Coherent / Wind Down: their usual summary.
    // Custom: the quick-pattern name if it matches one, otherwise the stage lengths.
    function formatDetail(id, detail) {
        if (detail === undefined) return '';
        if (id === 'custom') {
            const quick = Programs.QUICK_PATTERNS.find(q => q.pattern.every((v, i) => v === detail[i]));
            if (quick) return t('quick.' + quick.id);
            return Programs.ltr(detail.filter(n => n > 0).map(Programs.fmt).join('-'));
        }
        const tech = Programs.TECHNIQUES[id];
        return tech && tech.summary ? tech.summary(detail) : '';
    }

    function weekStart(date, firstDay) {
        const d = startOfDay(date);
        return addDays(d, -((d.getDay() - firstDay + 7) % 7));
    }

    const fmtTime = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
    // Wraps an embedded LTR number (like a time) so it reads correctly inside an RTL sentence.
    const iso = s => `\u2066${s}\u2069`;

    // A session's start, as a clock time ("14:32"), in the phone's own language and format.
    const clockTime = ms => new Intl.DateTimeFormat(I18n.lang, { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));

    // "Today", "Yesterday", or a short date — never a bare number, so it can never be mistaken
    // for the clock time next to it.
    function dayLabel(d, now) {
        const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
        if (diff === 0) return t('stats.today');
        if (diff === 1) return t('stats.yesterday');
        return d.toLocaleDateString(I18n.lang, { weekday: 'short', day: 'numeric', month: 'short' });
    }

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function techName(id) {
        if (id === 'notice') return t('notice.title');
        if (id === 'custom') return t('custom');
        // the last one: an exercise this version doesn't have (the journal is shared with the personal version)
        return Programs.text(id, 'name') || t('stats.otherTech');
    }

    // Draws the whole screen into `root`.
    function render(root, now = new Date()) {
        root.innerHTML = '';
        const list = load();
        const s = summarise(list, now);

        if (!list.length) {
            root.appendChild(el('p', 'stats-empty', t('stats.empty')));
            return;
        }

        const firstDay = I18n.lang === 'he' ? 0 : 1; // weeks start on Sunday in Hebrew, otherwise Monday
        const today = startOfDay(now);
        const thisWeek = weekStart(today, firstDay);

        let weekDays = 0, weekSecs = 0;
        for (let i = 0; i < 7; i++) {
            const secs = s.byDay[dayKey(addDays(thisWeek, i))] || 0;
            if (secs) { weekDays++; weekSecs += secs; }
        }

        // a warm headline
        const head = el('div', 'stats-head');
        head.appendChild(el('div', 'stats-big', weekDays ? t('stats.weekDays', { n: weekDays }) : t('stats.freshWeek')));
        if (weekDays) head.appendChild(el('div', 'stats-sub', t('stats.weekMin', { time: iso(fmtTime(weekSecs)) })));
        head.appendChild(el('div', 'stats-sub', t(s.byDay[dayKey(today)] ? 'stats.todayDone' : 'stats.todayNudge')));
        root.appendChild(head);

        // the last few weeks: practised days simply glow, the rest stay quiet
        root.appendChild(el('h3', 'section-title', t('stats.calendar')));
        const grid = el('div', 'stats-grid');
        grid.setAttribute('role', 'img');
        grid.setAttribute('aria-label', t('stats.calendar'));
        const names = new Intl.DateTimeFormat(I18n.lang, { weekday: 'narrow' });
        for (let i = 0; i < 7; i++) grid.appendChild(el('div', 'stats-dow', names.format(addDays(thisWeek, i))));
        // A week with 4 or more sessions (breathing or "notice your surroundings") counts as a
        // good week: its quiet days glow in a second, softer colour, so the whole week feels
        // like the success it was. Nothing is ever written about the unlit days.
        const perWeek = {};
        list.forEach(e => {
            const k = dayKey(weekStart(new Date(e.at), firstDay));
            perWeek[k] = (perWeek[k] || 0) + 1;
        });
        const first = addDays(thisWeek, -7 * (WEEKS - 1));
        for (let i = 0; i < 7 * WEEKS; i++) {
            const d = addDays(first, i);
            const cell = el('div', 'stats-day');
            if (d > today) {
                cell.classList.add('future');
            } else {
                const m = minutes(s.byDay[dayKey(d)] || 0);
                const has = s.byDay[dayKey(d)];
                if (has) cell.classList.add(m >= 15 ? 'd3' : m >= 5 ? 'd2' : 'd1');
                else if (perWeek[dayKey(weekStart(d, firstDay))] >= GOOD_WEEK) cell.classList.add('rest');
                if (+d === +today) cell.classList.add('today');
                cell.title = `${d.toLocaleDateString(I18n.lang, { day: 'numeric', month: 'short' })}${has ? ' · ' + iso(fmtTime(s.byDay[dayKey(d)])) : ''}`;
            }
            grid.appendChild(cell);
        }
        root.appendChild(grid);

        // all-time totals
        const tiles = el('div', 'stats-tiles');
        [[s.sessions, 'stats.sessions'], [fmtTime(s.secs), 'done.time'], [s.breaths, 'stats.breaths']].forEach(([n, key]) => {
            const tile = el('div', 'stats-tile');
            tile.appendChild(el('span', '', n));
            tile.appendChild(el('small', '', t(key)));
            tiles.appendChild(tile);
        });
        root.appendChild(tiles);

        // Recent sessions: when each one started (a day label + a clock time), kept apart from
        // how long it lasted (the number on the right, the same way every duration is shown
        // on this page) so the two can never be mixed up.
        const RECENT_LIMIT = 15;
        root.appendChild(el('h3', 'section-title', t('stats.recent')));
        const recent = el('div', 'stats-rows');
        list.slice(-RECENT_LIMIT).reverse().forEach(e => {
            const row = el('div', 'stats-row');
            const left = el('span', 'stats-row-name');
            const start = e.start || (e.at - e.secs * 1000); // older entries saved before 'start' existed
            left.appendChild(el('span', 'session-when', `${dayLabel(new Date(start), now)} · ${iso(clockTime(start))}`));
            const detail = formatDetail(e.tech, e.detail);
            left.appendChild(el('small', 'stats-row-detail', techName(e.tech) + (detail ? ' · ' + detail : '')));
            row.appendChild(left);
            row.appendChild(el('span', 'stats-row-val', fmtTime(e.secs)));
            recent.appendChild(row);
        });
        root.appendChild(recent);

        // time per technique
        const techs = Object.entries(s.byTech).sort((a, b) => b[1] - a[1]);
        root.appendChild(el('h3', 'section-title', t('stats.byTech')));
        const rows = el('div', 'stats-rows');
        techs.forEach(([id, secs]) => {
            const row = el('div', 'stats-row');
            const name = el('span', 'stats-row-name', techName(id));
            const detail = formatDetail(id, s.lastDetail[id]);
            if (detail) name.appendChild(el('small', 'stats-row-detail', detail));
            row.appendChild(name);
            row.appendChild(el('span', 'stats-row-val', fmtTime(secs)));
            rows.appendChild(row);
        });
        if (s.bestHold) {
            const row = el('div', 'stats-row');
            row.appendChild(el('span', '', t('stats.bestHold')));
            row.appendChild(el('span', 'stats-row-val', fmtTime(s.bestHold)));
            rows.appendChild(row);
        }
        root.appendChild(rows);

        const clear = el('button', 'recheck-btn stats-clear', t('stats.clear'));
        clear.addEventListener('click', () => {
            if (window.confirm(t('stats.clearConfirm'))) { Stats.clear(); render(root); }
        });
        root.appendChild(clear);
    }

    return { add, clear, load, render, summarise, count: () => load().length };
})();
