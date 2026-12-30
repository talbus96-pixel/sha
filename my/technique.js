// The Wim Hof method: only in the personal version (my.html), and there only for people the owner approved
// (access.js). Its texts are in texts.js, its safety question and buttons in my.js.
const WimHof = (() => {
    const PACE_SECONDS = { slow: 3.5, medium: 2.6, fast: 1.9 };
    const RECOVERY_HOLD = 15;
    const SAFETY_ASKS = 3;   // the question is asked the first 3 times

    function build(p) {
        const pace = PACE_SECONDS[p.pace] || PACE_SECONDS.medium;
        const list = [];
        for (let r = 1; r <= p.rounds; r++) {
            for (let b = 1; b <= p.breaths; b++) {
                const pair = Programs.finishCycle([
                    { kind: 'in', secs: pace * 0.55, cueKind: 'powerIn' },
                    { kind: 'out', secs: pace * 0.45, cueKind: 'powerOut', label: 'step.letGo' }
                ]);
                pair.forEach(s => { s.count = `${b} / ${p.breaths}`; s.round = r; });
                list.push(...pair);
            }
            const recovery = Programs.finishCycle([
                // the hold on empty lungs lasts until the person taps "Breathe in"
                { kind: 'holdOut', secs: Infinity, vis: RECOVERY_HOLD, open: true, cueKind: 'retain', label: 'step.retain' },
                { kind: 'in', secs: 2, label: 'step.deepIn' },
                { kind: 'holdIn', secs: RECOVERY_HOLD },
                { kind: 'out', secs: 2.5, label: 'step.letGo' }
            ]);
            recovery.forEach(s => { s.round = r; });
            list.push(...recovery);
        }
        return {
            list,
            rounds: p.rounds,
            minutes: 10,   // about how long it takes, for the calendar reminder
            idleText: () => I18n.t('wimhofIdle', { rounds: p.rounds, breaths: p.breaths }),
            readyText: () => I18n.t('sitOrLie')
        };
    }

    // for the pictures: 5 quick breaths and a 5-second hold, instead of 30 breaths and an open-ended one
    function demo(settings) {
        const p = build({ ...settings.wimhof, breaths: 5, rounds: 1 });
        return { list: p.list.map(s => (s.open ? { ...s, secs: 5, open: false } : s)) };
    }

    const technique = {
        color: '#de5a35',   // ember: energy
        controls: [
            { key: 'breaths', label: 'control.breaths', min: 20, max: 50, step: 5 },
            { key: 'rounds', label: 'control.rounds', min: 1, max: 5, step: 1 },
            { key: 'pace', label: 'control.pace', options: [['slow', 'pace.slow'], ['medium', 'pace.medium'], ['fast', 'pace.fast']] }
        ],
        summary: p => I18n.t('roundsCount', { n: p.rounds }),
        summaryHasRounds: true,
        build,
        rounds: p => p.rounds,
        demo,
        settings: {
            wimhof: { breaths: 30, rounds: 3, pace: 'medium' },
            wimhofExhale: true,                      // a low sound on each quick breath out (button on the main screen)
            wimhofCheck: { ok: 0, blocked: false }   // safety question: times answered "none apply", or locked
        },
        gate: {   // see gateOf in js/app-breathing.js
            allowed: () => Access.unlocked,
            locked: () => settings.wimhofCheck.blocked,
            lockedText: () => I18n.t('safety.locked'),
            passed: () => !settings.wimhofCheck.blocked && settings.wimhofCheck.ok >= SAFETY_ASKS,
            ask: () => askSafety(),
            recheck: row => attachRecheck(row)
        }
    };

    const article = { kind: 'tech', level: 2, sources: ['kox', 'drowning'], related: ['safe', 'brain'],
        en: { short: 'In the laboratory, people trained in this method raised their adrenaline by themselves, and their bodies reacted with less inflammation.',
            tested: '24 healthy volunteers. Half trained for 10 days in breathing, meditation and cold. Then everyone was given a substance that causes a short flu-like reaction, under supervision.',
            found: 'The trained group had much more adrenaline, less inflammation and milder symptoms.',
            note: 'The training also included cold and meditation. Always sit or lie down, and never do it in or near water.' },
        he: { short: 'במעבדה, אנשים שהתאמנו בשיטה העלו בעצמם את האדרנלין, והגוף שלהם הגיב בפחות דלקת.',
            tested: '24 מתנדבים בריאים. חצי מהם התאמנו 10 ימים בנשימה, במדיטציה ובקור. אחר כך כולם קיבלו, בהשגחה, חומר שגורם לתגובה קצרה שדומה לשפעת.',
            found: 'לקבוצה שהתאמנה היה הרבה יותר אדרנלין, פחות דלקת ותסמינים קלים יותר.',
            note: 'האימון כלל גם קור ומדיטציה. תמיד בישיבה או בשכיבה, ולעולם לא במים או לידם.' },
        ru: { short: 'В лаборатории люди, обученные этому методу, сами повышали уровень адреналина, а воспаление у них было слабее.',
            tested: '24 здоровых добровольца. Половина 10 дней тренировалась в дыхании, медитации и холоде. Затем всем под наблюдением ввели вещество, вызывающее короткую реакцию, похожую на грипп.',
            found: 'У обученной группы было намного больше адреналина, меньше воспаления и слабее симптомы.',
            note: 'Тренировка включала также холод и медитацию. Всегда сидя или лёжа и никогда в воде или рядом с ней.' } };

    return { technique, article };
})();

Programs.add('wimhof', WimHof.technique);
Research.add('wimhof', WimHof.article, { kox: ['Kox et al., PNAS, 2014', 'https://doi.org/10.1073/pnas.1322174111'] });
