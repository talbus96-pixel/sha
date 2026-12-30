// The app, part 3 of 6: opening and closing panels (sheets), the menu's folding sections, background
// sounds outside a session, mute, and keyboard shortcuts.

// ---------- sheets ----------

let currentSheet = null;
// a card in the middle of the screen: "Well done", the welcome, the safety question or the invitation to the questionnaire
const cardOpen = () => !!document.querySelector('.complete:not([hidden])');

// fold: for the menu, which section to open (none = all closed)
function openSheet(id, fold) {
    closeSheet();
    currentSheet = $(id);
    if (id === 'sheet-sounds' || id === 'sheet-settings') placeSounds(id);
    backdrop.classList.toggle('light', id in PANEL_BUTTONS);
    backdrop.hidden = false;
    currentSheet.hidden = false;
    currentSheet.querySelector('.sheet-body').scrollTop = 0;
    showUI();
    if (id === 'sheet-settings') {
        accessNote = '';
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
    if (id === 'sheet-settings' || id === 'sheet-sounds') syncAmbientGate(); // stop previewing once the sounds aren't showing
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

// The Learn page (js/research.js). learnTrail: the pages opened so far (null = the list), so Back retraces them;
// learnFrom: the technique whose page led here, if any, to return to at the end.
// learnReturn: the technique opened with "Try this breath", whose Back returns to the article.
let learnTrail = [], learnFrom = null, learnReturn = null;
function openLearn(id = null, fromTech = null) {
    learnTrail = [id];
    learnFrom = fromTech;
    openSheet('sheet-research');
    renderLearn();
}
function renderLearn() {
    Research.render($('research-body'), learnTrail[learnTrail.length - 1], {
        allowed: techAllowed,   // the Wim Hof article shows only to those who see the technique
        go: id => {
            learnTrail = id ? [...learnTrail, id] : [null];
            renderLearn();
            focusLearn();
        },
        drawGlyph: drawRhythmGlyph,
        tryIt: id => {
            breathingTab = 'techniques';
            openBreathing();
            if (id === 'wimhof') { if (!settings.wimhofCheck.blocked) openWimhof(); }
            else showTechnique(id);
            learnReturn = id;
        }
    });
    $('research-body').scrollTop = 0;
}
function returnToLearn() {
    learnReturn = null;
    openSheet('sheet-research');
    renderLearn();
}
// When a page changes inside an open sheet, keyboard and screen-reader users start from its title
function focusTitle(title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
}
const focusLearn = () => focusTitle($('research-body').querySelector('.learn-title') || $('research-title'));
$('btn-open-research').addEventListener('click', () => openLearn());
// temporary, see notes.html: the menu card and the top-bar button both open the notebook
['btn-open-notes', 'btn-notes'].forEach(id => $(id).addEventListener('click', () => { location.href = 'notes.html'; }));
$('btn-research-back').addEventListener('click', () => {
    learnTrail.pop();
    if (learnTrail.length) { renderLearn(); focusLearn(); }
    else if (learnFrom) openBreathing(learnFrom);
    else openSheet('sheet-settings');
});
$('btn-length').addEventListener('click', () => {
    if (hasFixedEnd()) openBreathing(settings.technique);   // its page is where the rounds are chosen
    else openSheet('sheet-settings', 'length');
});

// ---------- menu: folding sections ----------

const sessionActive = () => session.state === 'running' || session.state === 'prepare';

function renderMenu() {
    $('share-status').textContent = '';
    renderSettingsSheet();
    renderSoundsSheet();
    renderReminders();
    renderAccess();
}

function previewAmbience() {
    Sound.ensure();
    openAmbience(true);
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
        previewAmbience();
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
// "Notice your surroundings" has its own choice of sounds: noticeMix holds their ids while it plays, null the rest of the time.
let noticeMix = null;
function syncAmbientGate(fadeSeconds) {
    openAmbience(sessionActive() || settings.ambientPlaying || !!noticeMix, fadeSeconds);
}
// On closing, the sounds playing fade out first, and only then the breathing's own take their place, unheard.
let mixTimer = null;
function openAmbience(open, fadeSeconds) {
    clearTimeout(mixTimer);
    if (open) placeMix(); else mixTimer = setTimeout(placeMix, 3000);
    Sound.setAmbientGate(open, fadeSeconds);
}
function placeMix() {
    AMBIENTS.forEach(a => {
        const s = settings.ambient[a.id];
        Sound.setAmbient(a.id, noticeMix ? noticeMix.includes(a.id) : s.on, s.level);
    });
}

// ---------- mute ----------

function applyMute() {
    Sound.setMuted(settings.muted);
    // the icon shows the real mute state; the button itself now opens the sounds menu
    ['mute-icon', 'mute-icon-tab'].forEach(id => $(id).setAttribute('href', settings.muted ? '#i-sound-off' : '#i-sound'));
}

// The speaker button opens only the sounds, in a small panel that grows out of the button itself.
// Mute lives inside it (see below). The same controls are in the menu, so there is one set and it moves.
function placeSounds(sheetId) {
    const home = sheetId === 'sheet-sounds' ? $('sounds-pop-body') : document.querySelector('[data-fold="sounds"] .fold-body');
    home.appendChild($('sounds-controls'));
}
// Panels that grow out of a button in the top bar. This puts the panel's tab exactly over its button, wherever that is now.
const PANEL_BUTTONS = { 'sheet-sounds': 'btn-mute', 'sheet-lang': 'btn-lang-top' };
function anchorPanel(id) {
    const r = $(PANEL_BUTTONS[id]).getBoundingClientRect();
    const right = document.documentElement.clientWidth - r.right;
    const rtl = document.documentElement.dir === 'rtl';
    const pop = $(id).style;
    pop.setProperty('--tab', `${r.width}px`);
    pop.setProperty('--pop-top', `${r.top}px`);
    pop.setProperty('--pop-start', `${rtl ? right : r.left}px`);
    pop.setProperty('--pop-end', `${rtl ? r.left : right}px`);
}
$('btn-mute').addEventListener('click', () => {
    anchorPanel('sheet-sounds');
    openSheet('sheet-sounds');
    renderSoundsSheet();
    previewAmbience();
});
$('btn-lang-top').addEventListener('click', () => {
    renderLanguagePicker();
    anchorPanel('sheet-lang');
    openSheet('sheet-lang');
});
window.addEventListener('resize', () => { if (currentSheet && currentSheet.id in PANEL_BUTTONS) anchorPanel(currentSheet.id); });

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
        else if (!$('survey-ask').hidden) $('survey-ask').hidden = true;
        else closeSheet();
    }
    if (e.code === 'Space' && !currentSheet && !cardOpen() && !Notice.isOpen()) {
        e.preventDefault();
        if (session.step && session.step.open) endOpenHold();
        else playBtn.click();
    }
});
