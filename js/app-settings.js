// The app, part 1 of 6: settings (saved on the phone), constants, small helpers and the main screen's elements.
// The six app-*.js files and app.js share their names with each other (no wrapper around them),
// so they must load in order: see the <script> tags at the end of index.html.
// A name declared at the top of one file must not be declared again in another (tests/check.mjs checks this).

const T = Programs.TECHNIQUES;
const t = I18n.t;

// names come from i18n.js ('amb.<id>', 'theme.<id>')
const AMBIENTS = ['rain', 'ocean', 'stream', 'forest', 'fireplace', 'night', 'wind', 'brown']
    .map(id => ({ id, icon: { fireplace: 'i-fire', brown: 'i-noise' }[id] || 'i-' + id }));

const THEMES = [
    { id: 'day', swatch: 'linear-gradient(135deg, #4b7fd6 0 40%, #f7f3ec 40%)' },
    { id: 'sunrise', swatch: 'linear-gradient(135deg, #e8735a 0 40%, #fff1e4 40%)' },
    { id: 'meadow', swatch: 'linear-gradient(135deg, #3f9a6b 0 40%, #eef7e6 40%)' },
    { id: 'lavender', swatch: 'linear-gradient(135deg, #7d63c8 0 40%, #f3eefb 40%)' },
    { id: 'lagoon', swatch: 'linear-gradient(135deg, #1f9aa8 0 40%, #e8f7f6 40%)' },
    { id: 'night', swatch: 'linear-gradient(135deg, #8fbaff 0 40%, #16203a 40%)' },
    { id: 'dusk', swatch: 'linear-gradient(135deg, #ffb59a 0 40%, #33223f 40%)' },
    { id: 'forest', swatch: 'linear-gradient(135deg, #8fd9b6 0 40%, #1b3530 40%)' }
];

const PHASE_KEYS = ['custom.in', 'custom.holdIn', 'custom.out', 'custom.holdOut'];
const LENGTHS = [1, 3, 5, 10, 15, 20, 30, 0]; // minutes; 0 = no limit
const PREPARE_SECONDS = 3;
const ZEN_DELAY = 4000;
const TRAIL_LENGTH = 22;
const STORAGE_KEY = 'breathe.settings.v2';
// the phone's "reduce motion" setting (see the end of css/style.css)
const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

const DEFAULTS = {
    technique: 'sigh',           // sigh | box | nostril | wake | coherent | windDown | custom
    sigh: { pace: 'steady' },
    box: { count: 4 },
    nostril: { seconds: 4 },
    wake: { pace: 'steady' },
    coherent: { seconds: 5.5 },
    windDown: { pace: 'steady', rounds: 4 },
    custom: { pattern: [4, 0, 6, 0] },   // the "Relax" quick pattern; 4-7-8 has its own technique, which stops after a few rounds
    minutes: 5,
    visual: 'shape',             // shape | wave (VISUALS)
    cue: 'bowl',
    ring: 'natural',             // how long the ringing cues sound: natural | breath
    cueVolume: 0.8,
    ambient: Object.fromEntries(AMBIENTS.map(a => [a.id, { on: false, level: 0.6 }])),
    theme: 'lagoon',             // default light theme
    ballColor: null,             // null = the theme's own dot color, else a curated hex
    lastLight: 'lagoon',         // what the dark/light switch returns to
    lastDark: 'night',           // the dark theme the switch picks first
    prepare: true,
    vibrate: true,
    vibrateFollow: false, // pulses all through each breath, not just one tap at the start
    wakeLock: true,
    autoDark: false,      // follow the phone's dark mode (on for new users, see below)
    zenShowTime: false,   // show the time left (session-meta) even while calm mode fades the rest
    airHint: true,        // a small "through your nose / mouth" hint under the countdown, where the technique says so
    glow: true,           // a soft light behind the shape and wave views that swells as you breathe in
    ambientPlaying: false, // "Keep playing in the background": ambience plays even without a session
    reminders: { times: ['09:00'], days: 'daily' },  // days: daily | sunthu | weekdays (Mon–Fri)
    lang: I18n.detect(),
    muted: false,
    practices: [],                // saved practices (see "My practices" below)
    lastPractice: null,           // the set-up of the most recent session, for "Repeat last practice"
    notice: { sound: 'bowl', ambience: false, mix: null },  // "Notice your surroundings": sound between prompts (bowl | chime | off); ids of its own background sounds (null = never picked: `ambience`, the old switch, decides)
    version: 5
};
// a technique added from outside (the personal version, my/) brings its own first settings
Object.values(T).forEach(tech => Object.assign(DEFAULTS, tech.settings));

// ---------- settings ----------

let firstVisit = true;

// A saved practice is { tech, params, minutes, cue, ambient: { id: level } }. Anything that
// doesn't fit (an old technique that no longer exists, a damaged entry) is dropped on load.
const MAX_PRACTICES = 5;
const CUE_STYLES = ['bowl', 'chime', 'kalimba', 'marimba', 'harp', 'tone', 'off'];
const RING_STYLES = ['natural', 'breath'];
const VISUALS = ['shape', 'wave'];   // the ways to see the breath (buttons under the visual)
function validPractice(p) {
    if (!p || typeof p !== 'object' || !CUE_STYLES.includes(p.cue) || !Number.isFinite(p.minutes)) return false;
    if (!p.ambient || typeof p.ambient !== 'object') return false;
    if (p.tech === 'custom') return Array.isArray(p.params) && p.params.length === 4 && p.params.every(Number.isFinite);
    // One with a technique this version doesn't have is kept but not shown: the personal version (my.html)
    // shares these settings, and still needs it. Same for settings it saved that aren't in DEFAULTS.
    return typeof p.tech === 'string' && !!p.params && typeof p.params === 'object';
}
// Practices saved before 4-7-8 got its rounds, or before "My own rhythm" got its fastest pace
function upToDate(p) {
    if (p.tech === 'windDown') p.params.rounds = Programs.roundsOf(p.tech, p.params);
    if (p.tech === 'custom') p.params = Programs.slowEnough(p.params);
    return p;
}

function loadSettings() {
    const base = JSON.parse(JSON.stringify(DEFAULTS));
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) {
            firstVisit = false;
            const merged = { ...base, ...saved };
            // groups of settings are filled in one by one, so a new one inside a group gets its default
            const isGroup = v => !!v && typeof v === 'object' && !Array.isArray(v);
            Object.keys(base).filter(k => isGroup(base[k])).forEach(k => { merged[k] = { ...base[k], ...saved[k] }; });
            // Day became the default theme in version 3; move people off the old default
            if ((saved.version || 0) < 3 && merged.theme === 'night') merged.theme = 'day';
            // cyclic sighing became the default technique in version 4
            // every visit opens with the recommended technique; its settings (and the others') are kept
            merged.technique = 'sigh';
            // sound styles that no longer exist (or damaged values) go back to the defaults
            if (!CUE_STYLES.includes(merged.cue)) merged.cue = base.cue;
            if (!RING_STYLES.includes(merged.ring)) merged.ring = base.ring;
            if (!VISUALS.includes(merged.visual)) merged.visual = base.visual;
            merged.practices = (Array.isArray(saved.practices) ? saved.practices : []).filter(validPractice).slice(0, 2 * MAX_PRACTICES).map(upToDate);
            merged.lastPractice = validPractice(saved.lastPractice) ? upToDate(saved.lastPractice) : null;
            merged.windDown.rounds = Programs.roundsOf('windDown', merged.windDown);
            // Custom used to start as 4-7-8, which would go on for minutes: give the new start to whoever never used it
            const isCustom = p => p && p.tech === 'custom';
            if ((saved.version || 0) < 5 && String(merged.custom.pattern) === '4,7,8,0' && !merged.practices.some(isCustom) && !isCustom(merged.lastPractice)) merged.custom.pattern = base.custom.pattern;
            merged.custom.pattern = Programs.slowEnough(merged.custom.pattern);
            merged.version = base.version;
            return merged;
        }
    } catch (e) {}
    return base;
}

function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
}

const settings = loadSettings();
if (firstVisit) settings.autoDark = true;   // new users follow the phone's light/dark setting
I18n.setLanguage(settings.lang);

// ---------- helpers ----------

const $ = id => document.getElementById(id);
const fmtNum = Programs.fmt;
const fmtTime = s => {
    s = Math.max(0, Math.floor(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function setSliderFill(input) {
    const pct = (input.value - input.min) / (input.max - input.min) * 100;
    input.style.setProperty('--fill', pct + '%');
}

const hasFixedEnd = () => !!program.rounds; // 4-7-8 ends after its rounds; the others repeat until time is up

// ---------- elements ----------

const canvas = $('visual');
const phaseLabel = $('phase-label');
const phaseCount = $('phase-count');
const playBtn = $('btn-play');
const playIcon = $('play-icon');
const stopBtn = $('btn-stop');
const nextBtn = $('btn-next');
const sessionMeta = $('session-meta');
const backdrop = $('backdrop');
