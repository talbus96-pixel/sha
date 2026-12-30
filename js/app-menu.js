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

// The moon/sun button says what it will switch to (also called after a language change).
function labelThemeButton() {
    $('btn-theme').setAttribute('aria-label', t(isDark(settings.theme) ? 'aria.themeLight' : 'aria.themeDark'));
}

function applyTheme() {
    if (isDark(settings.theme)) settings.lastDark = settings.theme; else settings.lastLight = settings.theme;
    document.body.dataset.theme = settings.theme;
    if (settings.ballColor) document.body.style.setProperty('--ball', settings.ballColor);
    else document.body.style.removeProperty('--ball');
    $('theme-icon').setAttribute('href', isDark(settings.theme) ? '#i-sun' : '#i-moon');
    labelThemeButton();
    document.documentElement.style.colorScheme = isDark(settings.theme) ? 'dark' : 'light';   // scrollbars and the like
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
// The phone may have turned dark while the app was asleep in the background, so look again on return.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') followPhone(); });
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
    // minutes don't change a technique that goes by rounds: say so, instead of looking broken
    $('length-rounds').hidden = !hasFixedEnd();
    if (hasFixedEnd()) $('length-rounds').textContent = t('length.byRounds', { name: Programs.text(settings.technique, 'name') });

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

// The same list in two places: the menu's corner, and the panel of the globe button in the top bar.
function renderLanguagePicker() {
    const current = I18n.LANGUAGES.find(([c]) => c === settings.lang) || I18n.LANGUAGES[0];
    $('lang-current').textContent = current[1];
    fillLanguages($('lang-pop'), closeLanguagePicker);
    fillLanguages($('lang-panel-body'), closeSheet);
}
function fillLanguages(box, close) {
    box.replaceChildren(...I18n.LANGUAGES.map(([code, name]) => {
        const b = document.createElement('button');
        const on = settings.lang === code;
        b.className = 'lang-option' + (on ? ' selected' : '');
        b.setAttribute('aria-pressed', on);
        b.lang = code;
        b.innerHTML = '<span></span><span class="check" aria-hidden="true">✓</span>';
        b.firstChild.textContent = name;
        b.addEventListener('click', () => {
            close();
            setLanguage(code);
        });
        return b;
    }));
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
    if (airway.dataset.air) $('airway-text').textContent = t(airway.dataset.words);
    setPlayIcon(sessionActive());
    applyMute();
    labelThemeButton();
    renderMenu();
}

// ---------- reminders sheet ----------

const MAX_REMINDERS = 4;
const reminderMinutes = () => {
    if (program.list) return 10;   // Wim Hof
    if (program.rounds) return Math.ceil(program.rounds * Programs.cycleSeconds(program) / 60);
    return settings.minutes || 5;
};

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

// ---------- telling friends, and telling us ----------

// Hands a text (and a link) to the phone's own share window, where the person picks an app and a friend. Where
// there is no such window (most computers) the text is copied instead. Nothing is sent by the app itself.
// Returns 'shared', 'copied', 'cancelled' (they closed the window), 'busy' (a second tap while it is open) or 'failed'.
let sharing = false;
async function shareText(text, url) {
    if (sharing) return 'busy';
    if (navigator.share) {
        sharing = true;
        try {
            await navigator.share(url ? { text, url } : { text });
            return 'shared';
        } catch (e) {
            if (e.name === 'AbortError') return 'cancelled';
            if (e.name === 'InvalidStateError') return 'busy';
        } finally {
            sharing = false;
        }
    }
    return await copyText(url ? `${text}\n${url}` : text) ? 'copied' : 'failed';
}
async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    // older browsers: copy from a text field that is there only for a moment
    const back = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.className = 'copy-field';
    document.body.appendChild(field);
    field.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch (e) {}
    field.remove();
    if (back) back.focus({ preventScroll: true });
    return done;
}

// Always the public address, never the one in the address bar: that one could hold someone's personal invitation.
$('btn-share').addEventListener('click', async () => {
    const result = await shareText(t('share.text'), Reminders.PUBLIC_URL);
    showStatus($('share-status'), result === 'copied' ? t('share.copied')
        : result === 'failed' ? `${t('share.failed')} ${Reminders.PUBLIC_URL}` : '');
});
// A line that appears under a button, scrolled to where it can be read.
function showStatus(el, text) {
    el.textContent = text;
    if (text) el.scrollIntoView({ block: 'center' });
}

function openSurvey() {
    Survey.markAsked();   // someone who found it alone won't be offered it again
    openSheet('sheet-survey');
    Survey.render($('survey-body'), { share: shareText });
}
$('btn-open-survey').addEventListener('click', openSurvey);

// ---------- personal invitations (js/access.js) ----------

let accessNote = '';   // the key of the line at the top of the section, e.g. 'access.wrong'
function renderAccess() {
    const note = accessNote || (Access.isOwner ? 'access.isOwner' : Access.unlocked ? 'access.isOpen' : '');
    $('access-status').textContent = note ? t(note, { email: Access.email }) : '';
    $('access-redeem').hidden = Access.unlocked;
    $('access-owner').hidden = !Access.isOwner;
    $('access-approved').hidden = !Access.invited.length;
    $('access-approved-list').replaceChildren(...Access.invited.map(email => {
        const li = document.createElement('li');
        li.textContent = email;
        return li;
    }));
}

function accessChanged(note) {
    accessNote = note;
    renderAccess();
}

// Handles an owner's or invitation link, from the address bar or pasted by hand.
async function useAccessCode(found, email) {
    if (!found) return accessChanged('access.noLink');
    if (found.kind === 'owner') return accessChanged(await Access.becomeOwner(found.code) ? '' : 'access.wrongOwner');
    if (!Access.validEmail(email)) return accessChanged('access.needEmail');
    accessChanged(await Access.redeem(found.code, email) ? '' : 'access.wrong');
}

$('btn-access-redeem').addEventListener('click', () => useAccessCode(Access.parse($('access-link').value), $('access-email').value));

$('btn-access-invite').addEventListener('click', async () => {
    const email = $('access-invite-email').value.trim();
    $('access-result').hidden = true;
    if (!Access.validEmail(email)) return accessChanged('access.badEmail');
    const link = await Access.invite(email);
    $('access-result-link').value = link;
    $('access-mail').href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(t('access.mailSubject'))}&body=${encodeURIComponent(t('access.mailBody', { link }))}`;
    $('btn-access-copy').textContent = t('access.copy');
    $('access-result').hidden = false;
    accessChanged('');
    $('access-result').scrollIntoView({ block: 'nearest' });
});

$('btn-access-copy').addEventListener('click', async () => {
    const field = $('access-result-link');
    try { await navigator.clipboard.writeText(field.value); } catch (e) { field.select(); document.execCommand('copy'); }
    $('btn-access-copy').textContent = t('access.copied');
});

// The app was opened from an owner's or invitation link. Returns true if it was.
function openAccessLink() {
    const found = Access.parse(location.hash);
    if (!found) return false;
    const link = location.href;
    history.replaceState(null, '', location.pathname + location.search);   // don't leave the code in the address bar
    openSheet('sheet-settings', 'access');
    if (found.kind === 'owner') useAccessCode(found);
    else if (!Access.unlocked) {
        $('access-link').value = link;
        accessChanged('access.welcome');
    }
    return true;
}
