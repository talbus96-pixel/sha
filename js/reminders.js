// Breathing reminders, delivered as repeating calendar events.
// A website can't wake itself up while closed, but the phone's calendar can, so the
// reminders are handed to Google Calendar (a link) or any other calendar (an .ics file).
const Reminders = (() => {
    const PUBLIC_URL = 'https://talbus96-pixel.github.io/sha/';
    // days setting → calendar weekdays (null = every day)
    const DAYS = { daily: null, sunthu: 'SU,MO,TU,WE,TH', weekdays: 'MO,TU,WE,TH,FR' };
    const SKIP = { daily: [], sunthu: [5, 6], weekdays: [0, 6] }; // JavaScript day numbers: 0 = Sunday
    // What the reminders say, set by the app (reminderInfo() in app-menu.js): the practice and
    // its length as the title, the rotating lines, each time's optional anchor, the "Start" label.
    let info = null;
    function configure(next) { info = next; }
    const title = () => (info && info.title) || I18n.t('event.title');

    // Where tapping the reminder should lead: this site when hosted, otherwise the public copy.
    function appUrl() {
        return /^https?:$/.test(location.protocol) && !/claude\.ai|claudeusercontent/.test(location.hostname)
            ? location.origin + location.pathname
            : PUBLIC_URL;
    }

    const pad = n => String(n).padStart(2, '0');

    // Local date-time in calendar format, e.g. 20261030T090000 (no time zone: "at 9:00 wherever I am")
    function stamp(d) {
        return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    }

    // The next time "HH:MM" comes round that fits the repeat rule.
    function firstOccurrence(time, days) {
        const [h, m] = time.split(':').map(Number);
        const d = new Date();
        d.setSeconds(0, 0);
        d.setHours(h, m);
        if (d <= new Date()) d.setDate(d.getDate() + 1);
        while ((SKIP[days] || []).includes(d.getDay())) d.setDate(d.getDate() + 1);
        return d;
    }

    function rule(days) {
        return DAYS[days] ? `FREQ=WEEKLY;BYDAY=${DAYS[days]}` : 'FREQ=DAILY';
    }

    // Opening the app from a reminder shows the start card ("?r=1").
    const startUrl = () => appUrl() + '?r=1';

    function details(minutes) {
        return I18n.t('event.details', { min: minutes || 5, url: startUrl() });
    }

    function googleLink(time, days, minutes) {
        const start = firstOccurrence(time, days);
        const end = new Date(start.getTime() + Math.max(1, minutes || 5) * 60000);
        const params = new URLSearchParams({
            action: 'TEMPLATE',
            text: title(),
            dates: `${stamp(start)}/${stamp(end)}`,
            details: details(minutes),
            recur: `RRULE:${rule(days)}`
        });
        try { params.set('ctz', Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) {}
        return 'https://calendar.google.com/calendar/render?' + params.toString();
    }

    // One calendar file holding every reminder time, each with an alert when it starts.
    function icsFile(times, days, minutes) {
        const now = new Date();
        const utc = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
        const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Breathe//Reminders//EN', 'CALSCALE:GREGORIAN'];
        times.forEach(time => {
            lines.push(
                'BEGIN:VEVENT',
                `UID:breathe-${time.replace(':', '')}-${days}-${now.getTime()}@breathe`,
                `DTSTAMP:${utc}`,
                `DTSTART:${stamp(firstOccurrence(time, days))}`,
                `DURATION:PT${Math.max(1, minutes || 5)}M`,
                `RRULE:${rule(days)}`,
                `SUMMARY:${title()}`,
                `DESCRIPTION:${details(minutes).replace(/[,;]/g, '\\$&')}`,
                `URL:${startUrl()}`,
                'BEGIN:VALARM',
                'ACTION:DISPLAY',
                `DESCRIPTION:${title()}`,
                'TRIGGER:PT0M',
                'END:VALARM',
                'END:VEVENT'
            );
        });
        lines.push('END:VCALENDAR');
        return lines.map(fold).join('\r\n') + '\r\n';
    }

    // Calendar files limit lines to 75 bytes; longer ones continue on the next line after a space.
    // Splits only between whole characters, so Hebrew letters (2 bytes each) are never cut in half.
    function fold(line) {
        const enc = new TextEncoder();
        const parts = [];
        let current = '', size = 0;
        for (const ch of line) {
            const n = enc.encode(ch).length;
            if (size + n > (parts.length ? 74 : 75)) {
                parts.push(current);
                current = '';
                size = 0;
            }
            current += ch;
            size += n;
        }
        parts.push(current);
        return parts.join('\r\n ');
    }

    function downloadIcs(times, days, minutes) {
        const blob = new Blob([icsFile(times, days, minutes)], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'breathe-reminders.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    }

    // "9:00" from "09:00"
    function label(time) {
        const [h, m] = time.split(':');
        return `${Number(h)}:${m}`;
    }

    // ---------- notifications from Sha itself (Web Push) ----------
    // The phone gives the app a private "push address". We send it, with the chosen times,
    // to a small server function (Supabase, "sha-push"), which sends a notification at those
    // times even while the app is closed. See server/README.md.
    const PUSH_URL = 'https://ijzorehlibuhyqwgpvpt.supabase.co/functions/v1/sha-push';
    const PUSH_SENT_KEY = 'sha.push.sent.v1';   // what the server last got, so it isn't re-sent needlessly

    const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

    // 'ok', 'ios' (iPhone: works only once added to the Home Screen), 'denied' (blocked in settings) or 'no'
    function pushSupport() {
        if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return 'no';
        if (!('PushManager' in window) || !('Notification' in window)) return isIos() && !standalone() ? 'ios' : 'no';
        if (Notification.permission === 'denied') return 'denied';
        return 'ok';
    }

    async function call(body) {
        const res = await fetch(PUSH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'server ' + res.status);
        return data;
    }

    // The server's key is in "base64url" text; the phone wants raw bytes.
    function keyBytes(text) {
        const b64 = (text + '='.repeat((4 - text.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
        return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    }

    async function subscription(create) {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub && create) {
            const { publicKey } = await call({ action: 'public-key' });
            sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
        }
        return sub;
    }

    function payload(sub, times, days) {
        let tz = 'UTC';
        try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
        return {
            action: 'subscribe', subscription: sub.toJSON(), times, days, tz,
            title: title(), body: info ? info.lines[0] : I18n.t('push.body'), url: startUrl(),
            lines: info ? info.lines : [], anchors: info ? info.anchors : [], action: info ? info.action : ''
        };
    }

    // Turns notifications on (asks the phone's permission the first time) and saves the times.
    // Returns 'on', or the reason it couldn't: 'ios', 'no', 'denied' or 'error'.
    async function enablePush(times, days) {
        const support = pushSupport();
        if (support !== 'ok') return support;
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'no';
        try {
            const sub = await subscription(true);
            const body = payload(sub, times, days);
            await call(body);
            try { localStorage.setItem(PUSH_SENT_KEY, JSON.stringify(body)); } catch (e) {}
            return 'on';
        } catch (e) {
            return 'error';
        }
    }

    async function disablePush() {
        try { localStorage.removeItem(PUSH_SENT_KEY); } catch (e) {}
        try {
            const sub = await subscription(false);
            if (!sub) return;
            const endpoint = sub.endpoint;
            await sub.unsubscribe();
            await call({ action: 'unsubscribe', endpoint });
        } catch (e) {}
    }

    // After the times, days or language change: tell the server, if anything differs.
    let syncTimer = null;
    function syncPush(times, days) {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(async () => {
            if (pushSupport() !== 'ok' || Notification.permission !== 'granted') return;
            try {
                const sub = await subscription(true);   // makes a new one if the phone dropped it
                const body = payload(sub, times, days);
                const text = JSON.stringify(body);
                if (localStorage.getItem(PUSH_SENT_KEY) === text) return;
                await call(body);
                localStorage.setItem(PUSH_SENT_KEY, text);
            } catch (e) {}
        }, 800);
    }

    // Sends one notification right away. Saves the times first, in case the server had lost this phone.
    async function testPush(times, days) {
        try {
            const sub = await subscription(true);
            const body = payload(sub, times, days);
            await call(body);
            try { localStorage.setItem(PUSH_SENT_KEY, JSON.stringify(body)); } catch (e) {}
            const data = await call({ action: 'test', endpoint: sub.endpoint });
            return !!data.sent;
        } catch (e) {
            return false;
        }
    }

    return { configure, googleLink, icsFile, downloadIcs, label, pushSupport, enablePush, disablePush, syncPush, testPush };
})();
