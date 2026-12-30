// "Notice your surroundings": a short, neutral exercise for moments when following the breath
// doesn't feel right. Four gentle prompts, one at a time, about what you can see, hear and
// feel. There is no breathing to follow and nothing to get right. It is offered as a pause,
// not as a treatment.
//
// It fills the whole screen and has three stages:
//   1. set-up: which sound marks each new prompt (bowl, soft bell or none), and which
//      background sounds play (closed until tapped). Both are remembered, so next time it is just "Start".
//   2. the prompts: each moves on by itself after a while (or sooner with "Next"), with the
//      chosen sound and a short vibration, so you can look up from the phone. It can be paused.
//      Tapping outside does nothing, so it can't be closed by accident; only the ✕ closes it.
//   3. the end: a random wisdom quote (js/quotes.js), "Done", and a way on to breathing.
// The prompts are in i18n.js under 'notice.steps' (a list) and 'notice.*'.
// app.js passes in what it owns (settings, sounds, the breathing session) through open(opts).
const Notice = (() => {
    const STEP_MS = 20000;
    const t = (key, vars) => I18n.t(key, vars);
    const $ = id => document.getElementById(id);

    // Counts as a practice in the journal after this long (measured quietly, never shown).
    const COUNTS_AFTER = 50;

    let index = 0, timer = null, opts = null, stage = 'setup';
    let stepStarted = 0, stepLeft = STEP_MS, paused = false;
    let openedAt = 0, visibleSince = 0, visibleMs = 0;

    // time the exercise was actually on screen, not counting the app being in the background
    const trackVisibility = () => {
        if (!isOpen() || stage === 'setup') return;
        if (document.visibilityState === 'hidden') {
            if (visibleSince) visibleMs += performance.now() - visibleSince;
            visibleSince = 0;
        } else if (!visibleSince) {
            visibleSince = performance.now();
        }
    };
    document.addEventListener('visibilitychange', trackVisibility);

    const root = () => $('notice');
    const steps = () => t('notice.steps');
    const isOpen = () => !root().hidden;

    function showStage(name) {
        stage = name;
        ['setup', 'run', 'end'].forEach(s => { $('notice-' + s).hidden = s !== name; });
    }

    // ---------- 1. set-up ----------

    function renderSetup() {
        document.querySelectorAll('#notice-sound button').forEach(b => {
            const on = b.dataset.value === opts.prefs.sound;
            b.classList.toggle('selected', on);
            b.setAttribute('aria-pressed', on);
        });
        renderAmbience();
    }

    // Background sounds: a closed line that says what will play. Tapping it opens the sounds to pick from, heard as
    // they are picked. The choice belongs to this exercise only; the breathing keeps its own (see noticeMix in app.js).
    function renderAmbience() {
        const mix = opts.mix();
        $('notice-ambience-mix').textContent = opts.ambients.filter(a => mix.includes(a.id)).map(a => a.name).join(', ') || t('notice.noAmbience');
        [...$('notice-ambience-grid').children].forEach(tile => {
            const on = mix.includes(tile.dataset.id);
            tile.classList.toggle('on', on);
            tile.setAttribute('aria-pressed', on);
        });
    }
    function buildAmbience() {
        $('notice-ambience-grid').replaceChildren(...opts.ambients.map(a => {
            const tile = document.createElement('button');
            tile.className = 'ambient-tile';
            tile.dataset.id = a.id;
            tile.innerHTML = `<svg aria-hidden="true"><use href="#${a.icon}"/></svg><span></span>`;
            tile.querySelector('span').textContent = a.name;
            tile.addEventListener('click', () => {
                const mix = opts.mix();
                opts.prefs.mix = mix.includes(a.id) ? mix.filter(id => id !== a.id) : [...mix, a.id];
                opts.savePrefs();
                opts.playMix();
                renderAmbience();
            });
            return tile;
        }));
        showAmbience(false);
    }
    function showAmbience(on) {
        $('notice-ambience-grid').hidden = !on;
        $('btn-notice-ambience').setAttribute('aria-expanded', on);
    }
    $('btn-notice-ambience').addEventListener('click', () => {
        const on = $('notice-ambience-grid').hidden;
        showAmbience(on);
        if (on) opts.playMix(); else opts.stopMix();
    });

    document.querySelectorAll('#notice-sound button').forEach(b => {
        b.addEventListener('click', () => {
            opts.prefs.sound = b.dataset.value;
            opts.savePrefs();
            renderSetup();
            if (b.dataset.value !== 'off') opts.bell(b.dataset.value);   // a short sample
        });
    });

    // ---------- 2. the prompts ----------

    function buildDots() {
        const dots = $('notice-dots');
        dots.innerHTML = '';
        steps().forEach(() => dots.appendChild(document.createElement('span')));
    }

    function startRun() {
        opts.begin();
        openedAt = Date.now();
        visibleMs = 0;
        visibleSince = performance.now();
        buildDots();
        showStage('run');
        setPaused(false);
        show(0);
        $('btn-notice-next').focus();
    }

    // fill the progress bar from where it is now to full, over `ms`
    function runBar(ms) {
        const fill = $('notice-bar-fill');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            fill.style.transition = `width ${ms}ms linear`;
            fill.style.width = '100%';
        }));
    }

    function show(i) {
        clearTimeout(timer);
        const list = steps();
        index = i;
        if (i >= list.length) { showEnd(); return; }
        $('notice-text').textContent = list[i];
        [...$('notice-dots').children].forEach((d, k) => d.classList.toggle('on', k <= i));
        if (opts.prefs.sound !== 'off') opts.bell(opts.prefs.sound);
        opts.buzz();
        const fill = $('notice-bar-fill');
        fill.style.transition = 'none';
        fill.style.width = '0%';
        stepLeft = STEP_MS;
        if (paused) return;
        stepStarted = performance.now();
        runBar(STEP_MS);
        timer = setTimeout(() => show(i + 1), STEP_MS);
    }

    function setPaused(on) {
        paused = on;
        $('notice-pause-icon').setAttribute('href', on ? '#i-play' : '#i-pause');
        $('btn-notice-pause').setAttribute('aria-label', t(on ? 'aria.start' : 'aria.pause'));
        root().classList.toggle('paused', on);
    }

    function togglePause() {
        const fill = $('notice-bar-fill');
        if (!paused) {
            clearTimeout(timer);
            stepLeft = Math.max(0, stepLeft - (performance.now() - stepStarted));
            // freeze the bar where it is
            fill.style.width = getComputedStyle(fill).width;
            fill.style.transition = 'none';
            setPaused(true);
        } else {
            setPaused(false);
            stepStarted = performance.now();
            runBar(stepLeft);
            timer = setTimeout(() => show(index + 1), stepLeft);
        }
    }

    // ---------- 3. the end ----------

    function fillQuote(figure) {
        const q = Quotes.random(I18n.lang);
        figure.querySelector('blockquote').textContent = q.text;
        figure.querySelector('figcaption').textContent = q.source;
    }

    function showEnd() {
        clearTimeout(timer);
        fillQuote($('notice-quote'));
        $('btn-notice-breathe').textContent = t(opts.sessionPaused() ? 'notice.backToBreath' : 'notice.toBreath');
        showStage('end');
        $('btn-notice-done').focus();
    }

    // ---------- open / close ----------

    // opts: {
    //   prefs: { sound: 'bowl'|'chime'|'off', mix: [ids] }, savePrefs(),
    //   ambients: [{ id, icon, name }], mix() -> ids of the background sounds to play here,
    //   playMix(), stopMix(), bell(style), buzz(), begin(), end(), sessionPaused(),
    //   onClose(goBreathe) }
    function open(o) {
        opts = o;
        clearTimeout(timer);
        buildAmbience();
        renderSetup();
        showStage('setup');
        root().hidden = false;
        $('btn-notice-start').focus();
    }

    function close(goBreathe) {
        if (!isOpen()) return;
        clearTimeout(timer);
        const ran = stage !== 'setup';
        const secs = Math.round((visibleMs + (visibleSince ? performance.now() - visibleSince : 0)) / 1000);
        root().hidden = true;
        visibleSince = 0;
        if (ran) {
            opts.end();
            if (secs >= COUNTS_AFTER) Stats.add({ tech: 'notice', secs, breaths: 0, start: openedAt });
        }
        else opts.stopMix();
        const o = opts;
        opts = null;
        o.onClose(goBreathe === true);
    }

    $('btn-notice-start').addEventListener('click', startRun);
    $('btn-notice-next').addEventListener('click', () => show(index + 1));
    $('btn-notice-pause').addEventListener('click', togglePause);
    $('btn-notice-close').addEventListener('click', () => close(false));
    $('btn-notice-done').addEventListener('click', () => close(false));
    $('btn-notice-breathe').addEventListener('click', () => close(true));

    return { open, close, isOpen, fillQuote };
})();
