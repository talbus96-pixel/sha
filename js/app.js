// The app, part 6 of 6, loaded last: the first-visit welcome, "Notice your surroundings", the guided tour's
// hooks, and starting everything up (including offline support). Parts 1-5 are the app-*.js files.

// ---------- first visit, and a way out of breath focus ----------

// A new visitor gets one instruction and a one-minute practice; the full tour stays optional.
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
    Tour.start(tourHooks);
});
$('btn-welcome-skip').addEventListener('click', () => { $('welcome').hidden = true; });
$('welcome').addEventListener('click', e => { if (e.target === $('welcome')) $('welcome').hidden = true; });

// "Notice your surroundings" (js/notice.js): a quiet link always under the controls on the main
// screen. While idle it reads "Notice your surroundings"; during a session (prepared, running or
// paused) it reads "Prefer not to focus on your breath?". Opening it pauses a session, so nothing is lost.
function updateNoticeLink() {
    $('btn-notice').classList.toggle('in-session', session.state !== 'idle');
}
function openNotice() {
    if (sessionActive()) pause();
    closeSheet();
    Notice.open({
        prefs: settings.notice,
        savePrefs: saveSettings,
        ambienceMix: () => AMBIENTS.filter(a => settings.ambient[a.id].on).map(a => t('amb.' + a.id)),
        bell: style => Sound.bell(style),
        buzz: () => { if (settings.vibrate && canVibrate) navigator.vibrate(60); },
        begin: withAmbience => {
            Sound.ensure();
            noticeAmbience = withAmbience;
            syncAmbientGate();
            requestWakeLock();
        },
        end: () => {
            noticeAmbience = false;
            syncAmbientGate();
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

// Lets the tour put the app on the panel a step needs: null (main screen), 'breathing'
// (technique list), 'technique' (cyclic sighing's page) or 'menu'. Returns true if it changed.
const tourHooks = {
    show(screen) {
        const open = currentSheet && currentSheet.id;
        if (screen === null) {
            if (!open) return false;
            closeSheet();
            return true;
        }
        if (screen === 'menu') {
            if (open === 'sheet-settings') return false;
            openSheet('sheet-settings');
            return true;
        }
        breathingTab = 'techniques';
        const onList = open === 'sheet-pattern' && $('tech-detail').hidden && !$('tab-techniques').hidden;
        const onSigh = open === 'sheet-pattern' && !$('tech-detail').hidden && detailId === 'sigh';
        if (screen === 'breathing') {
            if (onList) return false;
            if (open === 'sheet-pattern') showBreathingHome(); else openBreathing();
            return true;
        }
        if (screen === 'technique') {
            if (onSigh) return false;
            if (open === 'sheet-pattern') showTechnique('sigh'); else openBreathing('sigh');
            return true;
        }
        return false;
    }
};

$('btn-tour').addEventListener('click', () => {
    closeSheet();
    pause();
    $('complete').hidden = true;
    showUI();
    clearTimeout(zenTimer);
    Tour.start(tourHooks);
});

// ---------- start up ----------

Sound.setCueStyle(settings.cue);
Sound.setRing(settings.ring);
Sound.setCueLevel(settings.cueVolume);
Sound.setLowExhale(settings.wimhofExhale);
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

// First time here: a short welcome with one instruction and a one-minute practice. The full tour is one tap away.
// Someone arriving with a personal invitation goes straight to it instead.
const cameWithLink = !!Access.parse(location.hash);
if (firstVisit) {
    saveSettings();
    if (!cameWithLink) setTimeout(showWelcome, 700);
}
Access.init().then(() => {
    if (!openAccessLink()) renderAccess();
});
window.addEventListener('hashchange', openAccessLink);

// Offline / installable app support (only works when served from a web address, not a file)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // When a new version takes over, reload once to show it, but only while nothing is
    // going on: not mid-session, with no panel, tour or "Well done" card open.
    const hadVersion = !!navigator.serviceWorker.controller;
    let updateReady = false, reloaded = false;
    const idle = () => !sessionActive() && !currentSheet && $('complete').hidden && $('welcome').hidden && !Notice.isOpen() && !document.querySelector('.tour:not([hidden])');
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
