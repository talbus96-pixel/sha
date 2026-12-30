// The app, part 2 of 6: the breathing session (start, pause, stop, the clock), drawing the shape
// or wave, vibration, keeping the screen awake, and calm mode.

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
    holds: [],          // how long each open hold lasted
    limit: null,        // minutes for this session only (the first-visit practice); null = the saved length
    tech: null,         // what this session is, noted when it starts: the choice on the screen may change before it is logged
    detail: null,
    bedtime: false,     // a practice before sleep: no questions afterwards (offerSurvey in app.js)
    trail: [],
    lastFrame: 0,
    rafId: 0
};

// A hold on empty lungs that lasts until a tap (a step with `open`; only the personal version, my/, has one): when it began and (once the person taps) ended, so the wave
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

// true when this technique shows the "through your nose / mouth" line, which needs a little more room at the top
const showsAirway = () => settings.airHint && !!program.cycle && program.cycle.some(s => s.air);

const readoutEl = document.querySelector('.readout');
function visualBox(w, h) {
    // leave room for the words at the top and the "Breathe in" button at the bottom. The nose/mouth
    // line is counted even while it's hidden (get ready, pause), so the picture doesn't jump.
    const air = showsAirway();
    const words = readoutEl.offsetTop + readoutEl.offsetHeight + (air && airway.hidden ? 27 : 0) + 6;
    const top = Math.max(Math.min(110, h * 0.22) + (air ? 18 : 0), air ? words : 0);
    return { x: 0, y: top, w, h: h - top - 56 };
}

function render() {
    const { ctx, w, h } = Visual.fit(canvas);
    const box = visualBox(w, h);
    if (box.w <= 0 || box.h <= 20) return;   // a window too small to draw in
    const step = session.step || line.stepAt(0);
    if (!step) return;
    const at = session.state === 'prepare' || !session.step ? 0 : session.clock;
    const waiting = openHoldActive(step);
    const pulse = waiting ? ((session.clock - step.start) % PULSE_SECONDS) / PULSE_SECONDS : null;
    // the soft light behind the shape and wave
    if (settings.glow && session.state !== 'idle') {
        Visual.drawGlow(ctx, box, waveLevel(at), Math.min(1, session.time / 1.5));
    }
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

// true while such a wait is running (the hold on empty lungs, before the tap)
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
    if (program.list) return 11;
    return Math.min(30, Math.max(9, Programs.cycleSeconds(program) * 1.6));
}

function drawIdle() {
    session.trail = [];
    updateAirway(null);
    phaseLabel.textContent = t('ready');
    phaseCount.textContent = program.idleText ? program.idleText() : patternSummary();
    sessionMeta.innerHTML = '&nbsp;';
    nextBtn.hidden = true;
    render();
}

function patternSummary() {
    if (!program.cycle) return '';
    const breaths = program.cycle.filter(s => s.kind === 'in').length;   // some cycles hold several breaths
    const per = 60 * breaths / Programs.cycleSeconds(program);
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

// The small "through your nose / mouth" line under the countdown. It only changes when the
// step does, so its little air animation isn't restarted on every frame.
// step: the running step, or null to hide it (idle, get ready, paused).
const airway = $('airway');
function updateAirway(step) {
    const air = settings.airHint && step && step.air ? step.air : '';
    if (airway.dataset.air === air && airway.dataset.index === String(step ? step.index : '')) return;
    airway.dataset.air = air;
    airway.dataset.words = air ? step.airNote || 'air.' + air : '';
    airway.dataset.index = step ? step.index : '';
    airway.classList.toggle('in', !!step && (step.kind === 'in' || step.kind === 'top'));
    airway.hidden = !air;
    if (air) {
        $('airway-text').textContent = t(airway.dataset.words);
        // restart the flowing air for each new breath
        airway.classList.remove('flow');
        void airway.offsetWidth;
        airway.classList.add('flow');
    }
}

function updateReadout(step) {
    updateAirway(step);
    phaseLabel.textContent = t(step.label);
    if (step.open) phaseCount.textContent = fmtTime(session.clock - step.start);
    else if (step.count) phaseCount.textContent = step.count;
    else if (step.kind === 'pause') phaseCount.textContent = '\u00a0';   // too short to count
    else phaseCount.textContent = Math.max(1, Math.ceil(step.start + step.secs - session.clock));
}

// ---------- session flow ----------

function setPlayIcon(playing) {
    const href = playing ? '#i-pause' : '#i-play';
    if (playIcon.getAttribute('href') !== href) {
        const svg = playIcon.parentNode;
        svg.classList.remove('swap');
        void svg.getBoundingClientRect();   // lets the little turn play again
        svg.classList.add('swap');
    }
    playIcon.setAttribute('href', href);
    playBtn.setAttribute('aria-label', t(playing ? 'aria.pause' : 'aria.start'));
}

// opts.minutes: a length for this session only, without changing the saved one. opts.bedtime: continues 4-7-8 before sleep
function start(opts) {
    Sound.ensure();
    line = Programs.timeline(program);
    holdSpan = dotBlend = null;
    Object.assign(session, {
        state: settings.prepare ? 'prepare' : 'running',
        time: 0, clock: 0, prep: PREPARE_SECONDS, step: null, breaths: 0, holds: [], trail: [],
        limit: opts && opts.minutes != null ? opts.minutes : null,
        tech: settings.technique, detail: techDetail(),
        bedtime: settings.technique === 'windDown' || !!(opts && opts.bedtime),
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
    updateAirway(null);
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

function stopSession(completed) {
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
    rebuildProgram();   // also picks up a pace or rounds that were changed during the session
    if (wasActive && (completed || time >= 30)) {
        Stats.add({ tech: session.tech, secs: time, breaths, holds, detail: session.detail, start: startedAt });
        countUp($('done-time'), time, fmtTime);
        countUp($('done-breaths'), breaths, n => String(Math.round(n)));
        const extra = $('done-extra');
        extra.hidden = !holds.length;
        extra.textContent = holds.length ? t('done.holds', { list: holds.map(fmtTime).join('  ·  ') }) : '';
        refreshSaveButton($('btn-done-save'), settings.lastPractice, 'practice.saveThis');
        Notice.fillQuote($('done-quote'));
        // 4-7-8 is short on purpose, so its card offers a breath without holds to go on with (not to someone who stopped it early)
        $('btn-done-more').hidden = !(completed && session.tech === 'windDown');
        $('complete').classList.toggle('with-more', !$('btn-done-more').hidden);
        $('done-more-name').textContent = t('done.more', { name: Programs.text(BEDTIME_NEXT, 'name') });
        $('done-more-hint').textContent = t('done.moreHint', { time: settings.minutes > 0 ? t('length.min', { n: settings.minutes }) : t('length.none') });
        $('complete').hidden = false;
    }
}

// The "Well done" numbers count up from zero over about a second (or appear at once with "reduce motion").
function countUp(el, to, format) {
    el.textContent = format(to);
    if (reduceMotion() || !to) return;
    const begin = performance.now(), dur = 1100;
    const step = now => {
        const k = Math.min(1, (now - begin) / dur);
        el.textContent = format(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = format(0);
    requestAnimationFrame(step);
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
        updateAirway(null);
        phaseLabel.textContent = t('getReady');
        phaseCount.textContent = Math.max(1, Math.ceil(session.prep));
        sessionMeta.textContent = program.readyText ? program.readyText() : '\u00a0';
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
                if (timeUp()) { stopSession(true); return; }
            }
            if (!step) { stopSession(true); return; }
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

// Ends a hold that lasts until a tap.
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

stopBtn.addEventListener('click', () => stopSession(false));
nextBtn.addEventListener('click', endOpenHold);
// While holding on empty lungs, a tap anywhere on the breathing area means "I need air": the
// breath in starts at once, followed by the 15-second hold. (Taps on buttons keep their own job.)
$('stage').addEventListener('click', e => {
    if (e.target.closest('button')) return;
    endOpenHold();
});
$('btn-done').addEventListener('click', () => {
    $('complete').hidden = true;
    offerSurvey();
});
const BEDTIME_NEXT = 'coherent';   // the breath to go on with after 4-7-8, for the usual session length
$('btn-done-more').addEventListener('click', () => {
    $('complete').hidden = true;
    closeSheet();
    settings.technique = BEDTIME_NEXT;
    saveSettings();
    rebuildProgram();
    start({ bedtime: true });
});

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
        Stats.add({ tech: session.tech, secs: session.time, breaths: session.breaths, holds: session.holds, detail: session.detail, start: session.startedAt });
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
    if (!settings.vibrate || !canVibrate || ['powerIn', 'powerOut', 'pause'].includes(step.cueKind)) return;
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
