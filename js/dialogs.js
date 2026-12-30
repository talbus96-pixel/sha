// Keyboard and screen-reader focus for every pop-up window (anything with role="dialog").
// When a window opens, focus moves into it (so a screen reader announces it) and the Tab key
// stays inside it. When it closes, focus goes back to the button that opened it.
// It watches the windows' "hidden" attribute, so the code that opens and closes them needs no changes.
const Dialogs = (() => {
    const FOCUSABLE = 'button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
    const stack = []; // open windows, newest last: { el, returnTo }

    // The element focused just before the current one: when the app focuses a button inside a
    // window as it opens it, this is still the button that opened the window.
    let current = null, previous = null;
    document.addEventListener('focusin', e => { previous = current; current = e.target; });
    const tourOpen = () => !!document.querySelector('.tour:not([hidden])');

    const isShown = el => !el.hidden && el.getClientRects().length > 0;
    const focusables = el => [...el.querySelectorAll(FOCUSABLE)].filter(f => !f.disabled && isShown(f) && !f.closest('[hidden]'));

    function opened(el) {
        if (stack.some(s => s.el === el)) return;
        // the app may already have put focus on a button inside (e.g. "Start" on the welcome card)
        const before = document.activeElement;
        const returnTo = el.contains(before) ? previous : before;
        stack.push({ el, returnTo });
        if (!el.contains(document.activeElement) && !tourOpen()) {
            if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
            el.focus({ preventScroll: true });
        }
    }

    function closed(el) {
        const i = stack.findIndex(s => s.el === el);
        if (i === -1) return;
        const [{ returnTo }] = stack.splice(i, 1);
        const lost = !document.activeElement || document.activeElement === document.body || el.contains(document.activeElement);
        if (!lost || tourOpen()) return; // something else already took focus (e.g. the next window)
        const target = returnTo && returnTo.isConnected && isShown(returnTo) ? returnTo : (stack.length ? stack[stack.length - 1].el : document.getElementById('btn-play'));
        if (target) target.focus({ preventScroll: true });
    }

    // Tab and Shift+Tab go round the buttons of the top window instead of leaving it.
    document.addEventListener('keydown', e => {
        if (e.key !== 'Tab' || !stack.length) return;
        const top = stack[stack.length - 1].el;
        const items = focusables(top);
        if (!items.length) { e.preventDefault(); top.focus(); return; }
        const first = items[0], last = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !top.contains(active))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (active === last || !top.contains(active))) { e.preventDefault(); first.focus(); }
    });

    function watch(el) {
        new MutationObserver(() => (el.hidden ? closed(el) : opened(el))).observe(el, { attributes: true, attributeFilter: ['hidden'] });
        if (!el.hidden) opened(el);
    }

    // The guided tour (js/tour.js) handles its own focus, and is added to the page later.
    document.querySelectorAll('[role="dialog"]').forEach(watch);

    return { watch };
})();
