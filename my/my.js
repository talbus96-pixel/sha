// The personal version (my.html), loaded last: the Wim Hof safety question, the button for its low sound,
// and personal invitations. It shares its names with the app-*.js files, like they do with each other.

// ---------- the safety question ----------
// Asked the first few times someone opens Wim Hof (SAFETY_ASKS in technique.js). "One applies" greys it out until they ask again.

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
// Escape closes the question first, and not the panel under it
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('safety').hidden) return;
    e.stopPropagation();
    closeSafety();
}, true);

// ---------- the low sound on each quick breath out ----------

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
Sound.setLowExhale(settings.wimhofExhale);

// the button is there only while Wim Hof is the chosen exercise
function showExhaleTone() {
    const on = settings.technique === 'wimhof';
    $('btn-exhale-tone').hidden = !on;
    $('stage').classList.toggle('has-tone', on);
}
document.addEventListener('sha:chip', showExhaleTone);
showExhaleTone();

// ---------- personal invitations (access.js) ----------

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

// the section starts clean each time the menu is filled
document.addEventListener('sha:menu', () => accessChanged(''));
if (Access.parse(location.hash)) clearTimeout(welcomeTimer);   // someone arriving with an invitation goes straight to it
Access.init().then(() => {
    if (!openAccessLink()) renderAccess();
});
window.addEventListener('hashchange', openAccessLink);

// ---------- topics in the notebook ----------

// the owner also collects ideas for the app and scientific material there, each with a topic and a link
Notes.useTopics(['app', 'science', 'other']);

// ---------- without internet ----------

// The public version doesn't make phones download this one, so ask for it to be kept once it has been opened.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.ready.then(reg => reg.active.postMessage('keep-my')).catch(() => {});
}
