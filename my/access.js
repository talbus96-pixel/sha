// Who can see the Wim Hof technique: the owner, and the people the owner approved by email.
//
// There is no server and no sign-up. An invitation is the approved email address, signed with the
// owner's private key; the app holds only the public key, so it can check an invitation but nobody can
// make one. The link doesn't contain the address: the person types it, and it must match the signature.
//   …/sha/my.html#owner=<private key>   the owner's own link. NEVER put it in this repository or share it.
//   …/sha/my.html#invite=<signature>    an invitation, made in the app by the owner (menu → Personal invitation)
// All of this is only in the personal version (my.html); the public one has no Wim Hof and no invitations.
// What this does and doesn't protect: it decides what the app shows. The app's code is public, so
// a programmer could still read about the technique there. See docs/HOW-IT-WORKS.md.
const Access = (() => {
    const PUBLIC = { kty: 'EC', crv: 'P-256', x: 'CTVkb_NU2_PVl_gEF5aqeTCBB0UgvMzXarLI7ZZnN1M', y: 'vP1fonAOJbKz_5gAGf1KkENIEIeEnbVeSxS5sQMeQRc' };
    // To take an approval back: add revokedId('their@email') here (run it in the browser's console: Access.revokedId).
    const REVOKED = [];
    const STORE = 'sha.access.v1';   // { owner, email, sig, invited: [emails] }, only on this phone
    const ALGO = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' };

    let saved = {}, unlocked = false, ownerKey = null;
    try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) {}
    const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {} };

    const normal = email => String(email || '').trim().toLowerCase();
    const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normal(email));
    const message = email => new TextEncoder().encode('sha:wimhof:v1:' + normal(email));
    const encode = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const decode = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

    async function revokedId(email) {
        const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sha:revoked:' + normal(email)));
        return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
    }

    async function genuine(email, sig) {
        try {
            const key = await crypto.subtle.importKey('jwk', PUBLIC, ALGO, false, ['verify']);
            if (!await crypto.subtle.verify(SIGN, key, decode(sig), message(email))) return false;
            return !REVOKED.length || !REVOKED.includes(await revokedId(email));
        } catch (e) { return false; }
    }

    // The owner's key is right only if what it signs passes the public check.
    async function loadOwner(d) {
        try {
            const key = await crypto.subtle.importKey('jwk', { ...PUBLIC, d }, ALGO, false, ['sign']);
            const pub = await crypto.subtle.importKey('jwk', PUBLIC, ALGO, false, ['verify']);
            const sig = await crypto.subtle.sign(SIGN, key, message('owner'));
            return await crypto.subtle.verify(SIGN, pub, sig, message('owner')) ? key : null;
        } catch (e) { return null; }
    }

    // Finds an invitation or owner code in a link (or in a whole pasted message). null = none
    function parse(text) {
        const m = /#(owner|invite)=([\w-]+)/.exec(text || '');
        return m ? { kind: m[1], code: m[2] } : null;
    }

    // Checks what this phone has kept. Until it finishes, everything stays locked.
    async function init() {
        if (saved.owner) ownerKey = await loadOwner(saved.owner);
        unlocked = !!ownerKey || !!(saved.sig && await genuine(saved.email, saved.sig));
        return unlocked;
    }

    async function becomeOwner(code) {
        const key = await loadOwner(code);
        if (!key) return false;
        ownerKey = key;
        unlocked = true;
        saved.owner = code;
        save();
        return true;
    }

    async function redeem(code, email) {
        if (!await genuine(email, code)) return false;
        unlocked = true;
        saved.email = normal(email);
        saved.sig = code;
        save();
        return true;
    }

    // Owner only: returns the personal link for an email address.
    async function invite(email) {
        const sig = await crypto.subtle.sign(SIGN, ownerKey, message(email));
        saved.invited = [...new Set([...(saved.invited || []), normal(email)])];
        save();
        return location.href.split('#')[0] + '#invite=' + encode(sig);
    }

    return {
        init, parse, becomeOwner, redeem, invite, validEmail, revokedId,
        get unlocked() { return unlocked; },
        get isOwner() { return !!ownerKey; },
        get email() { return saved.email || ''; },
        get invited() { return saved.invited || []; }
    };
})();
