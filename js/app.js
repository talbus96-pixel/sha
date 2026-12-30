// The app, part 6 of 6, loaded last: the first-visit welcome, "Notice your surroundings", the notebook, the guided tour,
// the invitation to the questionnaire, and starting everything up (including offline support). Parts 1-5 are the app-*.js files.

// ---------- first visit, and a way out of breath focus ----------

// A new visitor gets one instruction and a one-minute practice; the tour stays optional.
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
    Tour.start();
});
$('btn-welcome-skip').addEventListener('click', () => { $('welcome').hidden = true; });
$('welcome').addEventListener('click', e => { if (e.target === $('welcome')) $('welcome').hidden = true; });

// "Notice your surroundings" (js/notice.js): a quiet link always under the controls on the main
// screen. While idle it reads "Notice your surroundings"; during a session (prepared, running or
// paused) it reads "Prefer not to focus on your breath?". Opening it pauses a session, so nothing is lost.
function updateNoticeLink() {
    $('btn-notice').classList.toggle('in-session', session.state !== 'idle');
}
// Its background sounds: the ones picked there, or, until someone picks, what the old on/off switch would have played.
function noticeSounds() {
    const n = settings.notice;
    if (Array.isArray(n.mix)) return n.mix.filter(id => AMBIENTS.some(a => a.id === id));
    return n.ambience || settings.ambientPlaying ? AMBIENTS.filter(a => settings.ambient[a.id].on).map(a => a.id) : [];
}
function setNoticeMix(ids) {
    noticeMix = ids;
    syncAmbientGate();
}
function openNotice() {
    if (sessionActive()) pause();
    closeSheet();
    Notice.open({
        prefs: settings.notice,
        savePrefs: saveSettings,
        ambients: AMBIENTS.map(a => ({ id: a.id, icon: a.icon, name: t('amb.' + a.id) })),
        mix: noticeSounds,
        playMix: () => { Sound.ensure(); setNoticeMix(noticeSounds()); },
        stopMix: () => setNoticeMix(null),
        bell: style => Sound.bell(style),
        buzz: () => { if (settings.vibrate && canVibrate) navigator.vibrate(60); },
        begin: () => {
            Sound.ensure();
            setNoticeMix(noticeSounds());
            requestWakeLock();
        },
        end: () => {
            setNoticeMix(null);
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

// The notebook (js/notes.js), from the top bar or the menu. A session waits, as it does for the exercise above.
function openNotes() {
    if (sessionActive()) pause();
    closeSheet();
    clearTimeout(zenTimer);
    showUI();
    Notes.open();
}

$('btn-tour').addEventListener('click', () => {
    closeSheet();
    pause();
    $('complete').hidden = true;
    showUI();
    clearTimeout(zenTimer);
    Tour.start();
});

// ---------- the questionnaire (js/survey.js) ----------

// Offered once, when "Done" is tapped after the 5th practice or later. Not before sleep: a questionnaire is the
// last thing to show someone who has just wound down, so it waits for a practice in the daytime.
let surveyShownAt = 0;
function offerSurvey() {
    const hour = new Date().getHours();
    if (session.bedtime || hour >= 21 || hour < 5) return;
    if (!Survey.due(Stats.count()) || !Survey.markAsked()) return;
    surveyShownAt = Date.now();
    $('survey-ask').hidden = false;
    $('btn-survey-yes').focus();
}
$('btn-survey-yes').addEventListener('click', () => {
    $('survey-ask').hidden = true;
    openSurvey();
});
// the second half of a double tap on "Done" can land here: it isn't an answer
$('btn-survey-no').addEventListener('click', () => { if (Date.now() - surveyShownAt > 500) $('survey-ask').hidden = true; });

// ---------- start up ----------

Sound.setCueStyle(settings.cue);
Sound.setRing(settings.ring);
Sound.setCueLevel(settings.cueVolume);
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

// First time here: a short welcome with one instruction and a one-minute practice. The tour is one tap away.
let welcomeTimer = null;
if (firstVisit) {
    saveSettings();
    welcomeTimer = setTimeout(showWelcome, 700);
}

// Offline / installable app support (only works when served from a web address, not a file)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // When a new version takes over, reload once to show it, but only while nothing is
    // going on: not mid-session, with no panel, tour or "Well done" card open.
    const hadVersion = !!navigator.serviceWorker.controller;
    let updateReady = false, reloaded = false;
    const idle = () => session.state === 'idle' && !currentSheet && !cardOpen() && !Notice.isOpen() && !Notes.isOpen() && !document.querySelector('.tour:not([hidden])');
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
