// Breathe: settings, the session clock, the panels, and wiring everything together.
(() => {
    const T = Programs.TECHNIQUES;
    const t = I18n.t;

    // names come from i18n.js ('amb.<id>', 'theme.<id>')
    const AMBIENTS = ['rain', 'ocean', 'stream', 'forest', 'fireplace', 'night', 'wind', 'brown']
        .map(id => ({ id, icon: { fireplace: 'i-fire', brown: 'i-noise' }[id] || 'i-' + id }));

    const THEMES = [
        { id: 'day', swatch: 'linear-gradient(135deg, #4b7fd6 0 40%, #f7f3ec 40%)' },
        { id: 'sunrise', swatch: 'linear-gradient(135deg, #e8735a 0 40%, #fff1e4 40%)' },
        { id: 'meadow', swatch: 'linear-gradient(135deg, #3f9a6b 0 40%, #eef7e6 40%)' },
        { id: 'lavender', swatch: 'linear-gradient(135deg, #7d63c8 0 40%, #f3eefb 40%)' },
        { id: 'lagoon', swatch: 'linear-gradient(135deg, #1f9aa8 0 40%, #e8f7f6 40%)' },
        { id: 'night', swatch: 'linear-gradient(135deg, #8fbaff 0 40%, #16203a 40%)' },
        { id: 'dusk', swatch: 'linear-gradient(135deg, #ffb59a 0 40%, #33223f 40%)' },
        { id: 'forest', swatch: 'linear-gradient(135deg, #8fd9b6 0 40%, #1b3530 40%)' }
    ];

    const PHASE_KEYS = ['custom.in', 'custom.holdIn', 'custom.out', 'custom.holdOut'];
    const LENGTHS = [1, 3, 5, 10, 15, 20, 30, 0]; // minutes; 0 = no limit
    const PREPARE_SECONDS = 3;
    const ZEN_DELAY = 4000;
    const TRAIL_LENGTH = 22;
    const STORAGE_KEY = 'breathe.settings.v2';
    // the phone's "reduce motion" setting (see the end of css/style.css)
    const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const DEFAULTS = {
        technique: 'sigh',           // sigh | box | wimhof | custom
        sigh: { pace: 'steady' },
        box: { count: 4 },
        wimhof: { breaths: 30, rounds: 3, pace: 'medium' },
        wimhofExhale: true,          // Wim Hof: a low sound on each quick breath out (button on the main screen)
        coherent: { seconds: 5.5 },
        windDown: { pace: 'steady' },
        custom: { pattern: [4, 7, 8, 0] },
        minutes: 5,
        visual: 'shape',             // shape | wave
        cue: 'bowl',
        ring: 'natural',             // how long the ringing cues sound: natural | breath
        cueVolume: 0.8,
        ambient: Object.fromEntries(AMBIENTS.map(a => [a.id, { on: false, level: 0.6 }])),
        theme: 'lagoon',             // default light theme
        ballColor: null,             // null = the theme's own dot color, else a curated hex
        lastLight: 'lagoon',         // what the dark/light switch returns to
        lastDark: 'night',           // the dark theme the switch picks first
        prepare: true,
        vibrate: true,
        vibrateFollow: false, // pulses all through each breath, not just one tap at the start
        wakeLock: true,
        autoDark: false,      // follow the phone's dark mode (on for new users, see below)
        zenShowTime: false,   // show the time left (session-meta) even while calm mode fades the rest
        ambientPlaying: false, // "Keep playing in the background": ambience plays even without a session
        reminders: { times: ['09:00'], days: 'daily' },  // days: daily | sunthu | weekdays (Mon–Fri)
        lang: I18n.detect(),
        muted: false,
        wimhofCheck: { ok: 0, blocked: false },  // safety question: times answered "none apply", or locked
        practices: [],                // saved practices (see "My practices" below)
        lastPractice: null,           // the set-up of the most recent session, for "Repeat last practice"
        notice: { sound: 'bowl', ambience: false },  // "Notice your surroundings": sound between prompts (bowl | chime | off), background sounds on/off
        version: 4
    };

    // ---------- settings ----------

    let firstVisit = true;

    // A saved practice is { tech, params, minutes, cue, ambient: { id: level } }. Anything that
    // doesn't fit (an old technique that no longer exists, a damaged entry) is dropped on load.
    const MAX_PRACTICES = 5;
    const CUE_STYLES = ['bowl', 'chime', 'kalimba', 'marimba', 'harp', 'tone', 'off'];
    const RING_STYLES = ['natural', 'breath'];
    function validPractice(p) {
        if (!p || typeof p !== 'object' || !CUE_STYLES.includes(p.cue) || !Number.isFinite(p.minutes)) return false;
        if (!p.ambient || typeof p.ambient !== 'object') return false;
        if (p.tech === 'custom') return Array.isArray(p.params) && p.params.length === 4 && p.params.every(Number.isFinite);
        return !!T[p.tech] && !!p.params && typeof p.params === 'object';
    }

    function loadSettings() {
        const base = JSON.parse(JSON.stringify(DEFAULTS));
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (saved) {
                firstVisit = false;
                const merged = { ...base, ...saved };
                ['sigh', 'box', 'wimhof', 'coherent', 'windDown', 'custom', 'ambient', 'reminders', 'wimhofCheck', 'notice'].forEach(k => { merged[k] = { ...base[k], ...saved[k] }; });
                // Day became the default theme in version 3; move people off the old default
                if ((saved.version || 0) < 3 && merged.theme === 'night') merged.theme = 'day';
                // cyclic sighing became the default technique in version 4
                // every visit opens with the recommended technique; its settings (and the others') are kept
                merged.technique = 'sigh';
                // sound styles that no longer exist (or damaged values) go back to the defaults
                if (!CUE_STYLES.includes(merged.cue)) merged.cue = base.cue;
                if (!RING_STYLES.includes(merged.ring)) merged.ring = base.ring;
                merged.practices = (Array.isArray(saved.practices) ? saved.practices : []).filter(validPractice).slice(0, MAX_PRACTICES);
                merged.lastPractice = validPractice(saved.lastPractice) ? saved.lastPractice : null;
                merged.version = base.version;
                return merged;
            }
        } catch (e) {}
        return base;
    }

    function saveSettings() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
    }

    const settings = loadSettings();
    if (firstVisit) settings.autoDark = true;   // new users follow the phone's light/dark setting
    I18n.setLanguage(settings.lang);

    // ---------- helpers ----------

    const $ = id => document.getElementById(id);
    const fmtNum = Programs.fmt;
    const fmtTime = s => {
        s = Math.max(0, Math.floor(s));
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };

    function setSliderFill(input) {
        const pct = (input.value - input.min) / (input.max - input.min) * 100;
        input.style.setProperty('--fill', pct + '%');
    }

    const hasFixedEnd = () => !!program.list; // Wim Hof has a fixed end; the others repeat

    // ---------- elements ----------

    const canvas = $('visual');
    const phaseLabel = $('phase-label');
    const phaseCount = $('phase-count');
    const playBtn = $('btn-play');
    const playIcon = $('play-icon');
    const stopBtn = $('btn-stop');
    const nextBtn = $('btn-next');
    const sessionMeta = $('session-meta');
    const backdrop = $('backdrop');

    // ---------- program & session ----------

    let program = Programs.build(settings);
    let line = Programs.timeline(program);

    const session = {
        state: 'idle',      // idle | prepare | running | paused
        resumeTo: null,
        time: 0,            // seconds of breathing so far (pauses and get-ready not counted)
        clock: 0,           // position in the program's timeline
        prep: 0,
        step: null,
        breaths: 0,
        holds: [],          // Wim Hof hold times
        limit: null,        // minutes for this session only (the first-visit practice); null = the saved length
        trail: [],
        lastFrame: 0,
        rafId: 0
    };

    // Wim Hof's wait on empty lungs: when it began and (once the person taps) ended, so the wave
    // view can show gentle swells instead of a flat line, and the dot can glide back to the next step.
    let holdSpan = null;   // { start, end (Infinity while waiting), tapLevel }
    let dotBlend = null;   // { from: [x, y], at: clock } after a tap, the dot eases to where the breath in begins
    let lastDot = null;

    function rebuildProgram() {
        program = Programs.build(settings);
        line = Programs.timeline(program);
        session.clock = 0;
        session.step = null;
        session.trail = [];
        holdSpan = dotBlend = null;
        updateChip();
        if (session.state === 'idle') drawIdle();
        else render();
    }

    const sessionMinutes = () => (session.limit != null ? session.limit : settings.minutes);
    const totalSeconds = () => sessionMinutes() * 60;
    const timeUp = () => !hasFixedEnd() && sessionMinutes() > 0 && session.time >= totalSeconds();

    // ---------- drawing ----------

    function visualBox(w, h) {
        // leave room for the words at the top and the "Breathe in" button at the bottom
        const top = Math.min(110, h * 0.22);
        return { x: 0, y: top, w, h: h - top - 56 };
    }

    function render() {
        const { ctx, w, h } = Visual.fit(canvas);
        const box = visualBox(w, h);
        const step = session.step || line.stepAt(0);
        if (!step) return;
        const at = session.state === 'prepare' || !session.step ? 0 : session.clock;
        if (settings.visual === 'wave') {
            Visual.drawWave(ctx, box, waveLevel, at, waveWindow());
        } else {
            const prog = session.step ? line.progress(step, session.clock) : 0;
            let dot = Visual.shapePoint(step, openHoldProgress(step) ?? prog, box);
            // just after a tap the dot eases from where it was to where the breath in begins
            if (dotBlend && lastDot) {
                const k = (session.clock - dotBlend.at) / BLEND_SECONDS;
                if (k >= 1 || k < 0) dotBlend = null;
                else {
                    const e = smoothstep(k);
                    dot = [dotBlend.from[0] + (dot[0] - dotBlend.from[0]) * e, dotBlend.from[1] + (dot[1] - dotBlend.from[1]) * e];
                }
            }
            lastDot = dot;
            if (session.state === 'running') {
                session.trail.push(dot);
                if (session.trail.length > TRAIL_LENGTH) session.trail.shift();
            }
            const waiting = openHoldActive(step);
            const pulse = waiting ? ((session.clock - step.start) % PULSE_SECONDS) / PULSE_SECONDS : null;
            Visual.drawShape(ctx, box, step.shape, session.step ? step.edge : -1, dot, session.trail, pulse);
        }
    }

    const smoothstep = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const easeSine = x => -(Math.cos(Math.PI * x) - 1) / 2;
    const BLEND_SECONDS = 0.7;
    const PULSE_SECONDS = 2.4;     // how often a ring spreads out from the dot while waiting
    const HOLD_SWEEP = 12;         // seconds for the dot to cross the waiting edge, then it glides back
    const SWELL_SECONDS = 3.6;     // length of one gentle swell in the wave view while waiting
    const SWELL_SIZE = 0.07;       // how high the swells rise (1 = a full breath)
    const PREVIEW_AHEAD = 3.5;     // seconds ahead of the dot where the wave shows the breath in to come

    // true while a Wim Hof wait is running (the hold on empty lungs, before the tap)
    const openHoldActive = step => !!(step && step.open && !isFinite(step.secs) && session.step === step);

    // An open-ended hold has no known end, so the dot glides along the edge at an even pace and
    // back again, easing at each end. It always moves, so the wait never feels stuck.
    function openHoldProgress(step) {
        if (!openHoldActive(step)) return null;
        const held = session.clock - step.start;
        return 0.5 - 0.5 * Math.cos(Math.PI * held / HOLD_SWEEP);
    }

    // Wave view of lung level over time. During the wait on empty lungs the line rolls in slow,
    // low swells, and ahead of the dot it shows the deep breath in that comes after the tap.
    const swell = x => SWELL_SIZE * (1 - Math.cos(2 * Math.PI * x / SWELL_SECONDS));
    function waveLevel(tt) {
        const h = holdSpan;
        if (!h || tt < h.start) return line.levelAt(tt);
        if (!isFinite(h.end)) {
            const p0 = session.clock + PREVIEW_AHEAD;
            if (tt >= p0) return easeSine(Math.min(1, (tt - p0) / 2));
            return swell(tt - h.start) * (tt > session.clock ? smoothstep((p0 - tt) / 1.2) : 1);
        }
        if (tt <= h.end) return swell(tt - h.start);
        return line.levelAt(tt) + h.tapLevel * (1 - smoothstep((tt - h.end) / 0.7));
    }

    function waveWindow() {
        if (hasFixedEnd()) return 11;
        return Math.min(30, Math.max(9, Programs.cycleSeconds(program) * 1.6));
    }

    function drawIdle() {
        session.trail = [];
        phaseLabel.textContent = t('ready');
        phaseCount.textContent = hasFixedEnd()
            ? t('wimhofIdle', { rounds: settings.wimhof.rounds, breaths: settings.wimhof.breaths })
            : patternSummary();
        sessionMeta.innerHTML = '&nbsp;';
        nextBtn.hidden = true;
        render();
    }

    function patternSummary() {
        if (!program.cycle) return '';
        const per = 60 / Programs.cycleSeconds(program);
        return t('breathsPerMinute', { n: fmtNum(per) });
    }

    function updateMeta() {
        if (hasFixedEnd()) {
            const r = session.step ? session.step.round : 1;
            sessionMeta.textContent = t('roundOf', { r, total: program.rounds });
            return;
        }
        let text;
        if (sessionMinutes() > 0) {
            text = timeUp() ? t('lastBreath') : t('timeLeft', { t: fmtTime(totalSeconds() - session.time) });
        } else {
            text = fmtTime(session.time);
        }
        const b = session.breaths;
        sessionMeta.textContent = `${text}  ·  ${t('breathCount', { n: b })}`;
    }

    function updateReadout(step) {
        phaseLabel.textContent = t(step.label);
        if (step.open) phaseCount.textContent = fmtTime(session.clock - step.start);
        else if (step.count) phaseCount.textContent = step.count;
        else phaseCount.textContent = Math.max(1, Math.ceil(step.start + step.secs - session.clock));
    }

    // ---------- session flow ----------

    function setPlayIcon(playing) {
        playIcon.setAttribute('href', playing ? '#i-pause' : '#i-play');
        playBtn.setAttribute('aria-label', t(playing ? 'aria.pause' : 'aria.start'));
    }

    // opts.minutes: a length for this session only, without changing the saved one
    function start(opts) {
        Sound.ensure();
        line = Programs.timeline(program);
        holdSpan = dotBlend = null;
        Object.assign(session, {
            state: settings.prepare ? 'prepare' : 'running',
            time: 0, clock: 0, prep: PREPARE_SECONDS, step: null, breaths: 0, holds: [], trail: [],
            limit: opts && opts.minutes != null ? opts.minutes : null,
            startedAt: Date.now()
        });
        settings.lastPractice = snapshotPractice(settings.technique, sessionMinutes());
        saveSettings();
        afterResume();
    }

    function pause() {
        if (session.state !== 'prepare' && session.state !== 'running') return;
        session.resumeTo = session.state;
        session.state = 'paused';
        updateNoticeLink();
        cancelAnimationFrame(session.rafId);
        Sound.pause();
        stopVibration();
        syncAmbientGate();
        releaseWakeLock();
        setPlayIcon(false);
        document.body.classList.remove('running');
        showUI();
        phaseLabel.textContent = t('paused');
        phaseCount.textContent = t('pressPlayContinue');
        nextBtn.hidden = true;
    }

    function resume() {
        Sound.ensure();
        session.state = session.resumeTo || 'running';
        const s = session.step;
        if (session.state === 'running' && s) {
            Sound.resume(s.cueKind, isFinite(s.secs) ? s.start + s.secs - session.clock : 1);
        }
        afterResume();
    }

    function afterResume() {
        updateNoticeLink();
        syncAmbientGate();
        requestWakeLock();
        setPlayIcon(true);
        stopBtn.disabled = false;
        document.body.classList.add('running');
        scheduleZen();
        session.lastFrame = performance.now();
        cancelAnimationFrame(session.rafId);
        session.rafId = requestAnimationFrame(tick);
    }

    function stop(completed) {
        const wasActive = session.state !== 'idle';
        const { time, breaths, holds, startedAt } = session;
        session.state = 'idle';
        session.step = null;
        updateNoticeLink();
        cancelAnimationFrame(session.rafId);
        if (completed) Sound.finish(); else Sound.pause();
        stopVibration();
        syncAmbientGate();
        releaseWakeLock();
        setPlayIcon(false);
        stopBtn.disabled = true;
        document.body.classList.remove('running');
        showUI();
        line = Programs.timeline(program);
        holdSpan = dotBlend = null;
        drawIdle();
        if (wasActive && (completed || time >= 30)) {
            Stats.add({ tech: settings.technique, secs: time, breaths, holds, detail: techDetail(), start: startedAt });
            $('done-time').textContent = fmtTime(time);
            $('done-breaths').textContent = breaths;
            const extra = $('done-extra');
            extra.hidden = !holds.length;
            extra.textContent = holds.length ? t('done.holds', { list: holds.map(fmtTime).join('  ·  ') }) : '';
            refreshSaveButton($('btn-done-save'), settings.lastPractice);
            Notice.fillQuote($('done-quote'));
            $('complete').hidden = false;
        }
    }

    // A snapshot of the settings that shaped this session, for the practice log.
    function techDetail() {
        const tech = settings.technique;
        const params = tech === 'custom' ? settings.custom.pattern : settings[tech];
        return JSON.parse(JSON.stringify(params));
    }

    function onStepStart(step) {
        const cueKind = step.cueKind;
        Sound.cue(cueKind, isFinite(step.secs) ? step.secs : 1);
        vibrate(step);
        nextBtn.hidden = !step.open;
        if (step.open) holdSpan = { start: step.start, end: Infinity, tapLevel: 0 };
    }

    function tick(now) {
        const dt = Math.min(0.25, (now - session.lastFrame) / 1000);
        session.lastFrame = now;

        if (session.state === 'prepare') {
            session.prep -= dt;
            phaseLabel.textContent = t('getReady');
            phaseCount.textContent = Math.max(1, Math.ceil(session.prep));
            sessionMeta.textContent = hasFixedEnd() ? t('sitOrLie') : '\u00a0';
            render();
            if (session.prep <= 0) session.state = 'running';
        }

        if (session.state === 'running') {
            session.time += dt;
            session.clock += dt;
            const step = line.stepAt(session.clock);
            if (step !== session.step) {
                const prev = session.step;
                if (prev && prev.kind === 'out') {
                    session.breaths++;
                    // when time is up, end gently after a full breath out
                    if (timeUp()) { stop(true); return; }
                }
                if (!step) { stop(true); return; }
                if (prev && prev.shape !== step.shape) session.trail = [];
                session.step = step;
                onStepStart(step);
            }
            updateReadout(step);
            updateMeta();
            render();
        }

        session.rafId = requestAnimationFrame(tick);
    }

    // Ends a Wim Hof breath hold.
    function endOpenHold() {
        const s = session.step;
        if (!s || !s.open || session.state !== 'running') return;
        if (holdSpan) {
            holdSpan.end = session.clock;
            holdSpan.tapLevel = swell(session.clock - holdSpan.start);
        }
        if (lastDot) dotBlend = { from: lastDot, at: session.clock };
        line.close(s, session.clock);
        session.holds.push(s.secs);
        nextBtn.hidden = true;
    }

    playBtn.addEventListener('click', () => {
        if (session.state === 'idle') start();
        else if (session.state === 'paused') resume();
        else pause();
    });

    stopBtn.addEventListener('click', () => stop(false));
    nextBtn.addEventListener('click', endOpenHold);
    // While holding on empty lungs, a tap anywhere on the breathing area means "I need air": the
    // breath in starts at once, followed by the 15-second hold. (Taps on buttons keep their own job.)
    $('stage').addEventListener('click', e => {
        if (e.target.closest('button')) return;
        endOpenHold();
    });
    $('btn-done').addEventListener('click', () => { $('complete').hidden = true; });

    // Switching apps or locking the phone pauses the session (the timing can't run in the background).
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') pause();
    });

    // If the app is actually closed mid-session (not just paused and later resumed), still save
    // what was practiced so far, the same way a normal stop would. Best effort: there's no way for
    // a web page to catch every case, such as the phone's battery dying.
    window.addEventListener('pagehide', () => {
        if (session.state === 'idle') return;
        if (session.time >= 30) {
            Stats.add({ tech: settings.technique, secs: session.time, breaths: session.breaths, holds: session.holds, detail: techDetail(), start: session.startedAt });
        }
        session.state = 'idle';
    });

    window.addEventListener('resize', () => { if (session.state !== 'running') render(); });

    // ---------- vibration & screen wake ----------

    const canVibrate = 'vibrate' in navigator;
    // "Pulse through the breath": one pulse every second for as long as the breath lasts.
    // Breathing in: single pulses that get longer. Breathing out: double pulses that get shorter.
    // Holds: stillness. Returns the pattern for navigator.vibrate (0 = stay still).
    function breathPulses(step) {
        const rising = step.cueKind === 'in' || step.cueKind === 'top';
        if (!rising && step.cueKind !== 'out') return 0;
        const beats = Math.min(30, Math.max(1, Math.round(step.secs)));
        const pattern = [];
        for (let i = 0; i < beats; i++) {
            const x = beats > 1 ? i / (beats - 1) : 1;
            const len = Math.round(rising ? 20 + 60 * x : 70 - 50 * x);
            const beat = rising ? [len] : [len, 60, len];
            pattern.push(...beat);
            if (i < beats - 1) pattern.push(1000 - beat.reduce((a, b) => a + b, 0));
        }
        return pattern;
    }

    function vibrate(step) {
        if (!settings.vibrate || !canVibrate || step.cueKind === 'powerIn' || step.cueKind === 'powerOut') return;
        const pattern = settings.vibrateFollow
            ? breathPulses(step)
            : { in: 40, top: 20, out: [30, 80, 30], retain: [60, 60, 60] }[step.cueKind] || 15;
        try { navigator.vibrate(pattern); } catch (e) {}
    }

    function stopVibration() {
        if (canVibrate) { try { navigator.vibrate(0); } catch (e) {} }
    }

    let wakeLock = null;
    async function requestWakeLock() {
        if (!settings.wakeLock || !('wakeLock' in navigator) || wakeLock) return;
        try {
            wakeLock = await navigator.wakeLock.request('screen');
            wakeLock.addEventListener('release', () => { wakeLock = null; });
        } catch (e) {}
    }
    function releaseWakeLock() {
        if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    }

    // ---------- calm mode: controls fade away during a session ----------

    let zenTimer;
    function scheduleZen() {
        clearTimeout(zenTimer);
        if (session.state === 'running' || session.state === 'prepare') {
            zenTimer = setTimeout(() => {
                if (!currentSheet) document.body.classList.add('zen');
            }, ZEN_DELAY);
        }
    }
    function showUI() {
        document.body.classList.remove('zen');
        scheduleZen();
    }
    ['pointerdown', 'pointermove', 'keydown'].forEach(evt => document.addEventListener(evt, showUI, { passive: true }));

    // ---------- sheets ----------

    let currentSheet = null;

    // fold: for the menu, which section to open (none = all closed)
    function openSheet(id, fold) {
        closeSheet();
        currentSheet = $(id);
        backdrop.hidden = false;
        currentSheet.hidden = false;
        currentSheet.querySelector('.sheet-body').scrollTop = 0;
        showUI();
        if (id === 'sheet-settings') {
            renderMenu();
            openFold(fold || null);
        }
    }

    function closeSheet() {
        if (!currentSheet) return;
        closeLanguagePicker();
        const id = currentSheet.id;
        currentSheet.hidden = true;
        backdrop.hidden = true;
        currentSheet = null;
        if (id === 'sheet-settings') syncAmbientGate(); // stop previewing once the sounds fold isn't showing
        scheduleZen();
    }

    backdrop.addEventListener('click', closeSheet);
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeSheet));
    $('btn-pattern').addEventListener('click', () => openBreathing());
    $('btn-settings').addEventListener('click', () => openSheet('sheet-settings'));
    function openStats() {
        openSheet('sheet-stats');
        Stats.render($('stats-body'));
    }
    $('btn-open-stats').addEventListener('click', openStats);
    $('btn-stats-back').addEventListener('click', () => openSheet('sheet-settings'));

    // The research page stays hidden until the owner has added studies (js/research.js)
    $('btn-open-research').hidden = !Research.hasEntries();
    $('btn-open-research').addEventListener('click', () => {
        openSheet('sheet-research');
        Research.render($('research-body'));
    });
    // temporary, see notes.html: the menu card and the top-bar button both open the notebook
    ['btn-open-notes', 'btn-notes'].forEach(id => $(id).addEventListener('click', () => { location.href = 'notes.html'; }));
    $('btn-research-back').addEventListener('click', () => openSheet('sheet-settings'));
    $('btn-length').addEventListener('click', () => {
        if (settings.technique === 'wimhof') openBreathing('wimhof');
        else openSheet('sheet-settings', 'length');
    });

    // ---------- menu: folding sections ----------

    const sessionActive = () => session.state === 'running' || session.state === 'prepare';

    function renderMenu() {
        renderSettingsSheet();
        renderSoundsSheet();
        renderReminders();
    }

    // Opens one section and closes the rest; null closes all.
    function openFold(key) {
        document.querySelectorAll('.fold').forEach(f => {
            const on = f.dataset.fold === key;
            f.classList.toggle('open', on);
            f.querySelector('.fold-head').setAttribute('aria-expanded', on);
            f.querySelector('.fold-body').hidden = !on;
            if (on) setTimeout(() => f.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }), 50);
        });
        // let the person hear their ambience mix while choosing sounds; otherwise just
        // reflect whether a session or "keep playing" is actually meant to be audible
        if (key === 'sounds') {
            Sound.ensure();
            Sound.setAmbientGate(true);
        } else {
            syncAmbientGate();
        }
    }

    document.querySelectorAll('.fold').forEach(f => {
        f.querySelector('.fold-head').addEventListener('click', () => {
            openFold(f.classList.contains('open') ? null : f.dataset.fold);
        });
    });

    // Ring length applies to the ringing instruments, not to Tone or Off.
    const ringApplies = () => settings.cue !== 'tone' && settings.cue !== 'off';

    // The current choice shown on each closed section, e.g. "Theme · Day".
    function updateSummaries() {
        const amb = AMBIENTS.filter(a => settings.ambient[a.id].on).map(a => t('amb.' + a.id));
        const ringBit = settings.ring !== 'natural' && ringApplies() ? ` (${t('ring.' + settings.ring)})` : '';
        $('sum-sounds').textContent = `${t('cue.' + settings.cue)}${ringBit} · ${amb.length ? amb.join(', ') : t('sum.noAmbience')}`;
        $('sum-length').textContent = settings.minutes > 0 ? t('length.min', { n: settings.minutes }) : t('length.none');
        const r = settings.reminders;
        $('sum-reminders').textContent = `${r.times.map(Reminders.label).join(', ')} · ${t('days.' + r.days)}`;
        $('sum-look').textContent = t('theme.' + settings.theme);
    }

    // ---------- ambience, independent of any breathing session ----------

    // Ambience plays during a breathing session on its own (prepare/running), the same as
    // always. The rest of the time, it plays only if "Keep playing in the background" is on
    // — picking a sound just adds it to the mix; it doesn't start playing by itself. Call
    // this after anything that could change either of those two things.
    // "Notice your surroundings" can also play it, if the person chose that before starting.
    let noticeAmbience = false;
    function syncAmbientGate(fadeSeconds) {
        Sound.setAmbientGate(sessionActive() || settings.ambientPlaying || noticeAmbience, fadeSeconds);
    }

    // ---------- mute ----------

    function applyMute() {
        Sound.setMuted(settings.muted);
        // the icon shows the real mute state; the button itself now opens the sounds menu
        $('mute-icon').setAttribute('href', settings.muted ? '#i-sound-off' : '#i-sound');
    }

    // One tap opens the sounds menu directly; mute itself lives inside it (see below).
    $('btn-mute').addEventListener('click', () => openSheet('sheet-settings', 'sounds'));

    [['opt-mute-all', 'muted'], ['opt-ambient-play', 'ambientPlaying']].forEach(([id, key]) => {
        $(id).addEventListener('change', e => {
            settings[key] = e.target.checked;
            if (key === 'muted') applyMute();
            else syncAmbientGate();
            saveSettings();
        });
    });

    // Swipe a sheet down to close it
    document.querySelectorAll('.sheet').forEach(sheet => {
        let startY = null;
        [sheet.querySelector('.sheet-handle'), sheet.querySelector('.sheet-head')].forEach(el => {
            el.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
            el.addEventListener('touchend', e => {
                if (startY !== null && e.changedTouches[0].clientY - startY > 60) closeSheet();
                startY = null;
            });
        });
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (Notice.isOpen()) Notice.close();
            else if (!$('welcome').hidden) $('welcome').hidden = true;
            else if (!$('safety').hidden) closeSafety();
            else closeSheet();
        }
        if (e.code === 'Space' && !currentSheet && $('complete').hidden && $('welcome').hidden && !Notice.isOpen()) {
            e.preventDefault();
            if (session.step && session.step.open) endOpenHold();
            else playBtn.click();
        }
    });

    // ---------- breathing sheet: techniques & custom ----------

    let breathingTab = settings.technique === 'custom' ? 'custom' : 'techniques';

    function updateChip() {
        const tech = settings.technique;
        if (tech === 'custom') {
            const p = settings.custom.pattern;
            const quick = Programs.QUICK_PATTERNS.find(q => q.pattern.every((v, i) => v === p[i]));
            $('pattern-name').textContent = t(quick ? 'quick.' + quick.id : 'custom');
            $('pattern-nums').textContent = p.filter(n => n > 0).map(fmtNum).join(' · ');
        } else {
            $('pattern-name').textContent = Programs.text(tech, 'name');
            $('pattern-nums').textContent = T[tech].summary(settings[tech]);
        }
        const wim = tech === 'wimhof';
        $('btn-exhale-tone').hidden = !wim;
        $('length-value').textContent = wim ? settings.wimhof.rounds : (settings.minutes > 0 ? settings.minutes : '∞');
        $('length-label').textContent = wim ? t('rounds', { n: settings.wimhof.rounds }) : t(settings.minutes > 0 ? 'unit.min' : 'unit.open');
    }

    function openBreathing(detailId) {
        openSheet('sheet-pattern');
        if (detailId) showTechnique(detailId);
        else showBreathingHome();
    }

    function showBreathingHome() {
        $('breathing-home').hidden = false;
        $('tech-detail').hidden = true;
        $('btn-tech-back').hidden = true;
        $('pattern-title').textContent = t('breathing.title');
        document.querySelectorAll('#breathing-tabs button').forEach(b => {
            b.classList.toggle('selected', b.dataset.value === breathingTab);
        });
        $('tab-techniques').hidden = breathingTab !== 'techniques';
        $('tab-custom').hidden = breathingTab !== 'custom';
        $('tab-practices').hidden = breathingTab !== 'practices';
        if (breathingTab === 'techniques') renderTechList();
        else if (breathingTab === 'practices') renderPractices();
        else renderCustom();
    }

    document.querySelectorAll('#breathing-tabs button').forEach(b => {
        b.addEventListener('click', () => { breathingTab = b.dataset.value; showBreathingHome(); });
    });

    function renderTechList() {
        const list = $('tech-list');
        list.innerHTML = '';
        Object.keys(T).forEach(id => {
            const row = document.createElement('button');
            row.className = 'preset' + (settings.technique === id ? ' selected' : '');
            row.innerHTML = `<div><div class="preset-name"></div><div class="preset-desc"></div></div><svg class="chev" width="20" height="20"><use href="#i-chevron"/></svg>`;
            // the everyday name in large type, the professional name small underneath
            row.querySelector('.preset-name').textContent = Programs.text(id, 'name');
            if (T[id].recommended) row.querySelector('.preset-name').appendChild(badge());
            row.querySelector('.preset-desc').textContent = Programs.text(id, 'pro');
            const locked = id === 'wimhof' && settings.wimhofCheck.blocked;
            if (locked) {
                row.classList.add('locked');
                row.querySelector('.preset-desc').textContent = t('safety.locked');
                row.addEventListener('click', () => attachRecheck(row));
            } else {
                row.addEventListener('click', () => (id === 'wimhof' ? openWimhof() : showTechnique(id)));
            }
            list.appendChild(row);
        });
    }

    // ---------- Wim Hof safety check ----------
    // Asked the first 3 times someone opens Wim Hof. "One applies" greys it out until they ask again.
    const SAFETY_ASKS = 3;

    function openWimhof() {
        if (settings.wimhofCheck.ok < SAFETY_ASKS) askSafety();
        else showTechnique('wimhof');
    }

    function askSafety() {
        const ul = $('safety-list');
        ul.innerHTML = '';
        t('safety.list').forEach(text => {
            const li = document.createElement('li');
            li.textContent = text;
            ul.appendChild(li);
        });
        $('safety').hidden = false;
        $('btn-safety-no').focus();
    }

    function closeSafety() { $('safety').hidden = true; }

    $('btn-safety-no').addEventListener('click', () => {
        settings.wimhofCheck.ok += 1;
        settings.wimhofCheck.blocked = false;
        saveSettings();
        closeSafety();
        showTechnique('wimhof');
    });
    $('btn-safety-yes').addEventListener('click', () => {
        settings.wimhofCheck.blocked = true;
        saveSettings();
        closeSafety();
        renderTechList();
    });
    $('safety').addEventListener('click', e => { if (e.target === $('safety')) closeSafety(); });

    // A locked Wim Hof row offers an "ask me again" link under it when tapped.
    function attachRecheck(row) {
        const anchor = row.closest('.practice-row') || row;
        if (anchor.nextElementSibling && anchor.nextElementSibling.classList.contains('recheck-btn')) return;
        const again = document.createElement('button');
        again.className = 'recheck-btn';
        again.textContent = t('safety.recheck');
        again.addEventListener('click', () => askSafety());
        anchor.after(again);
    }

    // ---------- my practices: saved set-ups, and "repeat last practice" ----------
    // A practice remembers the method, its pace, the session length, the cue sound and the
    // ambience mix. The last session's set-up is kept automatically (settings.lastPractice);
    // up to MAX_PRACTICES more can be saved by hand. Names are built from the set-up, so they
    // follow the language. Nothing here leaves the phone.

    function snapshotPractice(tech, minutes) {
        const params = tech === 'custom' ? settings.custom.pattern : settings[tech];
        const ambient = {};
        AMBIENTS.forEach(a => { if (settings.ambient[a.id].on) ambient[a.id] = settings.ambient[a.id].level; });
        return JSON.parse(JSON.stringify({ tech, params, minutes, cue: settings.cue, ring: settings.ring, ambient }));
    }

    const samePractice = (a, b) => !!a && !!b &&
        JSON.stringify([a.tech, a.params, a.minutes, a.cue, a.ambient]) === JSON.stringify([b.tech, b.params, b.minutes, b.cue, b.ambient]);

    // { name: "Box breathing", detail: "4 s · 5 min · Bowl, Rain" }
    function describePractice(p) {
        let name, summary;
        if (p.tech === 'custom') {
            const quick = Programs.QUICK_PATTERNS.find(q => q.pattern.every((v, i) => v === p.params[i]));
            name = t(quick ? 'quick.' + quick.id : 'custom');
            summary = p.params.filter(n => n > 0).map(fmtNum).join(' · ');
        } else {
            name = Programs.text(p.tech, 'name');
            summary = T[p.tech].summary(p.params);
        }
        const bits = [summary];
        if (p.tech !== 'wimhof') bits.push(p.minutes > 0 ? t('practice.minutes', { n: p.minutes }) : t('length.none'));
        const sounds = [p.cue !== 'off' ? t('cue.' + p.cue) : null]
            .concat(AMBIENTS.filter(a => a.id in p.ambient).map(a => t('amb.' + a.id)))
            .filter(Boolean);
        if (sounds.length) bits.push(sounds.join(', '));
        return { name, detail: bits.join(' · ') };
    }

    // Puts a practice's choices back into the settings (without choosing the technique yet).
    function applyPractice(p) {
        Sound.ensure();
        if (p.tech === 'custom') settings.custom.pattern = p.params.slice();
        else settings[p.tech] = { ...settings[p.tech], ...p.params };
        settings.minutes = p.minutes;
        settings.cue = p.cue;
        if (RING_STYLES.includes(p.ring)) settings.ring = p.ring;   // practices saved before "Ring length" existed keep the current choice
        Sound.setCueStyle(p.cue);
        Sound.setRing(settings.ring);
        AMBIENTS.forEach(a => {
            const s = settings.ambient[a.id];
            s.on = a.id in p.ambient;
            if (s.on) s.level = p.ambient[a.id];
            Sound.setAmbient(a.id, s.on, s.level);
        });
        updateChip();
        saveSettings();
    }

    const wimhofLocked = () => settings.wimhofCheck.blocked;

    // One tap: set everything as it was, and start. Wim Hof never skips its safety question.
    function startPractice(p) {
        applyPractice(p);
        if (p.tech === 'wimhof' && (wimhofLocked() || settings.wimhofCheck.ok < SAFETY_ASKS)) {
            if (!wimhofLocked()) openWimhof();
            return;
        }
        settings.technique = p.tech;
        breathingTab = 'techniques';
        saveSettings();
        closeSheet();
        if (session.state !== 'idle') stop(false);
        $('complete').hidden = true;
        rebuildProgram();
        start();
    }

    function practiceButton(p, repeat) {
        const d = describePractice(p);
        const row = document.createElement('button');
        row.className = 'preset' + (repeat ? ' repeat' : '');
        row.innerHTML = `<div><div class="preset-name"></div><div class="preset-desc"></div></div><svg class="play-mark" aria-hidden="true"><use href="#i-play"/></svg>`;
        row.querySelector('.preset-name').textContent = repeat ? t('practice.repeatLast') : d.name;
        row.querySelector('.preset-desc').textContent = repeat ? `${d.name} · ${d.detail}` : d.detail;
        if (p.tech === 'wimhof' && wimhofLocked()) {
            row.classList.add('locked');
            row.querySelector('.preset-desc').textContent = t('safety.locked');
            row.addEventListener('click', () => attachRecheck(row));
        } else {
            row.addEventListener('click', () => startPractice(p));
        }
        return row;
    }

    function renderPractices() {
        const box = $('practices');
        const last = settings.lastPractice;
        const saved = settings.practices;
        box.innerHTML = '';
        if (!last && !saved.length) {
            const empty = document.createElement('p');
            empty.className = 'hint';
            empty.textContent = t('practice.empty');
            box.appendChild(empty);
            return;
        }
        if (last) {
            const wrap = document.createElement('div');
            wrap.className = 'practice-row';
            wrap.appendChild(practiceButton(last, true));
            box.appendChild(wrap);
        }
        saved.forEach((p, i) => {
            const wrap = document.createElement('div');
            wrap.className = 'practice-row';
            wrap.appendChild(practiceButton(p, false));
            const remove = document.createElement('button');
            remove.className = 'icon-btn practice-remove';
            remove.setAttribute('aria-label', t('practice.remove'));
            remove.innerHTML = '<svg aria-hidden="true"><use href="#i-close"/></svg>';
            remove.addEventListener('click', () => {
                settings.practices.splice(i, 1);
                saveSettings();
                renderPractices();
                refreshSaveButtons();
            });
            wrap.appendChild(remove);
            box.appendChild(wrap);
        });
        if (saved.length) {
            const hint = document.createElement('p');
            hint.className = 'hint';
            hint.textContent = t('practice.hint');
            box.appendChild(hint);
        }
    }

    // "Save as my practice" buttons: they show Saved ✓ for a set-up that's already kept, and
    // say so when the list is full.
    function refreshSaveButton(btn, p) {
        if (!p) { btn.hidden = true; return; }
        btn.hidden = false;
        const have = settings.practices.some(q => samePractice(q, p));
        const full = !have && settings.practices.length >= MAX_PRACTICES;
        btn.disabled = have || full;
        btn.textContent = have ? t('practice.saved') : full ? t('practice.full', { n: MAX_PRACTICES }) : t('practice.save');
    }

    function refreshSaveButtons() {
        refreshSaveButton($('btn-tech-save'), detailId ? snapshotPractice(detailId, settings.minutes) : null);
        refreshSaveButton($('btn-custom-save'), snapshotPractice('custom', settings.minutes));
        refreshSaveButton($('btn-done-save'), settings.lastPractice);
    }

    function savePractice(p) {
        if (!p || settings.practices.length >= MAX_PRACTICES || settings.practices.some(q => samePractice(q, p))) return;
        settings.practices.push(JSON.parse(JSON.stringify(p)));
        saveSettings();
        renderPractices();
        refreshSaveButtons();
    }

    $('btn-tech-save').addEventListener('click', () => savePractice(snapshotPractice(detailId, settings.minutes)));
    $('btn-custom-save').addEventListener('click', () => savePractice(snapshotPractice('custom', settings.minutes)));
    $('btn-done-save').addEventListener('click', () => savePractice(settings.lastPractice));

    // ---------- first visit, and a way out of breath focus ----------

    // A new visitor gets one instruction and a one-minute practice; the full tour stays optional.
    function showWelcome() {
        $('welcome').hidden = false;
        $('btn-welcome-start').focus();
    }
    $('btn-welcome-start').addEventListener('click', () => {
        $('welcome').hidden = true;
        start({ minutes: 1 }); // for this practice only; the saved session length is left alone
    });
    $('btn-welcome-tour').addEventListener('click', () => {
        $('welcome').hidden = true;
        Tour.start(tourHooks);
    });
    $('btn-welcome-skip').addEventListener('click', () => { $('welcome').hidden = true; });
    $('welcome').addEventListener('click', e => { if (e.target === $('welcome')) $('welcome').hidden = true; });

    // "Notice your surroundings" (js/notice.js): offered quietly during a session and in the
    // technique list. Opening it pauses a session, so nothing is lost.
    function updateNoticeLink() {
        $('btn-notice').hidden = session.state === 'idle';
    }
    function openNotice() {
        if (sessionActive()) pause();
        closeSheet();
        Notice.open({
            prefs: settings.notice,
            savePrefs: saveSettings,
            ambienceMix: () => AMBIENTS.filter(a => settings.ambient[a.id].on).map(a => t('amb.' + a.id)),
            bell: style => Sound.bell(style),
            buzz: () => { if (settings.vibrate && canVibrate) navigator.vibrate(60); },
            begin: withAmbience => {
                Sound.ensure();
                noticeAmbience = withAmbience;
                syncAmbientGate();
                requestWakeLock();
            },
            end: () => {
                noticeAmbience = false;
                syncAmbientGate();
                if (!sessionActive()) releaseWakeLock();
            },
            sessionPaused: () => session.state === 'paused',
            onClose: goBreathe => {
                showUI();
                if (!goBreathe) return;
                if (session.state === 'paused') resume();
                else start();
            }
        });
    }
    $('btn-notice').addEventListener('click', openNotice);
    $('btn-open-notice').addEventListener('click', openNotice);

    function badge() {
        const b = document.createElement('span');
        b.className = 'badge';
        b.textContent = t('recommended');
        return b;
    }

    let detailId = null;
    function showTechnique(id) {
        detailId = id;
        const tx = field => Programs.text(id, field);
        $('breathing-home').hidden = true;
        $('tech-detail').hidden = false;
        $('btn-tech-back').hidden = false;
        $('pattern-title').textContent = tx('name');
        if (T[id].recommended) $('pattern-title').appendChild(badge());
        $('tech-pro').textContent = tx('pro');
        $('tech-intro').textContent = tx('intro');
        $('tech-caution').hidden = !tx('caution');
        $('tech-caution').textContent = tx('caution') || '';
        const steps = $('tech-steps');
        steps.innerHTML = '';
        tx('steps').forEach(text => {
            const li = document.createElement('li');
            li.textContent = text;
            steps.appendChild(li);
        });
        $('tech-note').textContent = tx('note') || '';
        renderTechControls();
        currentSheet.querySelector('.sheet-body').scrollTop = 0;
    }

    function renderTechControls() {
        const tech = T[detailId];
        const params = settings[detailId];
        const box = $('tech-controls');
        box.innerHTML = '';
        tech.controls.forEach(c => {
            const row = document.createElement('div');
            row.className = 'control-row';
            const label = document.createElement('span');
            label.textContent = t(c.label);
            row.appendChild(label);
            if (c.options) {
                const seg = document.createElement('div');
                seg.className = 'segmented';
                c.options.forEach(([value, key]) => {
                    const b = document.createElement('button');
                    b.textContent = t(key);
                    b.classList.toggle('selected', params[c.key] === value);
                    b.addEventListener('click', () => { params[c.key] = value; saveSettings(); renderTechControls(); });
                    seg.appendChild(b);
                });
                row.appendChild(seg);
            } else {
                row.appendChild(stepperInline(
                    `${fmtNum(params[c.key])}${c.unit ? '<small> ' + t(c.unit) + '</small>' : ''}`,
                    delta => {
                        params[c.key] = Math.min(c.max, Math.max(c.min, Math.round((params[c.key] + delta * c.step) * 10) / 10));
                        saveSettings();
                        renderTechControls();
                    }
                ));
            }
            box.appendChild(row);
        });
        if (tech.describe) {
            const hint = document.createElement('p');
            hint.className = 'hint control-hint';
            hint.textContent = tech.describe(params);
            box.appendChild(hint);
        }
        refreshSaveButtons();
    }

    function stepperInline(valueHtml, onChange) {
        const wrap = document.createElement('div');
        wrap.className = 'stepper-inline';
        wrap.innerHTML = `<button aria-label="${t('aria.less')}"><svg><use href="#i-minus"/></svg></button>
            <div class="stepper-value">${valueHtml}</div>
            <button aria-label="${t('aria.more')}"><svg><use href="#i-plus"/></svg></button>`;
        const [less, more] = wrap.querySelectorAll('button');
        less.addEventListener('click', () => onChange(-1));
        more.addEventListener('click', () => onChange(1));
        return wrap;
    }

    $('btn-tech-back').addEventListener('click', showBreathingHome);

    $('btn-tech-start').addEventListener('click', () => {
        settings.technique = detailId;
        breathingTab = 'techniques';
        saveSettings();
        closeSheet();
        if (session.state !== 'idle') stop(false);
        $('complete').hidden = true;
        rebuildProgram();
        start();
    });

    function renderCustom() {
        const p = settings.custom.pattern;
        const grid = $('stepper-grid');
        grid.innerHTML = '';
        PHASE_KEYS.forEach((key, i) => {
            const min = i % 2 === 0 ? 1 : 0;   // breathing in/out need at least 1s; holds can be off
            const box = document.createElement('div');
            box.className = 'stepper';
            box.innerHTML = `<div class="stepper-label">${t(key)}</div>`;
            const row = stepperInline(p[i] > 0 ? `${fmtNum(p[i])}<small>${t('unit.s')}</small>` : t('off'), delta => {
                const next = p.slice();
                next[i] = Math.min(20, Math.max(min, next[i] + delta * 0.5));
                setCustom(next);
            });
            row.className = 'stepper-row';
            box.appendChild(row);
            grid.appendChild(box);
        });

        const cycle = p.reduce((a, b) => a + b, 0);
        $('bpm-hint').textContent = t('bpmHint', { c: fmtNum(cycle), n: fmtNum(60 / cycle) });

        const chips = $('quick-patterns');
        chips.innerHTML = '';
        Programs.QUICK_PATTERNS.forEach(q => {
            const b = document.createElement('button');
            b.className = 'chip' + (settings.technique === 'custom' && q.pattern.every((v, i) => v === p[i]) ? ' selected' : '');
            b.textContent = t('quick.' + q.id);
            b.addEventListener('click', () => setCustom(q.pattern.slice()));
            chips.appendChild(b);
        });

        drawPreview();
        refreshSaveButtons();
    }

    function setCustom(pattern) {
        settings.custom.pattern = pattern;
        settings.technique = 'custom';
        saveSettings();
        rebuildProgram();
        renderCustom();
    }

    function drawPreview() {
        const prev = $('shape-preview');
        const { ctx, w, h } = Visual.fit(prev);
        const cycle = Programs.build({ ...settings, technique: 'custom' }).cycle;
        Visual.drawShape(ctx, { x: 0, y: 6, w, h: h - 12 }, cycle[0].shape, -1, null, null, null, 2.5);
    }

    // ---------- sounds sheet ----------

    function renderSoundsSheet() {
        $('opt-mute-all').checked = settings.muted;
        document.querySelectorAll('#cue-style button').forEach(b => {
            const on = b.dataset.value === settings.cue;
            b.classList.toggle('selected', on);
            b.setAttribute('aria-pressed', on);
        });
        const vol = $('cue-volume');
        vol.value = settings.cueVolume;
        setSliderFill(vol);
        // "Ring length" only means something for the ringing instruments
        $('ring-block').hidden = !ringApplies();
        document.querySelectorAll('#ring-style button').forEach(b => {
            const on = b.dataset.value === settings.ring;
            b.classList.toggle('selected', on);
            b.setAttribute('aria-pressed', on);
        });
        $('ring-hint').textContent = t('ring.hint.' + settings.ring);

        const grid = $('ambient-grid');
        grid.innerHTML = '';
        AMBIENTS.forEach(a => {
            const tile = document.createElement('button');
            tile.className = 'ambient-tile' + (settings.ambient[a.id].on ? ' on' : '');
            tile.setAttribute('aria-pressed', settings.ambient[a.id].on);
            tile.innerHTML = `<svg aria-hidden="true"><use href="#${a.icon}"/></svg><span></span>`;
            tile.querySelector('span').textContent = t('amb.' + a.id);
            tile.addEventListener('click', () => {
                const s = settings.ambient[a.id];
                s.on = !s.on;
                Sound.ensure();
                Sound.setAmbient(a.id, s.on, s.level);
                // no gate change here: picking a sound sets up the mix, it doesn't start playing it
                saveSettings();
                renderSoundsSheet();
            });
            grid.appendChild(tile);
        });

        const mix = $('ambient-mix');
        mix.innerHTML = '';
        AMBIENTS.filter(a => settings.ambient[a.id].on).forEach(a => {
            const row = document.createElement('label');
            row.className = 'slider-row';
            row.innerHTML = `<span></span><input type="range" min="0" max="1" step="0.01">`;
            row.querySelector('span').textContent = t('amb.' + a.id);
            const input = row.querySelector('input');
            input.value = settings.ambient[a.id].level;
            setSliderFill(input);
            input.addEventListener('input', () => {
                const s = settings.ambient[a.id];
                s.level = parseFloat(input.value);
                setSliderFill(input);
                Sound.setAmbient(a.id, s.on, s.level);
            });
            input.addEventListener('change', saveSettings);
            mix.appendChild(row);
        });
        $('opt-ambient-play').checked = settings.ambientPlaying;
        updateSummaries();
    }

    document.querySelectorAll('#cue-style button').forEach(b => {
        b.addEventListener('click', () => {
            settings.cue = b.dataset.value;
            Sound.setCueStyle(settings.cue);
            Sound.preview(settings.cue);
            saveSettings();
            renderSoundsSheet();
        });
    });

    document.querySelectorAll('#ring-style button').forEach(b => {
        b.addEventListener('click', () => {
            settings.ring = b.dataset.value;
            Sound.setRing(settings.ring);
            Sound.preview(settings.cue);
            saveSettings();
            renderSoundsSheet();
        });
    });

    $('cue-volume').addEventListener('input', e => {
        settings.cueVolume = parseFloat(e.target.value);
        setSliderFill(e.target);
        Sound.setCueLevel(settings.cueVolume);
    });
    $('cue-volume').addEventListener('change', () => {
        Sound.preview(settings.cue);
        saveSettings();
    });

    // ---------- settings sheet ----------

    const DARK_THEMES = ['night', 'dusk', 'forest'];
    const isDark = id => DARK_THEMES.includes(id);

    // A small curated set of dot colors, independent of the theme. [id, hex]
    const BALL_COLORS = [
        ['coral', '#ff7a59'],
        ['amber', '#ffb347'],
        ['mint', '#2ec4b6'],
        ['sky', '#4da8da'],
        ['violet', '#9b7edc'],
        ['rose', '#e85d75']
    ];

    function applyTheme() {
        if (isDark(settings.theme)) settings.lastDark = settings.theme; else settings.lastLight = settings.theme;
        document.body.dataset.theme = settings.theme;
        if (settings.ballColor) document.body.style.setProperty('--ball', settings.ballColor);
        else document.body.style.removeProperty('--ball');
        $('theme-icon').setAttribute('href', isDark(settings.theme) ? '#i-sun' : '#i-moon');
        $('btn-theme').setAttribute('aria-label', t(isDark(settings.theme) ? 'aria.themeLight' : 'aria.themeDark'));
        const color = getComputedStyle(document.body).getPropertyValue('--bg-bottom').trim();
        document.querySelector('meta[name="theme-color"]').setAttribute('content', color);
        Visual.readColors();
        render();
    }

    // "Match the phone's dark mode": switches to the last dark theme when the phone goes dark,
    // and back to the last light theme when it goes light.
    const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    function followPhone() {
        if (!settings.autoDark || !darkQuery || darkQuery.matches === isDark(settings.theme)) return;
        settings.theme = darkQuery.matches ? settings.lastDark : settings.lastLight;
        applyTheme();
        saveSettings();
        renderSettingsSheet();
    }
    if (darkQuery) darkQuery.addEventListener('change', followPhone);
    // Picking a look that goes against the phone means "I want this": stop following the phone,
    // or the app would switch it back the next time it opens.
    function stopFollowingIfOpposite() {
        if (settings.autoDark && darkQuery && darkQuery.matches !== isDark(settings.theme)) settings.autoDark = false;
    }

    $('btn-theme').addEventListener('click', () => {
        settings.theme = isDark(settings.theme) ? settings.lastLight : settings.lastDark;
        stopFollowingIfOpposite();
        applyTheme();
        saveSettings();
        renderSettingsSheet();
    });

    function renderSettingsSheet() {
        const lengths = $('length-options');
        lengths.innerHTML = '';
        LENGTHS.forEach(m => {
            const b = document.createElement('button');
            b.textContent = m > 0 ? t('length.min', { n: m }) : t('length.none');
            b.classList.toggle('selected', settings.minutes === m);
            b.addEventListener('click', () => {
                settings.minutes = m;
                updateChip();
                saveSettings();
                renderSettingsSheet();
            });
            lengths.appendChild(b);
        });

        renderLanguagePicker();

        const themes = $('theme-list');
        themes.innerHTML = '';
        THEMES.forEach(theme => {
            const b = document.createElement('button');
            b.className = 'theme-option' + (settings.theme === theme.id ? ' selected' : '');
            b.innerHTML = `<span class="theme-swatch"></span><span></span>`;
            b.querySelector('.theme-swatch').style.background = theme.swatch;
            b.lastElementChild.textContent = t('theme.' + theme.id);
            b.addEventListener('click', () => {
                settings.theme = theme.id;
                stopFollowingIfOpposite();
                applyTheme();
                saveSettings();
                renderSettingsSheet();
            });
            themes.appendChild(b);
        });

        const balls = $('ball-colors');
        balls.innerHTML = '';
        const autoBtn = document.createElement('button');
        autoBtn.className = 'ball-swatch ball-swatch-auto' + (settings.ballColor ? '' : ' selected');
        autoBtn.setAttribute('aria-label', t('ball.auto'));
        autoBtn.addEventListener('click', () => { settings.ballColor = null; applyTheme(); saveSettings(); renderSettingsSheet(); render(); });
        balls.appendChild(autoBtn);
        BALL_COLORS.forEach(([id, hex]) => {
            const b = document.createElement('button');
            b.className = 'ball-swatch' + (settings.ballColor === hex ? ' selected' : '');
            b.style.background = hex;
            b.setAttribute('aria-label', t('ball.' + id));
            b.addEventListener('click', () => { settings.ballColor = hex; applyTheme(); saveSettings(); renderSettingsSheet(); render(); });
            balls.appendChild(b);
        });

        $('opt-prepare').checked = settings.prepare;
        $('opt-vibrate').checked = settings.vibrate;
        $('opt-vibrate-follow').checked = settings.vibrateFollow;
        $('row-vibrate-follow').hidden = !canVibrate || !settings.vibrate;
        $('opt-wake').checked = settings.wakeLock;
        $('opt-zen-time').checked = settings.zenShowTime;
        $('opt-auto-dark').checked = settings.autoDark;
        updateSummaries();
    }

    // Shape / wave: two small buttons on the main screen
    function renderViewToggle() {
        document.querySelectorAll('#view-toggle button').forEach(b => {
            b.setAttribute('aria-pressed', String(b.dataset.value === settings.visual));
        });
    }
    document.querySelectorAll('#view-toggle button').forEach(b => {
        b.addEventListener('click', () => {
            settings.visual = b.dataset.value;
            session.trail = [];
            saveSettings();
            renderViewToggle();
            render();
        });
    });
    renderViewToggle();

    // Wim Hof: the low sound on each quick breath out, on or off
    function renderExhaleTone() {
        $('btn-exhale-tone').setAttribute('aria-pressed', String(settings.wimhofExhale));
    }
    $('btn-exhale-tone').addEventListener('click', () => {
        settings.wimhofExhale = !settings.wimhofExhale;
        Sound.setLowExhale(settings.wimhofExhale);
        saveSettings();
        renderExhaleTone();
        if (settings.wimhofExhale) Sound.previewLowExhale();   // a sample, so you hear what you switched on
    });
    renderExhaleTone();

    // Calm mode fades out everything marked .fade-ui; #session-meta carries that class only
    // when the person has chosen to hide the time, so it can be excluded on its own.
    function applyZenShowTime() {
        sessionMeta.classList.toggle('fade-ui', !settings.zenShowTime);
    }

    [['opt-prepare', 'prepare'], ['opt-vibrate', 'vibrate'], ['opt-vibrate-follow', 'vibrateFollow'], ['opt-wake', 'wakeLock'], ['opt-zen-time', 'zenShowTime']].forEach(([id, key]) => {
        $(id).addEventListener('change', e => {
            settings[key] = e.target.checked;
            if (key === 'wakeLock') {
                if (!settings.wakeLock) releaseWakeLock();
                else if (session.state === 'running') requestWakeLock();
            }
            if (key === 'vibrate') $('row-vibrate-follow').hidden = !canVibrate || !settings.vibrate;
            if (key === 'vibrate' && settings.vibrate && canVibrate) navigator.vibrate(30);
            // a taste of it: three seconds of pulses getting stronger, as when breathing in
            if (key === 'vibrateFollow' && settings.vibrateFollow && settings.vibrate && canVibrate) navigator.vibrate(breathPulses({ cueKind: 'in', secs: 3 }));
            if (key === 'zenShowTime') applyZenShowTime();
            saveSettings();
        });
    });

    $('opt-auto-dark').addEventListener('change', e => {
        settings.autoDark = e.target.checked;
        saveSettings();
        followPhone();
    });
    if (!darkQuery) $('row-auto-dark').hidden = true;

    if (!canVibrate) { $('row-vibrate').hidden = true; $('row-vibrate-follow').hidden = true; }
    if (!('wakeLock' in navigator)) $('row-wake').hidden = true;

    // ---------- language picker (top corner of the menu) ----------

    function renderLanguagePicker() {
        const current = I18n.LANGUAGES.find(([c]) => c === settings.lang) || I18n.LANGUAGES[0];
        $('lang-current').textContent = current[1];
        const pop = $('lang-pop');
        pop.innerHTML = '';
        I18n.LANGUAGES.forEach(([code, name]) => {
            const b = document.createElement('button');
            b.className = 'lang-option' + (settings.lang === code ? ' selected' : '');
            b.lang = code;
            b.innerHTML = '<span></span><span class="check">✓</span>';
            b.firstChild.textContent = name;
            b.addEventListener('click', () => {
                closeLanguagePicker();
                setLanguage(code);
            });
            pop.appendChild(b);
        });
    }

    function closeLanguagePicker() {
        $('lang-pop').hidden = true;
        $('btn-lang').setAttribute('aria-expanded', 'false');
    }

    $('btn-lang').addEventListener('click', e => {
        e.stopPropagation();
        const pop = $('lang-pop');
        pop.hidden = !pop.hidden;
        $('btn-lang').setAttribute('aria-expanded', String(!pop.hidden));
    });
    document.addEventListener('click', e => {
        if (!$('lang-pop').hidden && !e.target.closest('.lang-picker')) closeLanguagePicker();
    });

    // Switches every text on screen, and the direction (Hebrew reads right to left).
    function setLanguage(code) {
        settings.lang = code;
        saveSettings();
        I18n.setLanguage(code);
        updateChip();
        if (session.state === 'idle') drawIdle();
        if (session.state === 'paused') {
            phaseLabel.textContent = t('paused');
            phaseCount.textContent = t('pressPlayContinue');
        }
        setPlayIcon(sessionActive());
        applyMute();
        renderMenu();
    }

    // ---------- reminders sheet ----------

    const MAX_REMINDERS = 4;
    const reminderMinutes = () => (settings.technique === 'wimhof' ? 10 : settings.minutes || 5);

    function renderReminders() {
        const r = settings.reminders;
        const list = $('reminder-times');
        list.innerHTML = '';
        r.times.forEach((time, i) => {
            const row = document.createElement('div');
            row.className = 'time-row';
            row.innerHTML = `<input type="time" aria-label="${t('aria.reminderTime')}"><button class="icon-btn" aria-label="${t('aria.removeTime')}"><svg><use href="#i-close"/></svg></button>`;
            const input = row.querySelector('input');
            input.value = time;
            input.addEventListener('change', () => {
                if (!input.value) return;
                r.times[i] = input.value;
                saveSettings();
                renderReminders();
            });
            const remove = row.querySelector('button');
            remove.hidden = r.times.length === 1;
            remove.addEventListener('click', () => {
                r.times.splice(i, 1);
                saveSettings();
                renderReminders();
            });
            list.appendChild(row);
        });
        $('btn-add-time').hidden = r.times.length >= MAX_REMINDERS;

        document.querySelectorAll('#reminder-days button').forEach(b => {
            b.classList.toggle('selected', b.dataset.value === r.days);
        });

        const links = $('google-links');
        links.innerHTML = '';
        r.times.forEach(time => {
            const a = document.createElement('a');
            a.className = 'primary-btn';
            a.target = '_blank';
            a.rel = 'noopener';
            a.href = Reminders.googleLink(time, r.days, reminderMinutes());
            a.textContent = r.times.length > 1 ? t('reminders.googleAt', { time: Reminders.label(time) }) : t('reminders.google');
            links.appendChild(a);
        });
        updateSummaries();
    }

    // Lets the tour put the app on the panel a step needs: null (main screen), 'breathing'
    // (technique list), 'technique' (cyclic sighing's page) or 'menu'. Returns true if it changed.
    const tourHooks = {
        show(screen) {
            const open = currentSheet && currentSheet.id;
            if (screen === null) {
                if (!open) return false;
                closeSheet();
                return true;
            }
            if (screen === 'menu') {
                if (open === 'sheet-settings') return false;
                openSheet('sheet-settings');
                return true;
            }
            breathingTab = 'techniques';
            const onList = open === 'sheet-pattern' && $('tech-detail').hidden && !$('tab-techniques').hidden;
            const onSigh = open === 'sheet-pattern' && !$('tech-detail').hidden && detailId === 'sigh';
            if (screen === 'breathing') {
                if (onList) return false;
                if (open === 'sheet-pattern') showBreathingHome(); else openBreathing();
                return true;
            }
            if (screen === 'technique') {
                if (onSigh) return false;
                if (open === 'sheet-pattern') showTechnique('sigh'); else openBreathing('sigh');
                return true;
            }
            return false;
        }
    };

    $('btn-tour').addEventListener('click', () => {
        closeSheet();
        pause();
        $('complete').hidden = true;
        showUI();
        clearTimeout(zenTimer);
        Tour.start(tourHooks);
    });

    $('btn-add-time').addEventListener('click', () => {
        const r = settings.reminders;
        // suggest a time a few hours after the last one
        const [h, m] = r.times[r.times.length - 1].split(':').map(Number);
        r.times.push(`${String((h + 4) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
        saveSettings();
        renderReminders();
    });

    document.querySelectorAll('#reminder-days button').forEach(b => {
        b.addEventListener('click', () => {
            settings.reminders.days = b.dataset.value;
            saveSettings();
            renderReminders();
        });
    });

    $('btn-ics').addEventListener('click', () => {
        const r = settings.reminders;
        Reminders.downloadIcs(r.times, r.days, reminderMinutes());
    });

    // ---------- start up ----------

    Sound.setCueStyle(settings.cue);
    Sound.setRing(settings.ring);
    Sound.setCueLevel(settings.cueVolume);
    Sound.setLowExhale(settings.wimhofExhale);
    AMBIENTS.forEach(a => {
        const s = settings.ambient[a.id];
        if (s.on) Sound.setAmbient(a.id, true, s.level);
    });
    applyTheme();
    followPhone();
    applyMute();
    applyZenShowTime();
    updateChip();
    drawIdle();

    // First time here: a short welcome with one instruction and a one-minute practice. The full tour is one tap away.
    if (firstVisit) {
        saveSettings();
        setTimeout(showWelcome, 700);
    }

    // Offline / installable app support (only works when served from a web address, not a file)
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        // When a new version takes over, reload once to show it, but only while nothing is
        // going on: not mid-session, with no panel, tour or "Well done" card open.
        const hadVersion = !!navigator.serviceWorker.controller;
        let updateReady = false, reloaded = false;
        const idle = () => !sessionActive() && !currentSheet && $('complete').hidden && $('welcome').hidden && !Notice.isOpen() && !document.querySelector('.tour:not([hidden])');
        const reloadIfIdle = () => {
            if (updateReady && !reloaded && idle()) {
                reloaded = true;
                location.reload();
            }
        };
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!hadVersion) return;
            updateReady = true;
            reloadIfIdle();
        });
        setInterval(reloadIfIdle, 20000);

        // A phone keeps the app waiting in the background for days, so look for a new
        // version whenever it comes back to the screen, and every hour while it's open.
        let registration = null;
        const checkForUpdate = () => { if (registration) registration.update().catch(() => {}); };
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                checkForUpdate();
                reloadIfIdle();
            }
        });
        setInterval(checkForUpdate, 60 * 60 * 1000);
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('service-worker.js')
                .then(reg => { registration = reg; })
                .catch(() => {});
        });
    }
})();
