// Breathing programs: the techniques, custom patterns, the step timeline, and the shape of each cycle.
//
// A program is a list of steps. Each step has a kind:
//   in, pause (a short stop between two breaths in), top (an extra sip of air), holdIn (hold with full lungs), out, holdOut (hold with empty lungs)
// plus its length in seconds and the lung level it goes from and to (0 = empty, 1 = full).
// Repeating programs give a `cycle`, which goes on until the session's time is up. A program with `rounds` ends by
// itself: 4-7-8 is a `cycle` repeated that many times, and Wim Hof is one long `list` of steps.
const Programs = (() => {
    const t = (key, vars) => I18n.t(key, vars);
    // numbers with signs between them (4-7-8, 2 + 1 · 6) keep their left-to-right order inside Hebrew text
    const ltr = s => `\u2066${s}\u2069`;
    const secs = n => `${fmt(n)} ${t('unit.s')}`;

    // 4-7-8 is a short exercise, counted in rounds and not in minutes: Cleveland Clinic's guide does 4 in a row, and
    // the study in the Learn article did 6 and then rested. So it stops by itself, and never does more than 6.
    // tests/check.mjs checks this.
    const WINDDOWN_ROUNDS = { usual: 4, min: 2, max: 6 };
    function windDownRounds(p) {
        const n = Math.round(p.rounds);
        return n >= WINDDOWN_ROUNDS.min && n <= WINDDOWN_ROUNDS.max ? n : WINDDOWN_ROUNDS.usual;
    }
    // How many rounds a practice has, or null when it goes by minutes instead.
    function roundsOf(id, params) {
        if (id === 'wimhof') return params.rounds;
        return id === 'windDown' ? windDownRounds(params) : null;
    }

    // Texts come from i18n.js under '<id>.name' (what it does for you), '<id>.line' (what you do, in a few words),
    // '<id>.pro' (professional name), '<id>.yoga' (its yoga name, only where a documented one exists), '<id>.intro', '<id>.steps', '<id>.more', '<id>.note' and '<id>.caution';
    // read them with text(id, 'intro').
    // color: each technique's own colour, by its character, wherever techniques are listed. They are
    // middle tones that show on light and dark themes alike. Never the only difference between two rows.
    const TECHNIQUES = {
        sigh: {
            recommended: true,
            color: '#2f8fcb',   // open sky: relief
            controls: [
                { key: 'pace', label: 'control.pace', options: [['quick', 'pace.quick'], ['steady', 'pace.steady'], ['slow', 'pace.slow'], ['deep', 'pace.deep']] }
            ],
            describe: p => {
                const s = sighTimes(p);
                return t('sigh.describe', { a: fmt(s.inhale), b: fmt(s.top), c: fmt(s.exhale) });
            },
            summary: p => {
                const s = sighTimes(p);
                return ltr(`${fmt(s.inhale)} + ${fmt(s.top)} · ${fmt(s.exhale)}`);
            }
        },
        box: {
            color: '#b9800f',   // a warm spotlight: focus
            controls: [
                { key: 'count', label: 'control.eachSide', min: 2, max: 10, step: 0.5, unit: 'unit.s' }
            ],
            summary: p => secs(p.count)
        },
        coherent: {
            color: '#2f9a63',   // green: balance
            controls: [
                { key: 'seconds', label: 'control.eachSide', min: 4, max: 7, step: 0.5, unit: 'unit.s' }
            ],
            summary: p => secs(p.seconds)
        },
        windDown: {
            color: '#7a6bd6',   // dusk violet: sleep
            controls: [
                { key: 'pace', label: 'control.pace', options: [['gentle', 'pace.gentle'], ['steady', 'pace.steady'], ['deep', 'pace.deep']] },
                { key: 'rounds', label: 'control.rounds', min: WINDDOWN_ROUNDS.min, max: WINDDOWN_ROUNDS.max, step: 1 }
            ],
            describe: p => {
                const w = windDownTimes(p);
                const total = Math.round((w.inhale + w.hold + w.exhale) * windDownRounds(p));
                const time = ltr(`${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`);
                return t('windDown.describe', { a: fmt(w.inhale), b: fmt(w.hold), c: fmt(w.exhale), t: time });
            },
            summary: p => {
                const w = windDownTimes(p);
                return ltr(`${fmt(w.inhale)}-${fmt(w.hold)}-${fmt(w.exhale)}`);
            }
        },
        nostril: {
            color: '#7f962c',   // moss: a clear head
            controls: [
                { key: 'seconds', label: 'control.eachBreath', min: 3, max: 7, step: 0.5, unit: 'unit.s' }
            ],
            summary: p => secs(p.seconds)
        },
        // a long breath in and a short breath out: see WAKE_PACES
        wake: {
            color: '#cf5f92',   // dawn rose: waking up
            controls: [
                { key: 'pace', label: 'control.pace', options: [['steady', 'pace.steady'], ['slow', 'pace.slow']] }
            ],
            describe: p => {
                const w = wakeTimes(p);
                return t('wake.describe', { a: fmt(w.inhale), b: fmt(w.exhale) });
            },
            summary: p => {
                const w = wakeTimes(p);
                return ltr(`${fmt(w.inhale)} · ${fmt(w.exhale)}`);
            }
        },
        wimhof: {
            color: '#de5a35',   // ember: energy
            controls: [
                { key: 'breaths', label: 'control.breaths', min: 20, max: 50, step: 5 },
                { key: 'rounds', label: 'control.rounds', min: 1, max: 5, step: 1 },
                { key: 'pace', label: 'control.pace', options: [['slow', 'pace.slow'], ['medium', 'pace.medium'], ['fast', 'pace.fast']] }
            ],
            summary: p => t('roundsCount', { n: p.rounds })
        }
    };

    // Nose or mouth, only where the technique's own instructions say so ('<id>.steps' in i18n.js).
    // Shown as a small hint under the countdown. Kinds not listed get no hint.
    const AIRWAYS = {
        sigh: { in: 'nose', top: 'nose', out: 'mouth' },
        box: { in: 'nose' },
        nostril: { in: 'nose', out: 'nose' },
        wake: { in: 'nose', out: 'nose' },
        coherent: { in: 'nose' },
        windDown: { in: 'nose', out: 'mouth' }
    };
    const withAir = (id, steps) => {
        const air = AIRWAYS[id] || {};
        steps.forEach(s => { if (air[s.kind]) s.air = air[s.kind]; });
        return steps;
    };

    function text(id, field) {
        const key = `${id}.${field}`;
        return I18n.has(key) ? t(key) : null;
    }

    // The small line under a technique's name, on its page and in its article: the professional name, and the yoga name if it has one
    function officialName(id) {
        const yoga = text(id, 'yoga');
        return text(id, 'pro') + (yoga ? ` (${t('yogaName', { name: yoga })})` : '');
    }

    const QUICK_PATTERNS = [
        { id: 'short', pattern: [4, 2, 4, 2] },
        { id: 'relax', pattern: [4, 0, 6, 0] },
        { id: 'triangle', pattern: [4, 4, 4, 0] }
    ];

    const PACE_SECONDS = { slow: 3.5, medium: 2.6, fast: 1.9 };

    // Wind-down breathing keeps the classic 4:7:8 ratio; the pace scales all three sides together.
    const WINDDOWN_PACES = {
        gentle: { inhale: 3, hold: 5.25, exhale: 6 },
        steady: { inhale: 4, hold: 7, exhale: 8 },
        deep: { inhale: 5, hold: 8.75, exhale: 10 }
    };
    function windDownTimes(p) { return WINDDOWN_PACES[p.pace] || WINDDOWN_PACES.steady; }

    // Cyclic sighing paces: the breath out is always twice the two breaths in combined. The pause between
    // the two breaths in is a real, silent stop, so the second one is clearly a separate breath.
    const SIGH_PACES = {
        quick: { inhale: 1.5, pause: 0.7, top: 0.7, exhale: 4.4 },
        steady: { inhale: 2, pause: 1, top: 1, exhale: 6 },
        slow: { inhale: 3, pause: 1, top: 1, exhale: 8 },
        deep: { inhale: 4, pause: 1.2, top: 1, exhale: 10 }
    };
    function sighTimes(p) { return SIGH_PACES[p.pace] || SIGH_PACES.steady; }
    const RECOVERY_HOLD = 15;

    function fmt(n) { return String(Math.round(n * 10) / 10); }

    // Fills in from/to lung levels and labels, and attaches the shape the steps make together.
    function finishCycle(steps) {
        let level = 0;
        steps.forEach((s, i) => {
            s.from = level;
            if (s.peak != null) s.to = s.peak;   // a breath that isn't meant to fill the lungs
            else if (s.kind === 'in') s.to = steps[i + 1] && steps[i + 1].kind === 'pause' ? 0.72 : 1;
            else if (s.kind === 'top') s.to = 1;
            else if (s.kind === 'out') s.to = 0;
            else s.to = level;
            level = s.to;
            s.label = s.label || 'step.' + s.kind; // a translation key, looked up when shown
            s.cueKind = s.cueKind || s.kind;
        });
        const shape = buildShape(steps);
        steps.forEach((s, i) => { s.shape = shape; s.edge = i; });
        return steps;
    }

    function cycleFromPattern(p) {
        const kinds = ['in', 'holdIn', 'out', 'holdOut'];
        return finishCycle(kinds.map((kind, i) => ({ kind, secs: p[i] })).filter(s => s.secs > 0));
    }

    // Returns { cycle }, { cycle, rounds } or { list, rounds } for the chosen technique (see the top of this file).
    function build(settings) {
        const t = settings.technique;
        if (t === 'sigh') {
            const p = sighTimes(settings.sigh);
            return {
                cycle: withAir('sigh', finishCycle([
                    { kind: 'in', secs: p.inhale },
                    { kind: 'pause', secs: p.pause },
                    { kind: 'top', secs: p.top },
                    { kind: 'out', secs: p.exhale, label: 'step.outSlow' }
                ]))
            };
        }
        if (t === 'box') {
            const c = settings.box.count;
            return { cycle: withAir('box', cycleFromPattern([c, c, c, c])) };
        }
        if (t === 'nostril') return { cycle: withAir('nostril', buildNostril(settings.nostril)) };
        if (t === 'wake') return { cycle: withAir('wake', buildWake(settings.wake)) };
        if (t === 'wimhof') return buildWimHof(settings.wimhof);
        if (t === 'coherent') {
            const c = settings.coherent.seconds;
            return { cycle: withAir('coherent', cycleFromPattern([c, 0, c, 0])) };
        }
        if (t === 'windDown') {
            const w = windDownTimes(settings.windDown);
            return { cycle: withAir('windDown', cycleFromPattern([w.inhale, w.hold, w.exhale, 0])), rounds: windDownRounds(settings.windDown) };
        }
        return { cycle: cycleFromPattern(settings.custom.pattern) };
    }

    // A long breath in and a short breath out, twice as long in as out (yoga's "brahmana" breathing; the long-in,
    // short-out rhythm was also tested by Van Diest 2014 and Telles 2023). Everyone sees it, so KEEP IT GENTLE:
    // one steady rhythm, no holds, at most 10 breaths a minute (an ordinary resting rate or slower) and
    // never completely full lungs (peak below 1). tests/check.mjs checks these limits.
    const WAKE_PACES = { steady: { inhale: 4, exhale: 2 }, slow: { inhale: 6, exhale: 3 } };
    function wakeTimes(p) { return WAKE_PACES[p.pace] || WAKE_PACES.steady; }
    function buildWake(p) {
        const w = wakeTimes(p);
        return finishCycle([
            { kind: 'in', secs: w.inhale, peak: 0.85 },
            { kind: 'out', secs: w.exhale }
        ]);
    }

    // Alternate nostril breathing, without holds: in left, out right, in right, out left. One cycle is two breaths.
    // The nostril is in the step's own words, because the exercise can't be followed without it; `airNote` says
    // which one to close.
    function buildNostril(p) {
        const pair = (from, to) => finishCycle([
            { kind: 'in', secs: p.seconds, label: 'step.in.' + from, airNote: 'air.close.' + to },
            { kind: 'out', secs: p.seconds, label: 'step.out.' + to, airNote: 'air.close.' + from }
        ]);
        const steps = [...pair('left', 'right'), ...pair('right', 'left')];
        steps.forEach(s => { s.shape = steps[0].shape; });   // each breath goes once round the same loop
        return steps;
    }

    function buildWimHof(p) {
        const pace = PACE_SECONDS[p.pace] || PACE_SECONDS.medium;
        const list = [];
        for (let r = 1; r <= p.rounds; r++) {
            for (let b = 1; b <= p.breaths; b++) {
                const pair = finishCycle([
                    { kind: 'in', secs: pace * 0.55, cueKind: 'powerIn' },
                    { kind: 'out', secs: pace * 0.45, cueKind: 'powerOut', label: 'step.letGo' }
                ]);
                pair.forEach(s => { s.count = `${b} / ${p.breaths}`; s.round = r; });
                list.push(...pair);
            }
            const recovery = finishCycle([
                // the hold on empty lungs lasts until the person taps "Breathe in"
                { kind: 'holdOut', secs: Infinity, vis: RECOVERY_HOLD, open: true, cueKind: 'retain', label: 'step.retain' },
                { kind: 'in', secs: 2, label: 'step.deepIn' },
                { kind: 'holdIn', secs: RECOVERY_HOLD },
                { kind: 'out', secs: 2.5, label: 'step.letGo' }
            ]);
            recovery.forEach(s => { s.round = r; });
            list.push(...recovery);
        }
        return { list, rounds: p.rounds };
    }

    // ---------- timeline: steps laid out in time ----------

    const easeInOutSine = x => -(Math.cos(Math.PI * x) - 1) / 2;
    const isBreath = s => s.kind === 'in' || s.kind === 'top' || s.kind === 'out';

    function timeline(program) {
        const steps = [];

        function generate(i) {
            if (program.cycle) {
                const round = Math.floor(i / program.cycle.length) + 1;
                if (program.rounds && round > program.rounds) return null;
                return { ...program.cycle[i % program.cycle.length], round };
            }
            return program.list[i] ? { ...program.list[i] } : null;
        }

        function extend() {
            const prev = steps[steps.length - 1];
            if (prev && !isFinite(prev.secs)) return false; // can't see past an open-ended hold
            const s = generate(steps.length);
            if (!s) return false;
            s.start = prev ? prev.start + prev.secs : 0;
            s.index = steps.length;
            steps.push(s);
            return true;
        }

        // The step running at time t, or null once a finite program is over.
        function stepAt(t) {
            if (!steps.length && !extend()) return null;
            if (t < 0) return steps[0];
            for (;;) {
                const last = steps[steps.length - 1];
                if (last.start + last.secs > t) break;
                if (!extend()) return null;
            }
            let lo = 0, hi = steps.length - 1;
            while (lo < hi) {
                const mid = (lo + hi + 1) >> 1;
                if (steps[mid].start <= t) lo = mid; else hi = mid - 1;
            }
            return steps[lo];
        }

        // 0..1 progress through a step, eased for breaths so movement feels natural
        function progress(step, t) {
            if (!isFinite(step.secs)) return 0;
            const x = Math.min(1, Math.max(0, (t - step.start) / step.secs));
            return isBreath(step) ? easeInOutSine(x) : x;
        }

        function levelAt(t) {
            if (t < 0) return 0;
            const s = stepAt(t);
            if (!s) return 0;
            return s.from + (s.to - s.from) * progress(s, t);
        }

        // Ends an open-ended hold at time t.
        function close(step, t) {
            step.secs = Math.max(0.5, t - step.start);
        }

        return { stepAt, progress, levelAt, close };
    }

    function cycleSeconds(program) {
        if (!program.cycle) return 10;
        return program.cycle.reduce((a, s) => a + s.secs, 0);
    }

    // ---------- shapes ----------
    // The dot rises while breathing in, falls while breathing out and moves sideways while holding,
    // so the timings draw the shape: equal steps make a square, unequal holds a rectangle,
    // one hold a triangle. Patterns with no holds go around a loop instead.

    function buildShape(steps) {
        const hasHold = steps.some(s => s.kind === 'holdIn' || s.kind === 'holdOut');
        const vis = s => (isFinite(s.secs) ? s.secs : s.vis);
        if (!hasHold) {
            // the dot stands still during a pause, so a pause takes no room on the loop
            const room = s => (s.kind === 'pause' ? 0 : vis(s));
            const total = steps.reduce((a, s) => a + room(s), 0);
            let acc = 0;
            const arcs = steps.map(s => {
                const a = acc / total;
                acc += room(s);
                return [a, acc / total];
            });
            return { type: 'loop', arcs, kinds: steps.map(s => s.kind) };
        }
        const inSecs = steps.filter(s => s.kind === 'in' || s.kind === 'top').reduce((a, s) => a + vis(s), 0) || 1;
        const width = s => vis(s) / inSecs;
        const topHolds = steps.filter(s => s.kind === 'holdIn').reduce((a, s) => a + width(s), 0);
        const bottomHolds = steps.filter(s => s.kind === 'holdOut').reduce((a, s) => a + width(s), 0);
        let x = 0, y = steps[0].from;
        const edges = steps.map(s => {
            const p0 = [x, y];
            if (s.kind === 'holdIn') x += width(s);
            else if (s.kind === 'holdOut') x -= width(s);
            else if (s.kind === 'out') x += bottomHolds - topHolds; // whatever closes the shape
            y = s.to;
            return [p0, [x, y]];
        });
        const xs = edges.flat().map(p => p[0]);
        return { type: 'poly', edges, kinds: steps.map(s => s.kind), minX: Math.min(...xs), maxX: Math.max(...xs) };
    }

    return { TECHNIQUES, QUICK_PATTERNS, text, officialName, roundsOf, build, timeline, cycleSeconds, fmt, ltr };
})();
