# Sha · future plans

Ideas and decisions saved for later, in the owner's order.

## Next up
1. **Notifications from the app itself**, instead of calendar reminders.
   - The calendar route is clumsy:
     - The Google Calendar button needs you signed in to Google in that browser.
     - The calendar file (.ics) must be opened with Samsung Calendar on Android, because the Google Calendar app on Android can't open these files.
   - Plan: push notifications sent by a small free server (Supabase). People using the app won't log in anywhere; they only allow notifications. On iPhone this works only for an app added to the home screen (iOS 16.4+).
   - Supabase's free plan may pause a project after about a week without activity. Check this when building.
2. ~~**Research page: content**~~ Done: 18 articles (menu → Learn, and a link on each technique's page). Still open: a native speaker should check the Russian. (The "how much research" labels were tried and turned off: `SHOW_LEVELS` in `js/research.js`.)
3. ~~**Tour**~~ Done differently: it was cut from 25 steps to six, all on the main screen.
4. ~~**Wisdom quotes**~~ Done: 46 checked quotes in three languages, at the end of every practice (see "Done since the first plan"). Original note: shown at the end of sessions and in other fitting places (the complete card, maybe the empty Breath journal, maybe the tour). Drawn from old traditions and wisdom literature: Judaism, Buddhism, Hinduism, Confucianism and other Eastern traditions and schools (White Lotus and others), Sufism, Stoicism, and any others worth including.
   - **Before any code is written**, this needs real research: hand-pick and verify every quote (correct attribution, a real primary or reliably-translated source, not a misattributed "internet quote"), check it reads naturally in Hebrew, English and Russian, and only then decide how and where it's shown.
   - This is a research task on its own, not a coding task — do it as a dedicated pass before building the feature.

## Small follow-ups for the new features
- Naming a saved practice yourself (today the name is built from its set-up).
- A one-tap "Repeat last practice" on the main screen itself, if the Techniques tab turns out to be one tap too far.
- Have a native speaker read the Hebrew and Russian wording of the surroundings exercise; it should stay plain and never sound like therapy.
- More than one surroundings exercise (for example a short body-and-sounds one), if the first is used.

## Before a public release
- ~~**Copyright of the wisdom quotes.**~~ Checked (docs/REVIEW.md, part 7). The five quotes by modern authors were replaced by older ones that are free to use. The owner decided to keep the 14 with modern translations and the one about the waves.

## To think about, not to build yet
These are open questions the owner wants to keep thinking about. No code for them until there's a clearer answer.

1. ~~**The cue sounds and tracking by ear.**~~ Partly settled: the ringing instruments stay as they were ("Natural"), with one extra way to sound next to it, "Fits the breath" (see "Ring length" in docs/HOW-IT-WORKS.md), plus an optional "Pulse through the whole breath" vibration. A gliding tone, a noise wave and a held "swell" were tried and removed (alarm-like, like breath into a microphone, and not working). Following the breath by sound alone with eyes closed is still not solved beyond Tone and the vibration.
2. **Paid extras in Look.** More developed backgrounds (nicer wallpapers) and more elaborate dot designs, offered as a paid option later. Needs a plan for payment and for what stays free.
3. **A personal "best pace" finder**, so someone doesn't have to discover by trial and error (as the owner did with box breathing) which pace suits them. Open questions: does the app recommend, or just record what was tried and let the person compare later? A pace that feels wrong on day one can turn out to be the best fit after a few days, so a single rating after one try isn't enough — any design needs to account for that.

## Also noted
- Have a native speaker check the Russian, and review the Hebrew wording.
- Voice guidance, more nature sounds.
- A real Android app / Google Play listing via PWABuilder ($25 one-time Google Play fee).
- A trademark check on "Sha" before commercial publishing (see README → About the name). Backup name: **Lev**.

## Good to know
- The app's address is **https://talbus96-pixel.github.io/sha/**. The project was renamed from breath-app.
- On the owner's Galaxy S23+, Chrome kept a broken "already installed" record from earlier attempts, so the app was installed through **Samsung Internet** instead (≡ → Add page to → Home screen).

## Done since the first plan
- **4-7-8 goes by rounds** (4, up to 6) and stops by itself, as its sources describe it, instead of repeating for minutes. Afterwards the app offers to go on with "Find your balance". Other breaths that suit bedtime are marked in the list, and Learn has an article about them.
- **Share with friends**, and a proper preview when the link is sent in a chat.
- **A short questionnaire**, offered once after the 5th practice and always in the menu. The answers become a message the person sends. Open question: should they reach the owner directly? That needs a small server and a change to the privacy promise.
- **Clearer techniques:** names that all say what you get, a short line saying what you do, a colour for each, shorter explanations, cautions wherever there are breath holds, and a real pause between cyclic sighing's two breaths in.
- **Two versions from the same files:** the public one has no Wim Hof at all; the personal one (`my.html`) has it, for the owner and people approved by email.
- **Notebook:** the owner's temporary notes page became a part of the app: a question to think about, pages kept only on the phone, and pages to burn.
- **Safety for everyone:** a line on the welcome card, "Is it safe?" near the top of Learn, a limit of 15 breaths a minute in Custom, and a "not a medical device" sentence in About.
- **Only documented breaths:** the invented "Deepen your breath" was removed; alternate nostril breathing and a long-in, short-out breath from yoga were added.
- **Calmer breathing figure:** the diaphragm and lungs are gone; the belly and the air at the nose and mouth stand out. Closed until someone asks to see it.
- The sunset and bloom views were removed; shape and wave stay.
- **Wisdom quotes:** 46 quotes (Judaism, Buddhism, Hinduism and yoga, Taoism, Confucius, Islam, Stoicism, modern psychology), checked by the owner, in Hebrew, English and Russian (`js/quotes.js`; sources in `docs/`). One is picked completely at random at the end of every practice: on the "Well done" card and at the end of "Notice your surroundings".
- **Everyday technique names:** each technique is now named by what it does for you ("Let the stress go", "Find your focus", "An even, calm rhythm", "Wind down for sleep", "A wave of energy", "My own rhythm"), with the professional name small underneath, in the same light spirit as "Notice your surroundings".
- **Notice your surroundings, easier to use:** a quiet link always under the play button on the main screen (no longer inside the Breathing sheet); a full calm screen instead of a small pop-up that a stray tap could close; a short set-up (bowl, soft bell or no sound between prompts; background sounds on or off; both remembered); a sound and a short vibration at each new prompt so you can look up from the phone; a pause button; and an end screen with a quote, Done, and a way on to breathing.
- Restored the offline file (`service-worker.js`), which had been emptied by accident in an earlier change, so the app opens without internet again.
- **My practices:** the method, pace, length and sounds of a session can be saved (up to 5) from a technique's page, the Custom tab or the "Well done" card, and **Repeat last practice** replays the previous session, both in one tap from the top of the Techniques tab. Wim Hof still asks its safety question first.
- **Simple start for new users:** the first visit now opens a small welcome (one instruction, one button) that runs a one-minute practice, instead of the long tour. The tour is one tap below it, and still in the menu.
- **Notice your surroundings:** a short exercise (see, hear, feel) with no breathing to follow, offered as a quiet link during sessions and as a row in the technique list.
- Shape / wave choice moved to two small buttons on the main screen.
- Menu: Reminders below Options; About is a small underlined link.
- **Match the phone's dark mode** (Menu → Look): the app follows the phone's light/dark setting, using the last light and dark theme you picked. On for new users, off for existing ones. Picking a look that goes against the phone turns it off, so the app doesn't switch it back.
- Default theme is now **Lagoon** (new users only; existing users keep their choice). Light/dark switch in the top bar; dark is **Night**, and the switch remembers the last light and dark theme you picked.
- Three more breathing cues: Kalimba, Marimba, Harp (Bowl and Chime unchanged). "Chime" is now פעמונית in Hebrew and Перезвон in Russian.
- "Your practice" page (menu → Breath journal): a calm 5-week calendar, totals, time per technique (plus how it was last set up — pace, seconds, or pattern), and the longest Wim Hof hold. Stored only on the phone.
- Safety question before Wim Hof.
- Two new full techniques: **Coherent breathing** (equal in/out, no holds) and **Wind Down** (the old "4-7-8" quick pattern, now with its own page, intro, steps and caution; the ratio stays fixed, the pace only scales it).
- A curated **dot color** picker in Look, independent of the theme.
- Fixed a bug where a session's pace/pattern (`detail`) was never actually saved to the journal. One-time repair on the owner's phone: Box sessions → 5 s; old Custom-built Coherent sessions → reclassified as Coherent, 5.5 s.
- An abandoned session (app closed mid-way, never stopped) is now logged too, the same 30-second rule as a normal stop.
- Ambient sounds, refined: picking a sound just adds it to your mix (used automatically in sessions, as always) — it no longer starts playing by itself. A dedicated **Keep playing in the background** switch is what makes a mix play standalone, with or without a session.
- The top-bar sounds button now opens the Sounds menu directly (one tap), with a prominent **Mute all sounds** switch at the top of it; its icon still shows whether you're muted.
- Accessibility pass on the Sounds screen: the cue-style buttons now expose which one is selected (`aria-pressed`), and both the cue-style and ambience groups are labelled for screen readers.
- A new Options toggle: show the time left even while calm mode fades everything else.
- Fixed a sound bug: quickly switching a background sound off then on again (within about 2.5 seconds) could leave two copies of it playing on top of each other for a couple of seconds. Found by a sub-agent specifically testing for "ambience doesn't start immediately" reports.
