// The app, part 4 of 6: the Breathing panel: the technique list, a technique's page, Custom patterns,
// the Wim Hof safety question, and My practices.

// ---------- breathing sheet: techniques & custom ----------

let breathingTab = settings.technique === 'custom' ? 'custom' : 'techniques';

const techColor = id => (T[id] ? T[id].color : 'var(--muted)');   // your own rhythm stays neutral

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
    $('btn-pattern').style.setProperty('--tech', techColor(tech));
    const wim = tech === 'wimhof';
    const rounds = tech === 'custom' ? null : Programs.roundsOf(tech, settings[tech]);
    $('btn-exhale-tone').hidden = !wim;
    $('stage').classList.toggle('has-tone', wim);
    $('length-value').textContent = rounds || (settings.minutes > 0 ? settings.minutes : '∞');
    $('length-label').textContent = rounds ? t('rounds', { n: rounds }) : t(settings.minutes > 0 ? 'unit.min' : 'unit.open');
}

function openBreathing(detailId) {
    learnReturn = null;
    openSheet('sheet-pattern');
    if (detailId) showTechnique(detailId);
    else showBreathingHome();
}

function showBreathingHome() {
    learnReturn = null;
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

// Wim Hof is only there for people the owner approved (js/access.js).
const techAllowed = id => id !== 'wimhof' || Access.unlocked;

function renderTechList() {
    const list = $('tech-list');
    list.innerHTML = '';
    Object.keys(T).filter(techAllowed).forEach(id => {
        const row = document.createElement('button');
        row.className = 'preset' + (settings.technique === id ? ' selected' : '');
        row.innerHTML = `<canvas class="tech-rhythm" aria-hidden="true"></canvas><div class="preset-text"><div class="preset-name"></div><div class="preset-desc"></div></div><svg class="chev" width="20" height="20"><use href="#i-chevron"/></svg>`;
        row.style.setProperty('--tech', techColor(id));
        // what it does for you in large type, what you do small underneath; the professional name is on its page
        row.querySelector('.preset-name').textContent = Programs.text(id, 'name');
        if (T[id].recommended) row.querySelector('.preset-name').appendChild(badge());
        row.querySelector('.preset-desc').textContent = Programs.text(id, 'line');
        if (ALSO_BEDTIME.includes(id)) row.querySelector('.preset-text').appendChild(bedtimeMark());
        const locked = id === 'wimhof' && settings.wimhofCheck.blocked;
        if (locked) {
            row.classList.add('locked');
            row.querySelector('.preset-desc').textContent = t('safety.locked');
            row.addEventListener('click', () => attachRecheck(row));
        } else {
            row.addEventListener('click', () => {
                if (id === 'wimhof') openWimhof();
                else { showTechnique(id); focusTitle($('pattern-title')); }
            });
        }
        list.appendChild(row);
        drawRhythmGlyph(row.querySelector('.tech-rhythm'), id);
    });
}

// Slow breaths without a long hold that also suit the time before sleep. "Wind down for sleep" is not the only one:
// they are marked in the list, and offered on its page. (What research there is: the 'sleep' article in js/research.js.)
const ALSO_BEDTIME = ['coherent', 'sigh'];
function bedtimeMark() {
    const mark = document.createElement('div');
    mark.className = 'bedtime-mark';
    mark.innerHTML = '<svg aria-hidden="true"><use href="#i-moon"/></svg><span></span>';
    mark.querySelector('span').textContent = t('bedtime.also');
    return mark;
}

// The little line at the start of each technique: how the breath rises and falls, at the chosen pace.
// All use the same stretch of time, so a slow breath looks wider than a quick one.
function drawRhythmGlyph(cv, id) {
    const { ctx, w, h } = Visual.fit(cv);
    const prog = Figure.demoProgram(settings, id);
    const line = Programs.timeline(prog);
    const secs = Math.max(20, prog.cycle ? Programs.cycleSeconds(prog) : 0);
    Visual.drawRhythm(ctx, { x: 2, y: 4, w: w - 4, h: h - 8 }, line.levelAt, secs, techColor(id));
}

// ---------- Wim Hof safety check ----------
// Asked the first 3 times someone opens Wim Hof. "One applies" greys it out until they ask again.
const SAFETY_ASKS = 3;

function openWimhof() {
    if (!Access.unlocked) return;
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

// Minutes say nothing about a practice that goes by rounds
const practiceMinutes = p => (Programs.roundsOf(p.tech, p.params) ? null : p.minutes);
const samePractice = (a, b) => !!a && !!b &&
    JSON.stringify([a.tech, a.params, practiceMinutes(a), a.cue, a.ambient]) === JSON.stringify([b.tech, b.params, practiceMinutes(b), b.cue, b.ambient]);

// { name: "Box breathing", detail: "4 s · 5 min · Bowl, Rain" }
function describePractice(p) {
    let name, summary;
    if (p.tech === 'custom') {
        const quick = Programs.QUICK_PATTERNS.find(q => q.pattern.every((v, i) => v === p.params[i]));
        name = t(quick ? 'quick.' + quick.id : 'custom');
        summary = Programs.ltr(p.params.filter(n => n > 0).map(fmtNum).join('-'));
    } else {
        name = Programs.text(p.tech, 'name');
        summary = T[p.tech].summary(p.params);
    }
    const bits = [summary];
    if (p.tech === 'windDown') bits.push(t('roundsCount', { n: Programs.roundsOf(p.tech, p.params) }));   // Wim Hof's summary already says it
    else if (p.tech !== 'wimhof') bits.push(p.minutes > 0 ? t('practice.minutes', { n: p.minutes }) : t('length.none'));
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
    if (practiceMinutes(p) !== null) settings.minutes = p.minutes;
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
    if (!techAllowed(p.tech)) return;
    applyPractice(p);
    if (p.tech === 'wimhof' && (wimhofLocked() || settings.wimhofCheck.ok < SAFETY_ASKS)) {
        if (!wimhofLocked()) openWimhof();
        return;
    }
    settings.technique = p.tech;
    breathingTab = 'techniques';
    saveSettings();
    closeSheet();
    if (session.state !== 'idle') stopSession(false);
    $('complete').hidden = true;
    rebuildProgram();
    start();
}

function practiceButton(p, repeat) {
    const d = describePractice(p);
    const row = document.createElement('button');
    row.className = 'preset' + (repeat ? ' repeat' : '');
    row.style.setProperty('--tech', techColor(p.tech));
    row.innerHTML = `<span class="tech-dot" aria-hidden="true"></span><div class="preset-text"><div class="preset-name"></div><div class="preset-desc"></div></div><svg class="play-mark" aria-hidden="true"><use href="#i-play"/></svg>`;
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
    // practices with a technique this person can't see are kept, but not shown
    const last = settings.lastPractice && techAllowed(settings.lastPractice.tech) ? settings.lastPractice : null;
    const saved = settings.practices.filter(p => techAllowed(p.tech));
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
    saved.forEach(p => {
        const wrap = document.createElement('div');
        wrap.className = 'practice-row';
        wrap.appendChild(practiceButton(p, false));
        const remove = document.createElement('button');
        remove.className = 'icon-btn practice-remove';
        remove.setAttribute('aria-label', t('practice.remove'));
        remove.innerHTML = '<svg aria-hidden="true"><use href="#i-close"/></svg>';
        remove.addEventListener('click', () => {
            settings.practices.splice(settings.practices.indexOf(p), 1);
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
// saveKey: the wording of the save button (the "Well done" card uses a shorter, quieter one)
function refreshSaveButton(btn, p, saveKey = 'practice.save') {
    if (!p) { btn.hidden = true; return; }
    btn.hidden = false;
    const have = settings.practices.some(q => samePractice(q, p));
    const full = !have && settings.practices.length >= MAX_PRACTICES;
    btn.disabled = have || full;
    btn.textContent = have ? t('practice.saved') : full ? t('practice.full', { n: MAX_PRACTICES }) : t(saveKey);
}

function refreshSaveButtons() {
    refreshSaveButton($('btn-tech-save'), detailId ? snapshotPractice(detailId, settings.minutes) : null);
    refreshSaveButton($('btn-custom-save'), snapshotPractice('custom', settings.minutes));
    refreshSaveButton($('btn-done-save'), settings.lastPractice, 'practice.saveThis');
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
    $('tech-detail').style.setProperty('--tech', techColor(id));
    $('tech-pro').textContent = Programs.officialName(id);
    $('tech-intro').textContent = tx('intro');
    $('tech-bedtime').hidden = id !== 'windDown';
    if (id === 'windDown') renderBedtimeOthers();
    $('tech-caution').hidden = !tx('caution');
    $('tech-caution').textContent = tx('caution') || '';
    const steps = $('tech-steps');
    steps.innerHTML = '';
    tx('steps').forEach(text => {
        const li = document.createElement('li');
        li.textContent = text;
        steps.appendChild(li);
    });
    $('tech-more').textContent = tx('more') || '';
    $('tech-more').hidden = !tx('more');
    $('tech-note').textContent = tx('note') || '';
    renderTechControls();
    $('tech-figure-box').open = false;   // the moving figure only shows when someone asks for it
    currentSheet.querySelector('.sheet-body').scrollTop = 0;
}

// On the page of "Wind down for sleep": the other breaths for bedtime, one tap away.
function renderBedtimeOthers() {
    $('bedtime-others').replaceChildren(...ALSO_BEDTIME.map(id => {
        const b = document.createElement('button');
        b.className = 'learn-link';
        b.textContent = Programs.text(id, 'name');
        b.addEventListener('click', () => { showTechnique(id); focusTitle($('pattern-title')); });
        return b;
    }));
}

$('btn-tech-learn').addEventListener('click', () => openLearn(detailId, detailId));
$('tech-figure-box').addEventListener('toggle', () => {
    if ($('tech-figure-box').open && detailId) Figure.show($('tech-figure'), $('figure-step'), settings, detailId);
});

function renderTechControls() {
    const tech = T[detailId];
    const params = settings[detailId];
    const box = $('tech-controls');
    box.innerHTML = '';
    tech.controls.forEach(c => {
        const setParam = value => {
            params[c.key] = value;
            saveSettings();
            if (settings.technique === detailId && session.state === 'idle') rebuildProgram();   // the main screen follows
            renderTechControls();
        };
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
                b.addEventListener('click', () => setParam(value));
                seg.appendChild(b);
            });
            row.appendChild(seg);
        } else {
            row.appendChild(stepperInline(
                `${fmtNum(params[c.key])}${c.unit ? '<small> ' + t(c.unit) + '</small>' : ''}`,
                delta => setParam(Math.min(c.max, Math.max(c.min, Math.round((params[c.key] + delta * c.step) * 10) / 10)))
            ));
        }
        box.appendChild(row);
    });
    if ($('tech-figure-box').open) Figure.update(settings, detailId);   // the figure follows a new pace straight away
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

$('btn-tech-back').addEventListener('click', () => {
    if (learnReturn === detailId) returnToLearn();   // came from "Try this breath" in its article
    else { showBreathingHome(); focusTitle($('pattern-title')); }
});

$('btn-tech-start').addEventListener('click', () => {
    settings.technique = detailId;
    breathingTab = 'techniques';
    saveSettings();
    closeSheet();
    if (session.state !== 'idle') stopSession(false);
    $('complete').hidden = true;
    rebuildProgram();
    start();
});

const FAST_CYCLE = 4;   // seconds: shorter than this is more than 15 breaths a minute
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

    // a word of care for long holds and for very fast breathing, only when the pattern has them
    const warn = [p[1] > 0 || p[3] > 0 ? t('caution.holds') : '', cycle < FAST_CYCLE ? t('caution.fast') : ''].filter(Boolean);
    $('custom-caution').hidden = !warn.length;
    $('custom-caution').textContent = warn.join(' ');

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

// The Custom tab's preview: the pattern's shape, with a dot going round it at the chosen pace,
// so you can feel the rhythm before you start. It stops by itself once the tab is hidden.
const preview = { line: null, clock: 0, last: 0, raf: 0, trail: [] };
function drawPreview() {
    preview.line = Programs.timeline(Programs.build({ ...settings, technique: 'custom' }));
    preview.clock = 0;
    preview.trail = [];
    cancelAnimationFrame(preview.raf);
    preview.last = performance.now();
    previewFrame(preview.last);
}
function previewFrame(now) {
    const prev = $('shape-preview');
    if (prev.offsetParent === null) { preview.raf = 0; return; }
    const { ctx, w, h } = Visual.fit(prev);
    const box = { x: 0, y: 6, w, h: h - 12 };
    const still = reduceMotion();
    if (!still) preview.clock += Math.min(0.1, (now - preview.last) / 1000);
    preview.last = now;
    const step = preview.line.stepAt(preview.clock);
    const dot = still ? null : Visual.shapePoint(step, preview.line.progress(step, preview.clock), box);
    if (dot) {
        preview.trail.push(dot);
        if (preview.trail.length > 14) preview.trail.shift();
    }
    Visual.drawShape(ctx, box, step.shape, still ? -1 : step.edge, dot, still ? null : preview.trail, null, 2.5);
    preview.raf = still ? 0 : requestAnimationFrame(previewFrame);
}
