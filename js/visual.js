// Draws the breathing guide on a canvas: either the shape view or the wave view.
const Visual = (() => {
    let colors = {};

    // Re-read the theme colours (call after the theme changes).
    function readColors() {
        const css = getComputedStyle(document.body);
        const v = name => css.getPropertyValue(name).trim();
        colors = { accent: v('--accent'), hold: v('--hold'), ball: v('--ball'), text: v('--text'), faint: v('--faint') };
    }

    // Matches the canvas's pixel size to its on-screen size; returns the size in CSS pixels.
    function fit(canvas) {
        const dpr = window.devicePixelRatio || 1;
        const r = canvas.getBoundingClientRect();
        const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, r.width, r.height);
        return { ctx, w: r.width, h: r.height };
    }

    // Turns any CSS colour (#rgb, #rrggbb, rgb(), a name…) into [r, g, b]. The browser does the
    // reading: a canvas hands back what it was given as #rrggbb or rgba(…), so a theme written
    // in another colour format still draws instead of silently breaking.
    const rgbCache = {};
    let probe;
    function toRgb(color) {
        if (rgbCache[color]) return rgbCache[color];
        if (!probe) probe = document.createElement('canvas').getContext('2d');
        probe.fillStyle = '#000';
        probe.fillStyle = color;
        const s = probe.fillStyle;
        const rgb = s[0] === '#'
            ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
            : (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
        return (rgbCache[color] = rgb);
    }

    function withAlpha(color, alpha) {
        const [r, g, b] = toRgb(color);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    const edgeColor = kind => (kind === 'holdIn' || kind === 'holdOut' ? colors.hold : colors.accent);

    // ---------- shape view ----------

    // Converts shape coordinates (x sideways, y = lung level 0..1) into canvas positions.
    function polyMapper(shape, box) {
        const w = Math.max(0.01, shape.maxX - shape.minX);
        // keep very wide or very narrow shapes readable
        const ratio = Math.min(2, Math.max(0.5, w));
        const sx = ratio / w;
        const size = Math.min(box.w * 0.8 / (w * sx), box.h * 0.8, 320 / Math.max(ratio, 1));
        const midX = (shape.minX + shape.maxX) / 2;
        return ([x, y]) => [box.x + box.w / 2 + (x - midX) * sx * size, box.y + box.h / 2 + (0.5 - y) * size];
    }

    function loopGeometry(box) {
        const r = Math.min(box.w, box.h) * 0.38;
        return { cx: box.x + box.w / 2, cy: box.y + box.h / 2, r: Math.min(r, 160) };
    }

    // angle on the loop: starts at the bottom and goes up the left side first
    const loopAngle = frac => Math.PI / 2 + frac * 2 * Math.PI;

    // Position of the dot for a step of a cycle at a given progress (0..1).
    function shapePoint(step, prog, box) {
        const shape = step.shape;
        if (shape.type === 'loop') {
            const g = loopGeometry(box);
            const [a, b] = shape.arcs[step.edge];
            const ang = loopAngle(a + (b - a) * prog);
            return [g.cx + g.r * Math.cos(ang), g.cy + g.r * Math.sin(ang)];
        }
        const map = polyMapper(shape, box);
        const [p0, p1] = step.shape.edges[step.edge];
        const a = map(p0), b = map(p1);
        return [a[0] + (b[0] - a[0]) * prog, a[1] + (b[1] - a[1]) * prog];
    }

    // activeEdge: the side to highlight, or -1 for none
    // pulse: 0..1 while waiting on an open-ended hold, a ring spreads out from the dot so it never feels still
    function drawShape(ctx, box, shape, activeEdge, dot, trail, pulse, lineWidth = 3) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = lineWidth;

        if (shape.type === 'loop') {
            const g = loopGeometry(box);
            shape.arcs.forEach(([a, b], i) => {
                const gap = shape.arcs.length > 1 ? 0.012 : 0;
                ctx.beginPath();
                ctx.arc(g.cx, g.cy, g.r, loopAngle(a + gap), loopAngle(b - gap));
                ctx.strokeStyle = withAlpha(edgeColor(shape.kinds[i]), i === activeEdge ? 0.95 : 0.28);
                ctx.stroke();
            });
        } else {
            const map = polyMapper(shape, box);
            shape.edges.forEach(([p0, p1], i) => {
                const a = map(p0), b = map(p1);
                if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) return;
                ctx.beginPath();
                ctx.moveTo(a[0], a[1]);
                ctx.lineTo(b[0], b[1]);
                ctx.strokeStyle = withAlpha(edgeColor(shape.kinds[i]), i === activeEdge ? 0.95 : 0.28);
                ctx.stroke();
            });
        }

        if (trail) {
            trail.forEach((p, i) => {
                const a = (i + 1) / trail.length;
                ctx.beginPath();
                ctx.arc(p[0], p[1], 2 + 4 * a, 0, Math.PI * 2);
                ctx.fillStyle = withAlpha(colors.ball, 0.28 * a);
                ctx.fill();
            });
        }
        if (dot && pulse != null) {
            const r = lineWidth > 2 ? 9 : 6;
            ctx.beginPath();
            ctx.arc(dot[0], dot[1], r + pulse * r * 3.4, 0, Math.PI * 2);
            ctx.lineWidth = 2;
            ctx.strokeStyle = withAlpha(colors.ball, 0.45 * (1 - pulse));
            ctx.stroke();
        }
        if (dot) drawDot(ctx, dot[0], dot[1], lineWidth > 2 ? 9 : 6);
    }

    function drawDot(ctx, x, y, r) {
        ctx.save();
        ctx.shadowColor = colors.ball;
        ctx.shadowBlur = r * 2.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = colors.ball;
        ctx.fill();
        ctx.restore();
    }

    // ---------- wave view ----------
    // A line of lung level over time scrolls past a fixed dot: the part ahead shows what's coming.

    function drawWave(ctx, box, levelAt, t, windowSecs) {
        const pps = box.w / windowSecs;
        const dotX = box.x + box.w * 0.3;
        const h = Math.min(box.h * 0.5, 230);
        const top = box.y + (box.h - h) / 2;
        const yFor = level => top + (1 - level) * h;

        // faint guides for empty and full
        ctx.lineWidth = 1;
        ctx.strokeStyle = withAlpha(colors.text, 0.06);
        [0, 1].forEach(l => {
            ctx.beginPath();
            ctx.moveTo(box.x, yFor(l));
            ctx.lineTo(box.x + box.w, yFor(l));
            ctx.stroke();
        });

        const pts = [];
        for (let x = box.x; x <= box.x + box.w + 3; x += 3) {
            pts.push([x, yFor(levelAt(t + (x - dotX) / pps))]);
        }
        const split = pts.findIndex(p => p[0] >= dotX);

        // soft fill under the part still to come
        const grad = ctx.createLinearGradient(0, top, 0, top + h);
        grad.addColorStop(0, withAlpha(colors.accent, 0.16));
        grad.addColorStop(1, withAlpha(colors.accent, 0));
        ctx.beginPath();
        ctx.moveTo(pts[split][0], top + h);
        for (let i = split; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[pts.length - 1][0], top + h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        [[0, split + 1, 0.3], [split, pts.length, 0.95]].forEach(([from, to, alpha]) => {
            ctx.beginPath();
            for (let i = from; i < to; i++) {
                if (i === from) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]);
            }
            ctx.strokeStyle = withAlpha(colors.accent, alpha);
            ctx.stroke();
        });

        drawDot(ctx, dotX, yFor(levelAt(t)), 9);
    }

    // ---------- sunset view ----------
    // The sun rises as you breathe in and sinks into a calm sea as you breathe out, like the
    // app's icon. While you hold, a thin arc fills around it, so a hold still shows its progress.
    // o: { level 0..1, kind (step kind or null), holdProg 0..1 or null, pulse 0..1 or null, time (seconds) }

    // Mixes a colour with white (amount 0..1), for the bright middle of the sun.
    function lighten(color, amount, alpha = 1) {
        const [r, g, b] = toRgb(color).map(c => Math.round(c + (255 - c) * amount));
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    // Dark themes have light text; stars and the moon only show on those.
    function darkTheme() {
        const [r, g, b] = toRgb(colors.text || '#000');
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
    }

    // Fixed star positions (0..1 of the sky), so they don't jump between frames.
    const STARS = Array.from({ length: 16 }, (_, i) => {
        const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12345.6789;
        return [a - Math.floor(a), b - Math.floor(b), 0.6 + (i % 3) * 0.3, i * 1.7];
    });

    // Adds gradient stops that ease in and out (smoothstep), so a fade has no visible edge.
    // color(a) gets 0..1 across the span from..to of the gradient.
    function softStops(grad, color, from = 0, to = 1) {
        for (let i = 0; i <= 8; i++) {
            const x = i / 8;
            grad.addColorStop(from + (to - from) * x, color(x * x * (3 - 2 * x)));
        }
    }

    // A small crescent moon, drawn once per size and colour and then reused.
    const moonCache = {};
    function moonImage(r) {
        const key = r + colors.hold;
        if (moonCache[key]) return moonCache[key];
        const dpr = window.devicePixelRatio || 1;
        const c = document.createElement('canvas');
        c.width = c.height = Math.ceil((r * 2 + 4) * dpr);
        const m = c.getContext('2d');
        m.scale(dpr, dpr);
        m.beginPath();
        m.arc(r + 2, r + 2, r, 0, Math.PI * 2);
        m.fillStyle = lighten(colors.hold, 0.45);
        m.fill();
        m.globalCompositeOperation = 'destination-out';
        m.beginPath();
        m.arc(r + 2 + r * 0.55, r + 2 - r * 0.35, r * 0.92, 0, Math.PI * 2);
        m.fill();
        return (moonCache[key] = c);
    }

    function sunGeometry(box) {
        const R = Math.max(20, Math.min(52, Math.min(box.w, box.h) * 0.12));
        const horizon = box.y + box.h * 0.68;
        const high = box.y + Math.max(R * 1.6, box.h * 0.1) + R;
        const low = horizon + R * 0.38;     // empty lungs: only the top of the sun shows above the sea
        return { R, horizon, high, low, cx: box.x + box.w / 2 };
    }

    // The sea's edge: a slow, low swell.
    const horizonAt = (g, x, time) => g.horizon + Math.sin(x / 46 + time * 0.6) * 1.6 + Math.sin(x / 19 - time * 0.9) * 0.7;

    function drawSun(ctx, box, o) {
        const g = sunGeometry(box);
        const level = Number.isFinite(o.level) ? Math.min(1.15, Math.max(-0.05, o.level)) : 0;
        const time = o.time || 0;
        const sy = g.low + (g.high - g.low) * level;
        const dark = darkTheme();
        const left = box.x, right = box.x + box.w;

        // the sky: a warm glow around the sun, and a band of evening light along the horizon
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, box.y - 40, box.w, g.horizon - box.y + 40);
        ctx.clip();
        const halo = ctx.createRadialGradient(g.cx, sy, g.R * 0.5, g.cx, sy, g.R * 3.8);
        const haloA = (dark ? 0.6 : 1) * (0.16 + 0.12 * level);
        softStops(halo, a => withAlpha(colors.ball, haloA * (1 - a)));
        ctx.fillStyle = halo;
        ctx.fillRect(left, box.y - 40, box.w, g.horizon - box.y + 40);
        const band = ctx.createLinearGradient(0, g.horizon - g.R * 3, 0, g.horizon);
        const bandA = (dark ? 0.7 : 1) * (0.06 + 0.14 * (1 - Math.max(0, level)));
        softStops(band, a => withAlpha(colors.ball, bandA * a));
        ctx.fillStyle = band;
        ctx.fillRect(left, g.horizon - g.R * 3, box.w, g.R * 3);

        // stars and a small moon come out as the sun sets (dark themes only)
        if (dark) {
            const dusk = Math.max(0, 1 - level * 1.4);
            STARS.forEach(([sx, syy, size, phase]) => {
                const tw = 0.6 + 0.4 * Math.sin(time * 0.8 + phase);
                ctx.beginPath();
                ctx.arc(left + sx * box.w, box.y + syy * (g.horizon - box.y - g.R * 2), size, 0, Math.PI * 2);
                ctx.fillStyle = withAlpha(colors.text, 0.55 * dusk * tw);
                ctx.fill();
            });
            const mx = g.cx + Math.min(box.w * 0.3, 140), my = box.y + (g.horizon - box.y) * 0.2, mr = Math.round(g.R * 0.34);
            ctx.globalAlpha = 0.3 + 0.6 * dusk;
            ctx.drawImage(moonImage(mr), mx - mr - 2, my - mr - 2, mr * 2 + 4, mr * 2 + 4);
            ctx.globalAlpha = 1;
        }

        // the sun itself, hidden where it has sunk below the sea
        const disc = ctx.createRadialGradient(g.cx - g.R * 0.3, sy - g.R * 0.35, g.R * 0.1, g.cx, sy, g.R);
        disc.addColorStop(0, lighten(colors.ball, 0.62));
        disc.addColorStop(1, colors.ball);
        ctx.shadowColor = withAlpha(colors.ball, 0.7);
        ctx.shadowBlur = g.R * 0.9;
        ctx.beginPath();
        ctx.arc(g.cx, sy, g.R, 0, Math.PI * 2);
        ctx.fillStyle = disc;
        ctx.fill();
        ctx.shadowBlur = 0;

        // its ring: calm while you breathe; while you hold it takes the hold colour and fills up
        const ringR = g.R * 1.42;
        const holding = o.kind === 'holdIn' || o.kind === 'holdOut';
        ctx.lineCap = 'round';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(g.cx, sy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(holding ? colors.hold : colors.accent, holding ? 0.3 : 0.32);
        ctx.stroke();
        if (holding && o.holdProg != null) {
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(g.cx, sy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.max(0.001, o.holdProg) * Math.PI * 2);
            ctx.strokeStyle = withAlpha(colors.hold, 0.95);
            ctx.stroke();
        }
        if (o.pulse != null) {
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(g.cx, sy, ringR + o.pulse * g.R * 1.6, 0, Math.PI * 2);
            ctx.strokeStyle = withAlpha(colors.hold, 0.5 * (1 - o.pulse));
            ctx.stroke();
        }
        ctx.restore();

        // the sea: a soft tint that fades away downwards
        const seaBottom = box.y + box.h;
        const sea = ctx.createLinearGradient(0, g.horizon, 0, seaBottom);
        sea.addColorStop(0, withAlpha(colors.accent, dark ? 0.22 : 0.16));
        sea.addColorStop(1, withAlpha(colors.accent, 0));
        ctx.beginPath();
        ctx.moveTo(left, horizonAt(g, left, time));
        for (let x = left; x <= right + 4; x += 4) ctx.lineTo(x, horizonAt(g, x, time));
        ctx.lineTo(right, seaBottom);
        ctx.lineTo(left, seaBottom);
        ctx.closePath();
        ctx.fillStyle = sea;
        ctx.fill();

        // the sun's reflection: short, shimmering strokes, brightest when the sun is low
        const glow = 0.25 + 0.5 * (1 - Math.min(1, Math.max(0, level)));
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
            const y = g.horizon + 10 + i * 9;
            if (y > seaBottom - 4) break;
            const half = g.R * (1.15 - i * 0.15) * (0.85 + 0.15 * Math.sin(time * 1.3 + i * 1.9));
            const shift = Math.sin(time * 0.9 + i * 2.3) * 4;
            ctx.lineWidth = 3 - i * 0.3;
            ctx.beginPath();
            ctx.moveTo(g.cx - half + shift, y);
            ctx.lineTo(g.cx + half + shift, y);
            ctx.strokeStyle = withAlpha(colors.ball, glow * (1 - i * 0.14));
            ctx.stroke();
        }

        // the horizon line itself
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let x = left; x <= right + 4; x += 4) {
            const y = horizonAt(g, x, time);
            if (x === left) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        const edge = ctx.createLinearGradient(left, 0, right, 0);
        edge.addColorStop(0, withAlpha(colors.accent, 0));
        edge.addColorStop(0.2, withAlpha(colors.accent, 0.6));
        edge.addColorStop(0.8, withAlpha(colors.accent, 0.6));
        edge.addColorStop(1, withAlpha(colors.accent, 0));
        ctx.strokeStyle = edge;
        ctx.stroke();

        // soften every edge of the picture, so sky and sea melt into the page instead of ending in a box
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        const fadeX = ctx.createLinearGradient(left, 0, right, 0);
        softStops(fadeX, a => `rgba(0,0,0,${a})`, 0, 0.18);
        softStops(fadeX, a => `rgba(0,0,0,${1 - a})`, 0.82, 1);
        ctx.fillStyle = fadeX;
        ctx.fillRect(left, box.y - 60, box.w, box.h + 120);
        const top = box.y - 40;
        const fadeY = ctx.createLinearGradient(0, top, 0, seaBottom);
        softStops(fadeY, a => `rgba(0,0,0,${a})`, 0, Math.min(0.4, Math.max(0.05, (sy - g.R * 2.2 - top) / (seaBottom - top))));
        softStops(fadeY, a => `rgba(0,0,0,${1 - a})`, 0.8, 1);
        ctx.fillStyle = fadeY;
        ctx.fillRect(left, top - 20, box.w, seaBottom - top + 40);
        ctx.restore();
    }

    // ---------- bloom view ----------
    // Six see-through petals gather into one small circle when the lungs are empty, and open
    // into a flower as you breathe in, turning a little as they go. While you hold they take
    // the hold colour, and a thin ring around the flower fills up.
    // o: { level 0..1, holdMix 0..1 (how much of the hold colour), holdProg 0..1 or null, pulse 0..1 or null }

    function mix(a, b, k) {
        const x = toRgb(a), y = toRgb(b);
        return x.map((c, i) => Math.round(c + (y[i] - c) * k));
    }

    const PETALS = 6;
    function drawBloom(ctx, box, o) {
        const level = Number.isFinite(o.level) ? Math.min(1.1, Math.max(0, o.level)) : 0;
        const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
        const size = Math.min(box.w * 0.42, box.h * 0.4, 165);
        const r = size * (0.24 + 0.3 * level);          // petal radius
        const d = size * 0.5 * (0.07 + 0.93 * level);   // how far each petal moves out from the middle
        const turn = level * Math.PI / 4;
        const [cr, cg, cb] = mix(colors.accent, colors.hold, o.holdMix || 0);
        const petal = a => `rgba(${cr}, ${cg}, ${cb}, ${a})`;

        // a soft glow behind the flower, a little stronger when it's open
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, d + r * 1.9);
        softStops(glow, a => petal((0.1 + 0.08 * level) * (1 - a)));
        ctx.fillStyle = glow;
        ctx.fillRect(cx - d - r * 2, cy - d - r * 2, (d + r * 2) * 2, (d + r * 2) * 2);

        for (let i = 0; i < PETALS; i++) {
            const ang = -Math.PI / 2 + turn + i * 2 * Math.PI / PETALS;
            const px = cx + Math.cos(ang) * d, py = cy + Math.sin(ang) * d;
            const fill = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.1, px, py, r);
            fill.addColorStop(0, petal(0.1));
            fill.addColorStop(1, petal(0.24));
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = petal(0.45);
            ctx.stroke();
        }

        const ringR = d + r + 14;
        ctx.lineCap = 'round';
        if (o.holdProg != null) {
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.strokeStyle = withAlpha(colors.hold, 0.22);
            ctx.stroke();
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.max(0.001, o.holdProg) * Math.PI * 2);
            ctx.strokeStyle = withAlpha(colors.hold, 0.9);
            ctx.stroke();
        }
        if (o.pulse != null) {
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR + o.pulse * size * 0.5, 0, Math.PI * 2);
            ctx.strokeStyle = withAlpha(colors.hold, 0.5 * (1 - o.pulse));
            ctx.stroke();
        }
        drawDot(ctx, cx, cy, 7);
    }

    // ---------- a soft light that breathes ----------
    // Behind the shape and wave views: it grows and brightens as you breathe in, and dims as you breathe out.
    // strength 0..1 lets it fade in at the start of a session.
    function drawGlow(ctx, box, level, strength) {
        if (!(strength > 0)) return;
        const l = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
        const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
        const r = Math.min(box.w, box.h) * (0.34 + 0.22 * l);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const a = (0.04 + 0.12 * l) * strength;
        softStops(g, k => withAlpha(colors.accent, a * (1 - k)));
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // ---------- a technique's rhythm, small ----------
    // For the technique list: the lung level over a cycle or two, as a little line with a soft fill.
    function drawRhythm(ctx, box, levelAt, secs) {
        const pts = [];
        for (let x = 0; x <= box.w; x += 1) {
            pts.push([box.x + x, box.y + box.h - levelAt(secs * x / box.w) * box.h]);
        }
        const grad = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
        grad.addColorStop(0, withAlpha(colors.accent, 0.22));
        grad.addColorStop(1, withAlpha(colors.accent, 0));
        ctx.beginPath();
        ctx.moveTo(box.x, box.y + box.h);
        pts.forEach(p => ctx.lineTo(p[0], p[1]));
        ctx.lineTo(box.x + box.w, box.y + box.h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = withAlpha(colors.accent, 0.9);
        ctx.stroke();
    }

    return { readColors, fit, drawShape, drawWave, drawSun, drawBloom, drawGlow, drawRhythm, shapePoint };
})();
