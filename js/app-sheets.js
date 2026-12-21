// The app, part 3 of 6: opening and closing panels (sheets), the menu's folding sections, background
// sounds outside a session, mute, and keyboard shortcuts.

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

// The Learn page (js/research.js). learnTrail: the pages opened so far (null = the list), so Back retraces them;
// learnFrom: the technique whose page led here, if any, to return to at the end.
let learnTrail = [], learnFrom = null;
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
        },
        tryIt: id => {
            breathingTab = 'techniques';
            openBreathing();
            if (id === 'wimhof') { if (!settings.wimhofCheck.blocked) openWimhof(); }
            else showTechnique(id);
        }
    });
    $('research-body').scrollTop = 0;
}
$('btn-open-research').addEventListener('click', () => openLearn());
// temporary, see notes.html: the menu card and the top-bar button both open the notebook
['btn-open-notes', 'btn-notes'].forEach(id => $(id).addEventListener('click', () => { location.href = 'notes.html'; }));
$('btn-research-back').addEventListener('click', () => {
    learnTrail.pop();
    if (learnTrail.length) renderLearn();
    else if (learnFrom) openBreathing(learnFrom);
    else openSheet('sheet-settings');
});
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
    renderAccess();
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
