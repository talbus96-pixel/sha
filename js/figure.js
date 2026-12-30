// A person in profile who breathes at the pace of the technique being shown, on each technique's page
// (closed until someone opens it). Two things stand out: the air at the nose or mouth, when the
// technique says which, and the belly, which swells out of the body as you breathe in and sinks back
// as you breathe out. Drawn on a canvas in a 200 × 160 design space, then scaled to fit.
const Figure = (() => {
    const W = 200, H_ = 160;
    let canvas = null, caption = null, line = null, clock = 0, last = 0, raf = 0, shownIndex = -1;
    let colors = {};

    function readColors() {
        const css = getComputedStyle(document.body);
        const v = name => css.getPropertyValue(name).trim();
        colors = { text: v('--text'), accent: v('--accent'), hold: v('--hold'), ball: v('--ball') };
    }

    // [r, g, b] of any CSS colour, read by the browser (see Visual.toRgb for why)
    let probe;
    const rgbCache = {};
    function rgba(color, a) {
        if (!rgbCache[color]) {
            if (!probe) probe = document.createElement('canvas').getContext('2d');
            probe.fillStyle = '#000';
            probe.fillStyle = color;
            const s = probe.fillStyle;
            rgbCache[color] = s[0] === '#' ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
        }
        const [r, g, b] = rgbCache[color];
        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    // ---------- drawing ----------

    // The head is drawn a little smaller than its numbers, around the chin.
    const H = (x, y) => [110 + 0.82 * (x - 110), 55 + 0.82 * (y - 55)];
    const NOSE = H(127.5, 38.5), MOUTH = H(123, 44.5), EYE = H(111, 27);

    // The front of the belly, from the ribs to the lap, pushed forward by b.
    function bellyCurves(p, b) {
        p.bezierCurveTo(119 + b * 0.4, 115, 121 + b, 122, 122 + b, 134);
        p.bezierCurveTo(122 + b, 146, 119 + b * 0.6, 156, 116 + b * 0.2, 164);
    }
    function bellyLine(p, c, b) {
        p.moveTo(123 + c * 0.8 + b * 0.1, 108);
        bellyCurves(p, b);
    }

    // The outline of head, neck and upper body, with the chest (c) and belly (b) pushed forward as the lungs fill.
    function bodyPath(c, b) {
        const p = new Path2D();
        const m = (x, y) => p.moveTo(...H(x, y)), l = (x, y) => p.lineTo(...H(x, y));
        const cv = (a, b2, c2, d, e, f) => p.bezierCurveTo(...H(a, b2), ...H(c2, d), ...H(e, f));
        m(82, 62);
        cv(80, 56, 77, 52, 74, 47);       // back of the head
        cv(66, 34, 70, 12, 92, 8);        // crown
        cv(106, 5, 117, 13, 118, 24);     // forehead
        l(119, 28);                       // brow
        l(126, 37);                       // nose
        cv(127, 38.5, 126.5, 39.5, 125, 39.7);
        l(121.5, 40.3);
        l(122.5, 43);                     // lips
        l(120.5, 44.2);
        l(122, 46);
        cv(122.5, 48, 121, 51, 117, 51.5);   // chin
        l(109, 52.5);
        l(107, 61);                       // throat
        p.bezierCurveTo(113, 63, 119, 66, 122 + c * 0.4, 74);                        // collarbone
        p.bezierCurveTo(126 + c, 84, 127 + c, 98, 123 + c * 0.8 + b * 0.1, 108);      // chest
        bellyCurves(p, b);
        p.lineTo(70, 164);
        p.bezierCurveTo(66, 130, 64, 104, 66, 88);    // lower back
        p.bezierCurveTo(68, 72, 80, 66, ...H(82, 62)); // shoulder blades up to the neck
        p.closePath();
        return p;
    }

    function draw(level, step, time) {
        const r = canvas.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) return;
        const dpr = window.devicePixelRatio || 1;
        const pw = Math.round(r.width * dpr), ph = Math.round(r.height * dpr);
        if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, r.width, r.height);
        const k = Math.min(r.width / W, r.height / H_);
        // the figure sits a little left of centre, leaving room for the air in front of the face
        ctx.translate((r.width - W * k) / 2 - 8 * k, (r.height - H_ * k) / 2);
        ctx.scale(k, k);
        if (document.documentElement.dir === 'rtl') { ctx.translate(W + 16, 0); ctx.scale(-1, 1); }

        const L = Math.min(1, Math.max(0, level));
        const c = 1.5 * L + 3 * Math.max(0, L - 0.72);   // the chest lifts a little, mostly at the very top (the extra sip)
        const b = -3 + 24 * L;                            // the belly does nearly all of the moving
        const body = bodyPath(c, b);

        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.fillStyle = rgba(colors.text, 0.05);
        ctx.fill(body);

        // the belly: a soft light that grows with it
        ctx.save();
        ctx.clip(body);
        const bx = 104 + b * 0.55, by = 134, br = 22 + 20 * L;
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        glow.addColorStop(0, rgba(colors.accent, 0.16 + 0.3 * L));
        glow.addColorStop(0.55, rgba(colors.accent, 0.1 + 0.18 * L));
        glow.addColorStop(1, rgba(colors.accent, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(40, 80, 140, 84);
        ctx.restore();

        // where the belly rests on empty lungs, as a faint dotted line, so you can see it rise past it
        ctx.beginPath();
        bellyLine(ctx, 0, -3);
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = rgba(colors.text, 0.3 * Math.min(1, L * 3));
        ctx.stroke();
        ctx.setLineDash([]);

        // the outline on top
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = rgba(colors.text, 0.5);
        ctx.stroke(body);
        // the front of the belly, in colour
        ctx.beginPath();
        bellyLine(ctx, c, b);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = rgba(colors.accent, 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(EYE[0], EYE[1], 1.2, 0, Math.PI * 2);
        ctx.fillStyle = rgba(colors.text, 0.5);
        ctx.fill();

        // air at the nose or the mouth, where the technique says so
        if (step && step.air) {
            const breathingIn = step.kind === 'in' || step.kind === 'top';
            const [ox, oy] = step.air === 'nose' ? NOSE : MOUTH;
            for (let i = 0; i < 3; i++) {
                const ph = ((time / 1.3) + i / 3) % 1;
                const spread = (i - 1) * 5;
                // breathing in, the air comes towards the face; breathing out, it leaves it
                const d = breathingIn ? 22 - ph * 16 : 4 + ph * 16;
                const x = ox + d, y = oy + spread * (d / 22);
                const a = Math.sin(ph * Math.PI) * 0.85;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + 6, y + spread * 0.25);
                ctx.lineWidth = 1.8;
                ctx.strokeStyle = rgba(colors.accent, a);
                ctx.stroke();
            }
        }

        // the body ends softly at the bottom
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = 'destination-in';
        const fade = ctx.createLinearGradient(0, r.height * 0.84, 0, r.height);
        fade.addColorStop(0, 'rgba(0,0,0,1)');
        fade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, r.width, r.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    // ---------- the breathing loop ----------

    // The technique's own steps, made short enough to watch: Wim Hof gets 5 quick breaths and a
    // 5-second hold instead of 30 breaths and an open-ended one.
    function demoProgram(settings, id) {
        if (id !== 'wimhof') return { cycle: Programs.build({ ...settings, technique: id }).cycle };   // without its rounds: the picture never ends
        const p = Programs.build({ ...settings, technique: 'wimhof', wimhof: { ...settings.wimhof, breaths: 5, rounds: 1 } });
        return { list: p.list.map(s => (s.open ? { ...s, secs: 5, open: false } : s)) };
    }

    // For the picture only: a short stop between breathing in and breathing out, so the change of direction
    // is easy to see. The practice itself has no such stop. Techniques that already hold there don't need
    // it, and Wim Hof's quick breaths have no room for it.
    const TURN_SECONDS = 0.7;
    function figureProgram(settings, id) {
        const prog = demoProgram(settings, id);
        if (!prog.cycle) return prog;
        const cycle = [];
        prog.cycle.forEach((s, i) => {
            cycle.push(s);
            const next = prog.cycle[i + 1];
            if ((s.kind === 'in' || s.kind === 'top') && next && next.kind === 'out') {
                cycle.push({ kind: 'turn', secs: TURN_SECONDS, from: s.to, to: s.to });
            }
        });
        return { cycle };
    }

    const airWords = step => I18n.t(step.airNote || 'air.' + step.air);

    const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function frame(now) {
        raf = 0;
        if (!canvas || !canvas.isConnected || canvas.offsetParent === null) return;   // hidden: stop until shown again
        clock += Math.min(0.1, (now - last) / 1000);
        last = now;
        let step = line.stepAt(clock);
        if (!step) { clock = 0; step = line.stepAt(0); }
        // during the turn the words of the breath in stay; only the air stops
        if (step.index !== shownIndex && step.kind !== 'turn') {
            shownIndex = step.index;
            const bits = [I18n.t(step.label)];
            if (step.air) bits.push(airWords(step));
            caption.textContent = bits.join(' · ');
        }
        draw(line.levelAt(clock), step, now / 1000);
        raf = requestAnimationFrame(frame);
    }

    // Starts (or restarts) the figure for a technique. canvasEl and captionEl are on the technique page.
    function show(canvasEl, captionEl, settings, id) {
        canvas = canvasEl;
        caption = captionEl;
        readColors();
        line = Programs.timeline(figureProgram(settings, id));
        clock = 0;
        shownIndex = -1;
        cancelAnimationFrame(raf);
        raf = 0;
        if (reduce()) {
            // no movement: a still picture halfway through a breath in, with its words
            const step = line.stepAt(0);
            caption.textContent = [I18n.t(step.label)].concat(step.air ? [airWords(step)] : []).join(' · ');
            requestAnimationFrame(() => draw(0.65, step, 0.4));
            return;
        }
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

    // Keeps the figure's pace in step when a control (pace, seconds) changes, without starting over.
    function update(settings, id) {
        if (!canvas) return;
        const at = clock;
        line = Programs.timeline(figureProgram(settings, id));
        clock = at;
        shownIndex = -1;
        if (reduce()) show(canvas, caption, settings, id);
    }

    // after a theme change (the still picture of "reduce motion" has no loop, so it is redrawn here)
    function refreshColors() {
        if (!canvas) return;
        readColors();
        if (reduce() && line) draw(0.65, line.stepAt(0), 0.4);
    }

    return { show, update, refreshColors, demoProgram };
})();
