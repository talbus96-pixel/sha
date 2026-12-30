// The personal version (my.html): the pieces of the page that the public version doesn't have.
// Loaded before the app-*.js files, so they find these pieces like any other: the words get their
// language, the menu section folds, and the card is watched by js/dialogs.js.
(() => {
    const before = (selector, html) => document.querySelector(selector).insertAdjacentHTML('beforebegin', html);

    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-exhale" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10.5M7.5 10.5l4.5 4.5 4.5-4.5"/><path d="M5.5 19.5h13"/><path class="slash" d="M4.5 4.5l15 15"/></g></symbol>
</svg>`);

    // the low sound on each quick breath out, on or off (bottom corner of the stage)
    before('#view-toggle', `
<button class="tone-toggle fade-ui" id="btn-exhale-tone" data-i18n-aria="aria.exhaleTone" aria-label="Low sound on each breath out" aria-pressed="true" hidden>
    <svg aria-hidden="true"><use href="#i-exhale"/></svg>
    <span data-i18n="exhaleTone">Out tone</span>
</button>`);

    // the question before the Wim Hof method
    before('#backdrop', `
<div class="complete safety" id="safety" role="dialog" aria-modal="true" aria-labelledby="safety-title" hidden>
    <div class="complete-card safety-card">
        <div class="safety-title" id="safety-title" data-i18n="safety.title">Before you try Wim Hof</div>
        <p data-i18n="safety.question">This technique isn’t safe for everyone. Do any of these apply to you?</p>
        <ul id="safety-list"></ul>
        <p class="safety-rules" data-i18n="safety.rules">Always sit or lie down, and never practise in or near water or while driving.</p>
        <div class="safety-actions">
            <button class="secondary-btn" id="btn-safety-yes" data-i18n="safety.yes">One of these applies to me</button>
            <button class="primary-btn" id="btn-safety-no" data-i18n="safety.no">None of these apply to me</button>
        </div>
    </div>
</div>`);

    // menu: a personal invitation opens Wim Hof for approved emails; the owner also creates invitations here (access.js)
    before('.fold[data-fold="about"]', `
<section class="fold quiet" data-fold="access">
    <button class="fold-head" aria-expanded="false">
        <span class="fold-title" data-i18n="access.title"></span>
    </button>
    <div class="fold-body" hidden>
        <p id="access-status" role="status"></p>
        <div id="access-redeem">
            <p data-i18n="access.intro">Did you get a personal invitation? Paste the link from it here, and type the email address it was sent to.</p>
            <input class="text-input" id="access-link" type="text" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" data-i18n-aria="access.linkLabel" aria-label="Invitation link">
            <input class="text-input" id="access-email" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" data-i18n-aria="access.emailLabel" aria-label="Your email address">
            <button class="secondary-btn" id="btn-access-redeem" data-i18n="access.redeem">Open my invitation</button>
        </div>
        <div id="access-owner" hidden>
            <h3 class="section-title" data-i18n="access.ownerTitle">Approve someone</h3>
            <p data-i18n="access.ownerIntro">Type the email address of the person you approve. You get a personal link that works only together with that address.</p>
            <input class="text-input" id="access-invite-email" type="email" dir="ltr" autocomplete="off" placeholder="name@example.com" data-i18n-aria="access.inviteLabel" aria-label="Email address to approve">
            <button class="secondary-btn" id="btn-access-invite" data-i18n="access.invite">Create an invitation</button>
            <div id="access-result" hidden>
                <input class="text-input" id="access-result-link" type="text" dir="ltr" readonly data-i18n-aria="access.linkLabel" aria-label="Invitation link">
                <a class="primary-btn" id="access-mail" data-i18n="access.mail">Send by email</a>
                <button class="secondary-btn" id="btn-access-copy" data-i18n="access.copy">Copy the link</button>
            </div>
            <div id="access-approved" hidden>
                <h3 class="section-title" data-i18n="access.approved">Approved from this phone</h3>
                <ul id="access-approved-list" dir="ltr"></ul>
            </div>
        </div>
    </div>
</section>`);
})();
