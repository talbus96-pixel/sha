// The "Learn" page: short articles about breathing, each resting on named studies, linked to each other and
// to the techniques. Menu → Learn, and "What does the research say?" on each technique's page.
//
// Kinds: q (a common question) · story (a surprising finding) · tech (one per technique; its id is the technique's).
// Every article has, in all three languages: title (not for tech: its professional name is used), short (the
// answer in a sentence or two), tested, found, unknown. [[id|words]] inside a text links to another article.
// Write only what the source itself says. sources point to SOURCES below.
//
// level (tech only): how much research there is, not how well it works: 3 many studies · 2 few · 1 mostly tradition.
const Research = (() => {
    // A trial, by the owner's wish: set to false and the "how much research" labels disappear everywhere.
    const SHOW_LEVELS = true;

    const doi = d => 'https://doi.org/' + d;
    const SOURCES = {
        balban: ['Balban et al., Cell Reports Medicine, 2023', doi('10.1016/j.xcrm.2022.100895')],
        laborde: ['Laborde et al., Neuroscience & Biobehavioral Reviews, 2022', doi('10.1016/j.neubiorev.2022.104711')],
        vandiest: ['Van Diest et al., Applied Psychophysiology and Biofeedback, 2014', doi('10.1007/s10484-014-9253-x')],
        finchamMeta: ['Fincham et al., Scientific Reports, January 2023', doi('10.1038/s41598-022-27247-y')],
        finchamTrial: ['Fincham et al., Scientific Reports, December 2023', doi('10.1038/s41598-023-49279-8')],
        zelano: ['Zelano et al., Journal of Neuroscience, 2016', doi('10.1523/JNEUROSCI.2586-16.2016')],
        cramer: ['Cramer et al., PLoS One, 2013', doi('10.1371/journal.pone.0075515')],
        drowning: ['CDC, Morbidity and Mortality Weekly Report, 2015', 'https://pubmed.ncbi.nlm.nih.gov/25996093/'],
        li: ['Li et al., Nature, 2016', doi('10.1038/nature16964')],
        soroka: ['Soroka et al., Current Biology, 2025', doi('10.1016/j.cub.2025.05.008')],
        music: ['Bernardi et al., Heart, 2006', doi('10.1136/hrt.2005.064600')],
        mantra: ['Bernardi et al., BMJ, 2001', doi('10.1136/bmj.323.7327.1446')],
        yackle: ['Yackle et al., Science, 2017', doi('10.1126/science.aai7984')],
        vierra: ['Vierra et al., Physiological Reports, 2022', doi('10.14814/phy2.15389')],
        nam: ['Nam et al., Complementary Medicine Research, 2024', doi('10.1159/000539707')],
        nostrilEeg: ['Frohlich et al., PLoS One, 2025', doi('10.1371/journal.pone.0316125')],
        telles: ['Telles et al., International Journal of Yoga, 2023', doi('10.4103/ijoy.ijoy_53_23')],
        kox: ['Kox et al., PNAS, 2014', doi('10.1073/pnas.1322174111')]
    };

    const ARTICLES = {
        // ---------- questions ----------
        calm: { kind: 'q', sources: ['laborde', 'vandiest'], related: ['pace', 'brain', 'coherent'],
            en: { title: 'Why does slow breathing calm us?',
                short: 'When you breathe slowly, your heartbeat speeds up and slows down more, along with your breath. That is a common sign that the part of the nervous system that helps the body rest is more active.',
                tested: 'A large 2022 review brought together 223 studies of slow breathing and what it does to the heart.',
                found: 'The heartbeat varied more during the practice, right after it, and also after a longer period of practising. In a small separate experiment, people felt more relaxed when the breath out was longer than the breath in, as in [[sigh|cyclic sighing]].',
                unknown: 'Breathing changes the heartbeat by itself, so this measurement alone can’t tell how calm a person feels.' },
            he: { title: 'למה נשימה איטית מרגיעה?',
                short: 'כשנושמים לאט, הדופק עולה ויורד יותר, יחד עם הנשימה. זה סימן מקובל לכך שהחלק במערכת העצבים שעוזר לגוף לנוח פעיל יותר.',
                tested: 'סקירה גדולה מ־2022 איחדה 223 מחקרים על נשימה איטית ועל מה שהיא עושה ללב.',
                found: 'הדופק השתנה יותר בזמן התרגול, מיד אחריו, וגם אחרי תקופה של תרגול. בניסוי קטן אחר אנשים הרגישו רגועים יותר כשהנשיפה הייתה ארוכה מהשאיפה, כמו ב[[sigh|אנחה מחזורית]].',
                unknown: 'הנשימה משנה את הדופק מעצמה, ולכן המדידה הזו לבדה לא יכולה לומר כמה רגוע אדם מרגיש.' },
            ru: { title: 'Почему медленное дыхание успокаивает?',
                short: 'Когда вы дышите медленно, пульс сильнее ускоряется и замедляется вместе с дыханием. Это известный признак того, что активнее работает часть нервной системы, помогающая телу отдыхать.',
                tested: 'Большой обзор 2022 года объединил 223 исследования медленного дыхания и его влияния на сердце.',
                found: 'Пульс менялся сильнее во время практики, сразу после неё и после более долгого периода занятий. В другом небольшом эксперименте люди чувствовали себя спокойнее, когда выдох был длиннее вдоха, как в [[sigh|циклическом вздохе]].',
                unknown: 'Дыхание само по себе меняет пульс, поэтому одно это измерение не говорит, насколько спокойно человек себя чувствует.' } },
        stress: { kind: 'q', sources: ['finchamMeta'], related: ['time', 'pace', 'sigh'],
            en: { title: 'Do breathing exercises really reduce stress?',
                short: 'On average, yes, a little. They may help some people feel less stressed.',
                tested: 'Researchers combined 12 trials with 785 adults. Some people did breathing exercises and others didn’t.',
                found: 'Those who did breathing exercises reported less stress. The difference was small to medium. Similar results were seen for anxiety and low mood.',
                unknown: 'The exercises were very different from each other, and many of the studies had weaknesses. The researchers themselves warn against promising too much.' },
            he: { title: 'תרגילי נשימה באמת מפחיתים לחץ?',
                short: 'בממוצע כן, במידה מסוימת. הם עשויים לעזור לחלק מהאנשים להרגיש פחות לחוצים.',
                tested: 'חוקרים איחדו 12 ניסויים עם 785 מבוגרים. חלק מהאנשים עשו תרגילי נשימה וחלק לא.',
                found: 'מי שעשו תרגילי נשימה דיווחו על פחות לחץ. ההבדל היה קטן עד בינוני. תוצאות דומות נמצאו גם בחרדה ובמצב רוח ירוד.',
                unknown: 'התרגילים היו שונים מאוד זה מזה, ולהרבה מהמחקרים היו חולשות. החוקרים עצמם מזהירים שלא להבטיח יותר מדי.' },
            ru: { title: 'Дыхательные упражнения правда снижают стресс?',
                short: 'В среднем да, немного. Некоторым людям они могут помочь чувствовать меньше стресса.',
                tested: 'Учёные объединили 12 испытаний с участием 785 взрослых. Одни делали дыхательные упражнения, другие нет.',
                found: 'Те, кто делал упражнения, сообщали о меньшем стрессе. Разница была от небольшой до средней. Похожие результаты были для тревоги и подавленности.',
                unknown: 'Упражнения сильно отличались друг от друга, и у многих исследований были слабые места. Сами учёные предупреждают: не стоит обещать слишком много.' } },
        pace: { kind: 'q', sources: ['finchamTrial'], related: ['coherent', 'calm', 'time'],
            en: { title: 'Is there a perfect breathing pace?',
                short: 'Probably not. In a large trial, a slow pace helped no more than an ordinary one. Choose the pace that feels comfortable.',
                tested: '400 people breathed with guidance for about 10 minutes a day, for four weeks. Half breathed about 5.5 times a minute, half 12 times a minute.',
                found: 'Both groups felt less stressed by the end, and by the same amount.',
                unknown: 'Whether the improvement came from the breathing, from taking a quiet break each day, or from expecting it to help.' },
            he: { title: 'יש קצב נשימה מושלם?',
                short: 'כנראה שלא. בניסוי גדול, קצב איטי לא עזר יותר מקצב רגיל. בחרו את הקצב שנוח לכם.',
                tested: '400 אנשים נשמו עם הדרכה בערך 10 דקות ביום, במשך ארבעה שבועות. חצי נשמו בערך 5.5 פעמים בדקה, וחצי 12 פעמים בדקה.',
                found: 'בסוף, שתי הקבוצות הרגישו פחות לחוצות, ובאותה מידה.',
                unknown: 'אם השיפור הגיע מהנשימה, מההפסקה השקטה בכל יום, או מהציפייה שזה יעזור.' },
            ru: { title: 'Есть ли идеальный темп дыхания?',
                short: 'Скорее всего, нет. В большом испытании медленный темп помог не больше обычного. Выбирайте темп, который вам удобен.',
                tested: '400 человек дышали по подсказкам около 10 минут в день четыре недели. Половина делала около 5,5 вдохов в минуту, половина — 12.',
                found: 'К концу обе группы чувствовали меньше стресса, причём одинаково.',
                unknown: 'Помогло ли само дыхание, ежедневная тихая пауза или ожидание, что это поможет.' } },
        time: { kind: 'q', sources: ['balban', 'finchamTrial'], related: ['stress', 'sigh', 'pace'],
            en: { title: 'How long do I need to practise?',
                short: 'There is no magic number. Two studies we rely on used 5 to 10 minutes a day, for about a month.',
                tested: 'In one, people practised 5 minutes a day for 28 days. In the other, about 10 minutes a day for four weeks.',
                found: 'In both, people felt better by the end. In the first study they practised on about 20 of the 28 days on average, so missing a day is fine.',
                unknown: 'Whether one minute is enough, and how long the effect lasts once you stop.' },
            he: { title: 'כמה זמן צריך לתרגל?',
                short: 'אין מספר קסם. בשני מחקרים שאנחנו נשענים עליהם תרגלו 5 עד 10 דקות ביום, במשך כחודש.',
                tested: 'באחד תרגלו 5 דקות ביום במשך 28 ימים. בשני, בערך 10 דקות ביום במשך ארבעה שבועות.',
                found: 'בשניהם אנשים הרגישו טוב יותר בסוף. במחקר הראשון תרגלו בממוצע בערך 20 ימים מתוך 28, אז לא נורא לפספס יום.',
                unknown: 'אם דקה אחת מספיקה, וכמה זמן ההשפעה נשארת אחרי שמפסיקים.' },
            ru: { title: 'Сколько нужно заниматься?',
                short: 'Волшебного числа нет. В двух исследованиях, на которые мы опираемся, занимались по 5–10 минут в день около месяца.',
                tested: 'В одном занимались 5 минут в день 28 дней. В другом — около 10 минут в день четыре недели.',
                found: 'В обоих к концу люди чувствовали себя лучше. В первом они занимались в среднем около 20 дней из 28, так что пропустить день не страшно.',
                unknown: 'Достаточно ли одной минуты и как долго держится эффект, если прекратить.' } },
        nose: { kind: 'q', sources: ['zelano'], related: ['nostril', 'brain'],
            en: { title: 'Nose or mouth?',
                short: 'Breathing through the nose sets a rhythm in parts of the brain, and breathing through the mouth does so less. It doesn’t mean that breathing through the mouth is bad.',
                tested: 'Researchers recorded activity inside the brains of people with epilepsy who already had electrodes in place, and gave healthy people short tests of faces and memory.',
                found: 'Areas linked to smell, emotion and memory moved in step with the breath through the nose. People recognised fearful faces faster while breathing in through the nose, and remembered better.',
                unknown: 'Whether this makes any difference in daily life. The effects were measured in a laboratory, over very short moments.' },
            he: { title: 'האף או הפה?',
                short: 'נשימה דרך האף יוצרת קצב באזורים מסוימים במוח, ונשימה דרך הפה עושה את זה פחות. זה לא אומר שנשימה דרך הפה היא רעה.',
                tested: 'חוקרים מדדו פעילות בתוך המוח של אנשים עם אפילפסיה, שכבר היו להם אלקטרודות, ונתנו לאנשים בריאים מבחנים קצרים של פרצופים וזיכרון.',
                found: 'אזורים שקשורים לריח, לרגש ולזיכרון פעלו בקצב של הנשימה דרך האף. בזמן שאיפה דרך האף אנשים זיהו מהר יותר פרצופים מפוחדים, וגם זכרו טוב יותר.',
                unknown: 'אם זה משנה משהו בחיי היום־יום. ההשפעות נמדדו במעבדה, ברגעים קצרים מאוד.' },
            ru: { title: 'Нос или рот?',
                short: 'Дыхание через нос задаёт ритм в некоторых областях мозга, а дыхание через рот — в меньшей степени. Это не значит, что дышать ртом плохо.',
                tested: 'Учёные записали активность внутри мозга людей с эпилепсией, у которых уже стояли электроды, и дали здоровым людям короткие тесты на лица и память.',
                found: 'Области, связанные с запахом, эмоциями и памятью, работали в такт дыханию через нос. На вдохе через нос люди быстрее узнавали испуганные лица и лучше запоминали.',
                unknown: 'Важно ли это в обычной жизни. Эффекты измеряли в лаборатории, на очень коротких отрезках.' } },
        safe: { kind: 'q', sources: ['laborde', 'cramer', 'drowning'], related: ['box', 'windDown', 'coherent'],
            en: { title: 'Who should be careful?',
                short: 'Slow, comfortable breathing is considered safe for most people. Holding the breath and fast or forceful breathing need care.',
                tested: 'One review collected reports of people harmed while doing yoga. Another report looked at drownings linked to holding the breath under water.',
                found: 'The advice for beginners is to avoid forceful breathing. Never practise in water or while driving. If you are pregnant, or have a breathing or heart condition or high blood pressure, choose a technique without holds, such as [[coherent|coherent breathing]].',
                unknown: 'There isn’t much research on side effects of breathing exercises. If you have a medical condition, ask your doctor first. If something feels wrong, stop and breathe normally.' },
            he: { title: 'מי צריך להיזהר?',
                short: 'נשימה איטית ונוחה נחשבת בטוחה לרוב האנשים. עצירות נשימה ונשימה מהירה או מאומצת דורשות זהירות.',
                tested: 'סקירה אחת אספה דיווחים על אנשים שנפגעו בזמן יוגה. דוח אחר בדק מקרי טביעה שקשורים לעצירת נשימה מתחת למים.',
                found: 'ההמלצה למתחילים היא להימנע מנשימה מאומצת. לעולם אל תתרגלו במים או בזמן נהיגה. בהיריון, או אם יש לכם בעיית נשימה או לב או לחץ דם גבוה, בחרו טכניקה בלי עצירות, כמו [[coherent|נשימה קוהרנטית]].',
                unknown: 'אין הרבה מחקר על תופעות לוואי של תרגילי נשימה. אם יש לכם מצב רפואי, שאלו קודם רופא. אם משהו לא מרגיש טוב, הפסיקו וחזרו לנשום כרגיל.' },
            ru: { title: 'Кому стоит быть осторожнее?',
                short: 'Медленное удобное дыхание считается безопасным для большинства людей. Задержки, быстрое или усиленное дыхание требуют осторожности.',
                tested: 'Один обзор собрал сообщения о людях, пострадавших во время йоги. Другой отчёт изучил случаи утопления, связанные с задержкой дыхания под водой.',
                found: 'Новичкам советуют избегать усиленного дыхания. Никогда не занимайтесь в воде или за рулём. При беременности, проблемах с дыханием или сердцем и высоком давлении выберите технику без задержек, например [[coherent|когерентное дыхание]].',
                unknown: 'Побочные эффекты дыхательных упражнений изучены мало. Если у вас есть заболевание, сначала спросите врача. Если что-то не так, остановитесь и дышите как обычно.' } },

        // ---------- stories ----------
        sighs: { kind: 'story', sources: ['li'], related: ['sigh', 'brain'],
            en: { title: 'Why do we sigh when nobody’s listening?',
                short: 'Even on a perfectly ordinary day, your lungs have a reason to sigh. Every few minutes we take a deeper breath without noticing, and it reopens tiny air sacs that have closed.',
                tested: 'Researchers looked in the brains of mice for what turns an ordinary breath into a sigh.',
                found: 'A small group of cells in the breathing centre does it. When its signals were blocked, the mice stopped sighing but kept breathing.',
                unknown: 'This was done in mice, and it is about sighs that happen by themselves. For sighing on purpose, see [[sigh|cyclic sighing]].' },
            he: { title: 'למה אנחנו נאנחים גם כשאף אחד לא שומע?',
                short: 'גם ביום הכי רגיל, לריאות שלכם יש סיבה להיאנח. כל כמה דקות אנחנו לוקחים נשימה עמוקה יותר בלי לשים לב, והיא פותחת מחדש שקיקי אוויר זעירים שנסגרו.',
                tested: 'חוקרים חיפשו במוח של עכברים מה הופך נשימה רגילה לאנחה.',
                found: 'קבוצה קטנה של תאים במרכז הנשימה עושה את זה. כשחסמו את האותות שלה, העכברים הפסיקו להיאנח אבל המשיכו לנשום.',
                unknown: 'זה נבדק בעכברים, ומדובר באנחות שקורות מעצמן. על אנחה מכוונת אפשר לקרוא ב[[sigh|אנחה מחזורית]].' },
            ru: { title: 'Почему мы вздыхаем, даже когда никто не слышит?',
                short: 'Даже в самый обычный день у ваших лёгких есть причина вздохнуть. Каждые несколько минут мы незаметно делаем более глубокий вдох, и он снова открывает крошечные воздушные мешочки, которые закрылись.',
                tested: 'Учёные искали в мозге мышей то, что превращает обычный вдох во вздох.',
                found: 'Это делает небольшая группа клеток в дыхательном центре. Когда её сигналы заблокировали, мыши перестали вздыхать, но продолжали дышать.',
                unknown: 'Это проверяли на мышах, и речь о вздохах, которые случаются сами. О намеренном вздохе читайте в статье про [[sigh|циклический вздох]].' } },
        print: { kind: 'story', sources: ['soroka'], related: ['nose', 'nostril'],
            en: { title: 'Could someone recognise you by your breath?',
                short: 'It seems so. The way you breathe over a whole day is almost as personal as a fingerprint.',
                tested: '97 people wore a small device that recorded the air flowing through each nostril for up to 24 hours.',
                found: 'A computer could tell from the recording alone who it was, with about 97% accuracy. The personal pattern stayed the same over time.',
                unknown: 'It takes a long recording, not a single breath. The patterns were also linked to mood and anxiety, but it isn’t known which causes which.' },
            he: { title: 'אפשר לזהות אתכם לפי הנשימה?',
                short: 'מתברר שכן. הדרך שבה אתם נושמים לאורך יום שלם אישית כמעט כמו טביעת אצבע.',
                tested: '97 אנשים לבשו מכשיר קטן שהקליט את זרימת האוויר בכל נחיר, עד 24 שעות.',
                found: 'מחשב ידע לומר רק לפי ההקלטה מי האדם, בדיוק של כ־97%. הדפוס האישי נשאר דומה גם לאורך זמן.',
                unknown: 'צריך הקלטה ארוכה, לא נשימה אחת. הדפוסים היו קשורים גם למצב רוח ולחרדה, אבל לא ידוע מה גורם למה.' },
            ru: { title: 'Можно ли узнать вас по дыханию?',
                short: 'Похоже, что да. То, как вы дышите в течение дня, почти так же индивидуально, как отпечаток пальца.',
                tested: '97 человек носили небольшое устройство, которое до 24 часов записывало поток воздуха в каждой ноздре.',
                found: 'Компьютер только по записи определял, кто это, с точностью около 97%. Личный рисунок дыхания сохранялся со временем.',
                unknown: 'Нужна долгая запись, а не один вдох. Рисунок был связан и с настроением, и с тревогой, но неизвестно, что на что влияет.' } },
        silence: { kind: 'story', sources: ['music'], related: ['mantra', 'calm'],
            en: { title: 'What happens in the body when the music stops?',
                short: 'It relaxes. In one experiment, the silence between pieces of music was more calming than the quiet before them.',
                tested: '24 people, half of them musicians, listened to six styles of music. At a random moment there were two minutes of silence.',
                found: 'Faster music raised the pulse, the blood pressure and the amount of air breathed. In the silence all three dropped, even below where they had started.',
                unknown: 'This was a small study of short moments. It didn’t test the sounds in this app.' },
            he: { title: 'מה קורה בגוף כשהמוזיקה נעצרת?',
                short: 'הוא נרגע. בניסוי אחד, השקט שבין קטעי המוזיקה הרגיע יותר מהשקט שלפניהם.',
                tested: '24 אנשים, חצי מהם מוזיקאים, הקשיבו לשישה סגנונות מוזיקה. ברגע אקראי היו שתי דקות של שקט.',
                found: 'מוזיקה מהירה העלתה את הדופק, את לחץ הדם ואת כמות האוויר שנושמים. בשקט שלושתם ירדו, אפילו מתחת לנקודת ההתחלה.',
                unknown: 'זה מחקר קטן על רגעים קצרים. הוא לא בדק את הצלילים שבאפליקציה הזו.' },
            ru: { title: 'Что происходит в теле, когда музыка замолкает?',
                short: 'Оно расслабляется. В одном эксперименте тишина между музыкальными отрывками успокаивала сильнее, чем тишина до них.',
                tested: '24 человека, половина из них музыканты, слушали музыку шести стилей. В случайный момент наступали две минуты тишины.',
                found: 'Быстрая музыка повышала пульс, давление и объём вдыхаемого воздуха. В тишине всё это снижалось, даже ниже исходного уровня.',
                unknown: 'Это небольшое исследование коротких моментов. Звуки этого приложения в нём не проверяли.' } },
        mantra: { kind: 'story', sources: ['mantra'], related: ['coherent', 'silence', 'calm'],
            en: { title: 'What do a prayer, a mantra and slow breathing share?',
                short: 'A rhythm. Reciting a prayer or a mantra can bring the breath to about six a minute, much like [[coherent|coherent breathing]].',
                tested: '23 healthy adults recited the Ave Maria in Latin or a yoga mantra, while their breathing and heartbeat were measured.',
                found: 'At six recitations a minute, the rhythms of the heart and the blood vessels became stronger and moved together.',
                unknown: 'It was a small study of the body’s rhythms. It didn’t test whether people became less anxious.' },
            he: { title: 'מה משותף לתפילה, למנטרה ולנשימה איטית?',
                short: 'הקצב. אמירה של תפילה או מנטרה יכולה להביא את הנשימה לכשש פעמים בדקה, בדומה ל[[coherent|נשימה קוהרנטית]].',
                tested: '23 מבוגרים בריאים אמרו את תפילת "אווה מריה" בלטינית או מנטרה מהיוגה, ובזמן הזה מדדו להם את הנשימה והדופק.',
                found: 'בקצב של שש פעמים בדקה, המקצבים של הלב וכלי הדם התחזקו ופעלו יחד.',
                unknown: 'זה מחקר קטן על מקצבים בגוף. הוא לא בדק אם אנשים נעשו פחות חרדים.' },
            ru: { title: 'Что общего у молитвы, мантры и медленного дыхания?',
                short: 'Ритм. Чтение молитвы или мантры может привести дыхание примерно к шести разам в минуту, почти как [[coherent|когерентное дыхание]].',
                tested: '23 здоровых взрослых читали «Аве Мария» на латыни или йогическую мантру, а учёные измеряли дыхание и пульс.',
                found: 'При шести повторениях в минуту ритмы сердца и сосудов усиливались и совпадали.',
                unknown: 'Это небольшое исследование ритмов тела. Оно не проверяло, стало ли меньше тревоги.' } },
        brain: { kind: 'story', sources: ['yackle'], related: ['calm', 'sighs', 'nose'],
            en: { title: 'Does the brain listen to your breath?',
                short: 'We usually think the brain tells the lungs what to do. In mice, a message also goes the other way: from the breathing centre to an area that keeps us alert.',
                tested: 'Researchers switched off about 175 cells in the breathing centre of mice.',
                found: 'The mice breathed as usual but became calmer, and spent less time in alert, active states.',
                unknown: 'Whether it works the same way in people. It is one possible clue to [[calm|why slow breathing calms us]].' },
            he: { title: 'המוח מקשיב לנשימה?',
                short: 'בדרך כלל חושבים שהמוח אומר לריאות מה לעשות. אצל עכברים יש מסר גם בכיוון ההפוך: ממרכז הנשימה אל אזור ששומר על ערנות.',
                tested: 'חוקרים השביתו כ־175 תאים במרכז הנשימה של עכברים.',
                found: 'העכברים נשמו כרגיל אבל נעשו רגועים יותר, ובילו פחות זמן במצבים ערניים ופעילים.',
                unknown: 'אם זה עובד כך גם אצל בני אדם. זה רמז אפשרי אחד לשאלה [[calm|למה נשימה איטית מרגיעה]].' },
            ru: { title: 'Слушает ли мозг ваше дыхание?',
                short: 'Обычно мы думаем, что мозг говорит лёгким, что делать. У мышей сигнал идёт и в обратную сторону: из дыхательного центра в область, которая поддерживает бодрость.',
                tested: 'Учёные отключили около 175 клеток в дыхательном центре мышей.',
                found: 'Мыши дышали как обычно, но стали спокойнее и меньше времени проводили в бодром, активном состоянии.',
                unknown: 'Работает ли это так же у людей. Это одна из возможных подсказок, [[calm|почему медленное дыхание успокаивает]].' } },

        // ---------- techniques ----------
        sigh: { kind: 'tech', level: 2, sources: ['balban'], related: ['sighs', 'calm', 'time'],
            en: { short: 'Five minutes a day of this breath improved people’s mood more than meditation did. It is promising, but it is one study.',
                tested: '108 people, most of them students, practised at home for 28 days, 5 minutes a day. Some did this breath, some other breathing exercises, and some meditation.',
                found: 'All the groups felt less anxious. Compared with meditation, the clearest improvement in mood was with this breath, and people also breathed more slowly in general.',
                unknown: 'Whether it works for everyone, whether one minute is enough, and how long it lasts.' },
            he: { short: 'חמש דקות ביום של הנשימה הזו שיפרו את מצב הרוח יותר ממדיטציה. זה מבטיח, אבל זה מחקר אחד.',
                tested: '108 אנשים, רובם סטודנטים, תרגלו בבית במשך 28 ימים, 5 דקות ביום. חלק עשו את הנשימה הזו, חלק תרגילי נשימה אחרים, וחלק מדיטציה.',
                found: 'כל הקבוצות הרגישו פחות חרדה. לעומת מדיטציה, השיפור הברור ביותר במצב הרוח היה עם הנשימה הזו, וגם קצב הנשימה הכללי ירד.',
                unknown: 'אם זה עובד לכולם, אם דקה אחת מספיקה, וכמה זמן זה נשאר.' },
            ru: { short: 'Пять минут такого дыхания в день улучшали настроение сильнее, чем медитация. Это многообещающе, но это одно исследование.',
                tested: '108 человек, в основном студенты, занимались дома 28 дней по 5 минут. Одни делали это дыхание, другие — иные дыхательные упражнения, третьи — медитацию.',
                found: 'Тревоги стало меньше во всех группах. По сравнению с медитацией настроение заметнее всего улучшалось с этим дыханием, и в целом люди стали дышать медленнее.',
                unknown: 'Помогает ли это всем, достаточно ли одной минуты и как долго держится эффект.' } },
        box: { kind: 'tech', level: 2, sources: ['balban'], related: ['sigh', 'safe', 'time'],
            en: { short: 'It is well known among athletes and rescue teams, but there is little research on it. In one study it improved mood.',
                tested: 'It was one of three breathing exercises in a study of 108 people, 5 minutes a day for 28 days.',
                found: 'People’s mood improved with it too. The clear advantage over meditation was in [[sigh|cyclic sighing]], with its long breath out.',
                unknown: 'Whether it really improves focus. That study didn’t test it.' },
            he: { short: 'היא מוכרת מאוד אצל ספורטאים וצוותי חירום, אבל יש עליה מעט מחקר. במחקר אחד היא שיפרה את מצב הרוח.',
                tested: 'היא הייתה אחד משלושה תרגילי נשימה במחקר של 108 אנשים, 5 דקות ביום במשך 28 ימים.',
                found: 'גם איתה מצב הרוח השתפר. היתרון הברור על מדיטציה היה ב[[sigh|אנחה מחזורית]], עם הנשיפה הארוכה.',
                unknown: 'אם היא באמת משפרת ריכוז. המחקר הזה לא בדק את זה.' },
            ru: { short: 'Его хорошо знают спортсмены и спасатели, но исследований о нём мало. В одном из них оно улучшило настроение.',
                tested: 'Это было одно из трёх дыхательных упражнений в исследовании со 108 участниками, 5 минут в день 28 дней.',
                found: 'С ним настроение тоже улучшалось. Явное преимущество перед медитацией было у [[sigh|циклического вздоха]] с его долгим выдохом.',
                unknown: 'Правда ли оно улучшает концентрацию. В этом исследовании это не проверяли.' } },
        coherent: { kind: 'tech', level: 3, sources: ['laborde', 'finchamTrial'], related: ['pace', 'calm', 'mantra'],
            en: { short: 'Slow breathing has been studied a lot, and its effect on the heart’s rhythm is clear. For mood, it did no better than an ordinary pace.',
                tested: 'A review of 223 studies looked at slow breathing and the heart. A separate trial with 400 people compared this pace with 12 breaths a minute.',
                found: 'Slow breathing makes the heartbeat vary more, a sign linked to rest. In the trial, both paces reduced stress equally.',
                unknown: 'What helps more: the exact pace, or simply stopping to breathe each day. See [[pace|Is there a perfect pace?]]' },
            he: { short: 'נשימה איטית נחקרה הרבה, וההשפעה שלה על קצב הלב ברורה. על מצב הרוח היא לא השפיעה יותר מקצב רגיל.',
                tested: 'סקירה של 223 מחקרים בדקה נשימה איטית ואת הלב. ניסוי נפרד עם 400 אנשים השווה את הקצב הזה ל־12 נשימות בדקה.',
                found: 'נשימה איטית גורמת לדופק להשתנות יותר, וזה סימן שקשור למנוחה. בניסוי, שני הקצבים הפחיתו לחץ באותה מידה.',
                unknown: 'מה עוזר יותר: הקצב המדויק, או פשוט העצירה היומית לנשום. עוד על זה: [[pace|יש קצב נשימה מושלם?]]' },
            ru: { short: 'Медленное дыхание изучали много, и его влияние на ритм сердца ясно. На настроение оно повлияло не сильнее обычного темпа.',
                tested: 'Обзор 223 исследований рассматривал медленное дыхание и сердце. Отдельное испытание с 400 участниками сравнило этот темп с 12 вдохами в минуту.',
                found: 'При медленном дыхании пульс меняется сильнее, и это признак, связанный с отдыхом. В испытании оба темпа снизили стресс одинаково.',
                unknown: 'Что помогает больше: точный темп или просто ежедневная пауза, чтобы подышать. Об этом: [[pace|Есть ли идеальный темп?]]' } },
        windDown: { kind: 'tech', level: 2, sources: ['vierra'], related: ['calm', 'safe', 'sigh'],
            en: { short: 'Right after practising, the pulse and blood pressure went down. Whether it helps you fall asleep hasn’t been tested here.',
                tested: '43 healthy young adults, some of them after a night of little sleep, did 4-7-8 breathing in three short sets.',
                found: 'In both groups the pulse and the upper blood pressure number were lower right afterwards.',
                unknown: 'Whether it helps with sleep itself, whether the effect lasts, and whether simply resting would have done the same.' },
            he: { short: 'מיד אחרי התרגול הדופק ולחץ הדם ירדו. אם היא עוזרת להירדם, זה לא נבדק במחקר הזה.',
                tested: '43 צעירים בריאים, חלקם אחרי לילה עם מעט שינה, עשו נשימת \u20664‑7‑8\u2069 בשלושה סבבים קצרים.',
                found: 'בשתי הקבוצות הדופק ולחץ הדם העליון היו נמוכים יותר מיד אחרי התרגול.',
                unknown: 'אם היא עוזרת לשינה עצמה, אם ההשפעה נשארת, ואם סתם מנוחה הייתה עושה אותו דבר.' },
            ru: { short: 'Сразу после практики пульс и давление снизились. Помогает ли оно заснуть, в этом исследовании не проверяли.',
                tested: '43 здоровых молодых человека, часть из них после почти бессонной ночи, выполнили дыхание 4‑7‑8 в три коротких подхода.',
                found: 'В обеих группах пульс и верхнее давление сразу после этого были ниже.',
                unknown: 'Помогает ли оно самому сну, держится ли эффект и не дал бы того же обычный отдых.' } },
        nostril: { kind: 'tech', level: 3, sources: ['nam', 'nostrilEeg'], related: ['nose', 'print', 'coherent'],
            en: { short: 'A classic yoga breath with quite a few studies. The clearest finding is a small drop in blood pressure, but many of the studies are weak.',
                tested: 'A 2024 review gathered 14 studies. Six of them, with 525 people, compared this breath with doing nothing or with a pretend exercise.',
                found: 'On average the upper blood pressure number dropped by about 7 points. The results of the studies differed a lot from each other.',
                unknown: 'Whether it clears the mind. Some studies found better memory, but a 2025 experiment found no difference in a memory test. It doesn’t replace treatment for blood pressure.' },
            he: { short: 'נשימה קלאסית מהיוגה, עם לא מעט מחקרים. הממצא הברור ביותר הוא ירידה קטנה בלחץ הדם, אבל הרבה מהמחקרים חלשים.',
                tested: 'סקירה מ־2024 אספה 14 מחקרים. שישה מהם, עם 525 אנשים, השוו את הנשימה הזו לאי־עשייה או לתרגיל דמה.',
                found: 'בממוצע לחץ הדם העליון ירד בכ־7 נקודות. התוצאות של המחקרים היו שונות מאוד זו מזו.',
                unknown: 'אם היא באמת מנקה את הראש. חלק מהמחקרים מצאו זיכרון טוב יותר, אבל בניסוי מ־2025 לא נמצא הבדל במבחן זיכרון. היא לא מחליפה טיפול בלחץ דם.' },
            ru: { short: 'Классическое дыхание из йоги, о котором есть немало исследований. Самый ясный результат — небольшое снижение давления, но многие исследования слабые.',
                tested: 'Обзор 2024 года собрал 14 исследований. Шесть из них, с 525 участниками, сравнили это дыхание с бездействием или мнимым упражнением.',
                found: 'В среднем верхнее давление снизилось примерно на 7 пунктов. Результаты исследований сильно различались.',
                unknown: 'Правда ли оно проясняет мысли. В некоторых исследованиях память улучшалась, но в эксперименте 2025 года разницы в тесте на память не нашли. Оно не заменяет лечение давления.' } },
        wake: { kind: 'tech', level: 1, sources: ['vandiest', 'telles'], related: ['sigh', 'calm', 'pace'],
            en: { short: 'In yoga, a long breath in and a short breath out is considered energising. The few studies there are haven’t shown that.',
                tested: 'Two small experiments, with 30 and 40 people, compared a long breath in with a long breath out.',
                found: 'In one, people felt more relaxed and more positive energy with a long breath out. In the other, people felt livelier, but the same happened without any breathing exercise.',
                unknown: 'Whether it wakes you up more than other breathing. Try it and see how it feels to you.' },
            he: { short: 'ביוגה, שאיפה ארוכה ונשיפה קצרה נחשבות מעוררות. המחקרים המעטים שיש לא הראו את זה.',
                tested: 'שני ניסויים קטנים, עם 30 ו־40 אנשים, השוו שאיפה ארוכה לנשיפה ארוכה.',
                found: 'באחד, אנשים הרגישו יותר רגועים ויותר אנרגיה חיובית דווקא עם נשיפה ארוכה. בשני, אנשים הרגישו ערניים יותר, אבל כך היה גם בלי שום תרגיל נשימה.',
                unknown: 'אם היא מעוררת יותר מנשימות אחרות. נסו ותראו איך זה מרגיש לכם.' },
            ru: { short: 'В йоге долгий вдох и короткий выдох считаются бодрящими. Немногие исследования этого не показали.',
                tested: 'Два небольших эксперимента, с 30 и 40 участниками, сравнили долгий вдох с долгим выдохом.',
                found: 'В одном люди чувствовали больше спокойствия и позитивной энергии как раз при долгом выдохе. В другом люди чувствовали себя бодрее, но так было и без всякого упражнения.',
                unknown: 'Бодрит ли оно сильнее другого дыхания. Попробуйте и посмотрите, что почувствуете.' } },
        // shown only to people the owner approved, like the technique itself
        wimhof: { kind: 'tech', level: 2, sources: ['kox', 'drowning'], related: ['safe', 'brain'],
            en: { short: 'In the laboratory, people trained in this method raised their adrenaline by themselves. It doesn’t show that breathing “strengthens the immune system”.',
                tested: '24 healthy volunteers. Half trained for 10 days in breathing, meditation and cold. Then everyone was given a substance that causes a short flu-like reaction, under supervision.',
                found: 'The trained group had much more adrenaline, less inflammation and milder symptoms.',
                unknown: 'How much was the breathing and how much the cold or the meditation. The study doesn’t show that it is safe to do alone. Never do it in or near water.' },
            he: { short: 'במעבדה, אנשים שהתאמנו בשיטה העלו בעצמם את האדרנלין. זה לא מראה שהנשימה "מחזקת את מערכת החיסון".',
                tested: '24 מתנדבים בריאים. חצי מהם התאמנו 10 ימים בנשימה, במדיטציה ובקור. אחר כך כולם קיבלו, בהשגחה, חומר שגורם לתגובה קצרה שדומה לשפעת.',
                found: 'לקבוצה שהתאמנה היה הרבה יותר אדרנלין, פחות דלקת ותסמינים קלים יותר.',
                unknown: 'כמה מזה הגיע מהנשימה וכמה מהקור או מהמדיטציה. המחקר לא מראה שבטוח לעשות את זה לבד. לעולם לא במים או לידם.' },
            ru: { short: 'В лаборатории люди, обученные этому методу, сами повышали уровень адреналина. Это не доказывает, что дыхание «укрепляет иммунитет».',
                tested: '24 здоровых добровольца. Половина 10 дней тренировалась в дыхании, медитации и холоде. Затем всем под наблюдением ввели вещество, вызывающее короткую реакцию, похожую на грипп.',
                found: 'У обученной группы было намного больше адреналина, меньше воспаления и слабее симптомы.',
                unknown: 'Что дало дыхание, а что холод или медитация. Исследование не показывает, что это безопасно делать одному. Никогда не делайте этого в воде или рядом с ней.' } }
    };

    const t = (key, vars) => I18n.t(key, vars);
    const words = a => a[I18n.lang] || a.en;
    // here techniques go by their professional name; the everyday name comes under it (see alsoCalled)
    const titleOf = id => (ARTICLES[id].kind === 'tech' ? Programs.text(id, 'pro') : words(ARTICLES[id]).title);

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    // three small dots, filled by how much research there is, and the same in words
    function levelMark(level) {
        const mark = el('span', 'learn-level');
        const dots = el('span', 'learn-dots');
        dots.setAttribute('aria-hidden', 'true');
        for (let i = 1; i <= 3; i++) dots.appendChild(el('i', i <= level ? 'on' : ''));
        mark.append(dots, el('span', '', t('research.level.' + level)));
        return mark;
    }

    // the name the technique has everywhere else in the app, beside its colour
    function alsoCalled(id) {
        const line = el('span', 'learn-also');
        const dot = el('span', 'tech-dot');
        dot.style.setProperty('--tech', Programs.TECHNIQUES[id].color);
        line.append(dot, el('span', '', Programs.text(id, 'name')));
        return line;
    }

    function link(id, text, go) {
        const b = el('button', 'learn-link', text);
        b.addEventListener('click', () => go(id));
        return b;
    }

    // Fills `node` with text, turning [[id|words]] into links. Articles this person may not see stay plain words.
    function fill(node, text, nav) {
        text.split(/(\[\[[^\]]+\]\])/).forEach(part => {
            const m = part.match(/^\[\[(\w+)\|(.+)\]\]$/);
            if (!m) node.append(part);
            else node.append(nav.allowed(m[1]) ? link(m[1], m[2], nav.go) : m[2]);
        });
        return node;
    }

    function renderHome(root, nav) {
        root.appendChild(el('p', 'research-note', t('research.note')));
        ['q', 'tech', 'story'].forEach(kind => {
            root.appendChild(el('h3', 'learn-heading', t('research.group.' + kind)));
            const list = el('div', 'preset-list learn-list');
            // techniques in the same order as in the techniques list
            const ids = kind === 'tech' ? Object.keys(Programs.TECHNIQUES).filter(id => ARTICLES[id])
                : Object.keys(ARTICLES).filter(id => ARTICLES[id].kind === kind);
            ids.filter(nav.allowed).forEach(id => {
                const row = el('button', 'preset');
                const text = el('div', 'preset-text');
                text.appendChild(el('div', 'preset-name', titleOf(id)));
                if (kind === 'tech') {
                    const under = el('div', 'learn-under');
                    under.appendChild(alsoCalled(id));
                    if (SHOW_LEVELS) under.appendChild(levelMark(ARTICLES[id].level));
                    text.appendChild(under);
                }
                row.appendChild(text);
                row.insertAdjacentHTML('beforeend', '<svg class="chev" width="20" height="20"><use href="#i-chevron"/></svg>');
                row.addEventListener('click', () => nav.go(id));
                list.appendChild(row);
            });
            root.appendChild(list);
            if (kind === 'tech' && SHOW_LEVELS) root.appendChild(el('p', 'research-note', t('research.levelNote')));
        });
    }

    function renderArticle(root, id, nav) {
        const a = ARTICLES[id], w = words(a);
        root.appendChild(el('h3', 'learn-title', titleOf(id)));
        if (a.kind === 'tech') {
            const under = el('div', 'learn-under');
            under.appendChild(alsoCalled(id));
            const yoga = Programs.text(id, 'yoga');
            if (yoga) under.appendChild(el('span', '', t('research.yoga', { name: yoga })));
            if (SHOW_LEVELS) under.appendChild(levelMark(a.level));
            root.appendChild(under);
        }
        root.appendChild(fill(el('p', 'learn-short'), w.short, nav));
        ['tested', 'found', 'unknown'].forEach(part => {
            const box = el('div', 'research-entry');
            box.appendChild(el('h4', '', t('research.' + part)));
            box.appendChild(fill(el('p'), w[part], nav));
            root.appendChild(box);
        });

        const more = el('details', 'how learn-sources');
        more.appendChild(el('summary', '', t('research.sources')));
        a.sources.forEach(s => {
            const [name, url] = SOURCES[s];
            const link = el('a', '', name);
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener';
            link.dir = 'ltr';
            more.appendChild(link);
        });
        root.appendChild(more);

        if (a.kind === 'tech') {
            const go = el('button', 'primary-btn learn-try', t('research.try'));
            go.addEventListener('click', () => nav.tryIt(id));
            root.appendChild(go);
        }

        root.appendChild(el('h3', 'learn-heading', t('research.related')));
        const chips = el('div', 'chip-row learn-related');
        a.related.filter(nav.allowed).forEach(r => {
            const b = el('button', 'chip', titleOf(r));
            b.addEventListener('click', () => nav.go(r));
            chips.appendChild(b);
        });
        const all = el('button', 'chip', t('research.all'));
        all.addEventListener('click', () => nav.go(null));
        chips.appendChild(all);
        root.appendChild(chips);
    }

    // id: an article, or null for the list. nav: { allowed(id), go(id), tryIt(techniqueId) }
    function render(root, id, nav) {
        root.innerHTML = '';
        if (id) renderArticle(root, id, nav);
        else renderHome(root, nav);
    }

    return { render, has: id => !!ARTICLES[id], ARTICLES, SOURCES };
})();
