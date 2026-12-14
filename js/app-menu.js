// The app, part 5 of 6: the menu's sections: sounds, look (themes, dark mode, dot color), options,
// the language picker and reminders.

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
    Figure.refreshColors();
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
    $('opt-air-hint').checked = settings.airHint;
    $('opt-glow').checked = settings.glow;
    $('opt-auto-dark').checked = settings.autoDark;
    updateSummaries();
}

// Shape, wave, sunset, bloom: four small buttons on the main screen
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

[['opt-prepare', 'prepare'], ['opt-vibrate', 'vibrate'], ['opt-vibrate-follow', 'vibrateFollow'], ['opt-wake', 'wakeLock'], ['opt-zen-time', 'zenShowTime'], ['opt-air-hint', 'airHint'], ['opt-glow', 'glow']].forEach(([id, key]) => {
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
        if (key === 'airHint') updateAirway(session.state === 'running' ? session.step : null);
        saveSettings();
        if (key === 'airHint' || key === 'glow') render();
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
    if (airway.dataset.air) $('airway-text').textContent = t('air.' + airway.dataset.air);
    setPlayIcon(sessionActive());
    applyMute();
    renderMenu();
}

// ---------- reminders sheet ----------

const MAX_REMINDERS = 4;
const REMINDER_TECHS = ['sigh', 'box', 'coherent', 'windDown'];   // no Wim Hof: long holds, and a reminder can come anywhere
const REMINDER_LENGTHS = [1, 2, 3];                                // short on purpose: the "minimum version" of the habit
const reminderLength = () => (REMINDER_LENGTHS.includes(settings.reminders.length) ? settings.reminders.length : 2);
const reminderMinutes = reminderLength;   // the calendar events last as long as the practice

// The practice a reminder offers: a method (with its current pace and sounds) or one of "My practices".
// If that saved practice was removed since, it quietly goes back to cyclic sighing.
function reminderChoice() {
    const r = settings.reminders;
    if (r.practice && typeof r.practice === 'object') {
        const kept = settings.practices.find(q => samePractice(q, r.practice) && q.tech !== 'wimhof');
        if (kept) return kept;
        r.practice = 'sigh';
        saveSettings();
    }
    if (!REMINDER_TECHS.includes(r.practice)) r.practice = 'sigh';
    return snapshotPractice(r.practice, settings.minutes);
}

// What the notification and the calendar say, in the current language.
function reminderInfo() {
    const r = settings.reminders;
    return {
        title: `${describePractice(reminderChoice()).name} · ${t('practice.minutes', { n: reminderLength() })}`,
        lines: [1, 2, 3, 4, 5].map(n => t('rs.line.' + n)),
        anchors: r.times.map((_, i) => (r.anchors[i] || '').trim()),
        action: t('rs.start')
    };
}

function renderReminders() {
    const r = settings.reminders;
    if (!Array.isArray(r.anchors)) r.anchors = [];
    while (r.anchors.length < r.times.length) r.anchors.push('');
    r.anchors.length = r.times.length;
    const list = $('reminder-times');
    list.innerHTML = '';
    r.times.forEach((time, i) => {
        const item = document.createElement('div');
        item.className = 'time-item';
        item.innerHTML = `<div class="time-row"><input type="time" aria-label="${t('aria.reminderTime')}"><button class="icon-btn" aria-label="${t('aria.removeTime')}"><svg><use href="#i-close"/></svg></button></div><input type="text" class="anchor-input" maxlength="24" enterkeyhint="done">`;
        const input = item.querySelector('input[type="time"]');
        input.value = time;
        input.addEventListener('change', () => {
            if (!input.value) return;
            r.times[i] = input.value;
            saveSettings();
            renderReminders();
        });
        const anchor = item.querySelector('.anchor-input');
        anchor.value = r.anchors[i];
        anchor.placeholder = t('reminders.anchorHint');
        anchor.setAttribute('aria-label', t('reminders.anchorLabel', { time: Reminders.label(time) }));
        anchor.addEventListener('input', () => {
            r.anchors[i] = anchor.value;
            saveSettings();
            renderPush();
        });
        const remove = item.querySelector('button');
        remove.hidden = r.times.length === 1;
        remove.addEventListener('click', () => {
            r.times.splice(i, 1);
            r.anchors.splice(i, 1);
            saveSettings();
            renderReminders();
        });
        list.appendChild(item);
    });
    $('btn-add-time').hidden = r.times.length >= MAX_REMINDERS;

    document.querySelectorAll('#reminder-days button').forEach(b => {
        b.classList.toggle('selected', b.dataset.value === r.days);
    });
    renderReminderPractice();
    document.querySelectorAll('#reminder-length button').forEach(b => {
        b.textContent = t('practice.minutes', { n: b.dataset.value });
        b.classList.toggle('selected', Number(b.dataset.value) === reminderLength());
    });

    Reminders.configure(reminderInfo());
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
    renderPush();
    updateSummaries();
}

// "What to practise": the four methods, then the saved practices (not Wim Hof).
function renderReminderPractice() {
    const box = $('reminder-practice');
    const current = reminderChoice();
    const r = settings.reminders;
    box.innerHTML = '';
    const row = (items, title) => {
        if (!items.length) return;
        if (title) {
            const h = document.createElement('div');
            h.className = 'chip-label';
            h.textContent = title;
            box.appendChild(h);
        }
        const wrap = document.createElement('div');
        wrap.className = 'chip-row';
        items.forEach(({ label, value, selected }) => {
            const b = document.createElement('button');
            b.className = 'chip' + (selected ? ' selected' : '');
            b.textContent = label;
            b.setAttribute('aria-pressed', selected ? 'true' : 'false');
            b.addEventListener('click', () => {
                r.practice = typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value;
                saveSettings();
                renderReminders();
            });
            wrap.appendChild(b);
        });
        box.appendChild(wrap);
    };
    row(REMINDER_TECHS.map(id => ({ label: Programs.text(id, 'name'), value: id, selected: r.practice === id })));
    row(settings.practices.filter(p => p.tech !== 'wimhof').map(p => ({
        label: describePractice(p).name, value: p, selected: typeof r.practice === 'object' && samePractice(p, current)
    })), t('practice.title'));
}

document.querySelectorAll('#reminder-length button').forEach(b => {
    b.addEventListener('click', () => {
        settings.reminders.length = Number(b.dataset.value);
        saveSettings();
        renderReminders();
    });
});

$('btn-add-time').addEventListener('click', () => {
    const r = settings.reminders;
    // suggest a time a few hours after the last one
    const [h, m] = r.times[r.times.length - 1].split(':').map(Number);
    r.times.push(`${String((h + 4) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    r.anchors.push('');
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

// Notifications from Sha: the switch, a line saying how it went, and the test button.
let pushNote = null;   // a message key shown under the switch, e.g. 'reminders.pushDenied'
function renderPush() {
    const r = settings.reminders;
    const support = Reminders.pushSupport();
    if (r.push && support !== 'ok') r.push = false;   // e.g. notifications were blocked in the phone's settings since
    $('opt-push').checked = !!r.push;
    let note = pushNote;
    if (!note && support === 'ios') note = 'reminders.pushIos';
    if (!note && support === 'denied') note = 'reminders.pushDenied';
    if (!note && support === 'no') note = 'reminders.pushNo';
    if (!note && r.push) note = 'reminders.pushOn';
    $('push-status').hidden = !note;
    if (note) $('push-status').textContent = t(note);
    $('btn-push-test').hidden = !r.push;
    Reminders.configure(reminderInfo());
    if (r.push) Reminders.syncPush(r.times, r.days);
}

$('opt-push').addEventListener('change', async () => {
    const r = settings.reminders;
    const box = $('opt-push');
    box.disabled = true;
    pushNote = null;
    if (box.checked) {
        const result = await Reminders.enablePush(r.times, r.days);
        r.push = result === 'on';
        if (!r.push) pushNote = { ios: 'reminders.pushIos', denied: 'reminders.pushDenied', error: 'reminders.pushError' }[result] || 'reminders.pushNo';
    } else {
        r.push = false;
        await Reminders.disablePush();
    }
    box.disabled = false;
    saveSettings();
    renderReminders();
});

$('btn-push-test').addEventListener('click', async () => {
    const r = settings.reminders;
    $('btn-push-test').disabled = true;
    const sent = await Reminders.testPush(r.times, r.days);
    $('btn-push-test').disabled = false;
    pushNote = sent ? 'reminders.pushTestSent' : 'reminders.pushError';
    renderPush();
});

