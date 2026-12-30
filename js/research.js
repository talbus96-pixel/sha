// The "Learn" page: short articles about breathing, each resting on named studies, linked to each other and
// to the techniques. Menu → Learn, and "What does the research say?" on each technique's page.
//
// Kinds: q (a common question) · story (a surprising finding) · tech (one per technique; its id is the technique's).
// Every article has, in all three languages: title (not for tech: the technique's everyday name is used), short (the
// answer in a sentence or two), tested, found, and, only when it is of real use (safety), note. [[id]] inside a text links to a technique's
// article, always by its current name; [[id|words]] links to any other article.
// The page is there to encourage: no general doubts. But write only what the source itself says, and never claim an
// effect it didn't find. sources point to SOURCES below.
//
// level (tech only): how much research there is, not how well it works: 3 many studies · 2 early studies · 1 yoga tradition.
const Research = (() => {
    // The "how much research" labels were tried and turned off. Set to true to bring them back.
    const SHOW_LEVELS = false;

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
        cleveland: ['Cleveland Clinic, How To Do the 4-7-8 Breathing Exercise, 2022', 'https://health.clevelandclinic.org/4-7-8-breathing'],
        bedtime: ['Eide et al., Sleep Medicine Reviews, 2026', doi('10.1016/j.smrv.2026.102284')],
        evening: ['Laborde et al., Journal of Clinical Medicine, 2019', doi('10.3390/jcm8020193')],
        nam: ['Nam et al., Complementary Medicine Research, 2024', doi('10.1159/000539707')],
        telles: ['Telles et al., International Journal of Yoga, 2023', doi('10.4103/ijoy.ijoy_53_23')],
        kox: ['Kox et al., PNAS, 2014', doi('10.1073/pnas.1322174111')]
    };

    const ARTICLES = {
        // ---------- questions ----------
        calm: { kind: 'q', sources: ['laborde', 'vandiest'], related: ['pace', 'brain', 'coherent'],
            en: { title: 'Why does slow breathing calm us?',
                short: 'When you breathe slowly, your heartbeat speeds up and slows down more, along with your breath. That is a common sign that the part of the nervous system that helps the body rest is more active.',
                tested: 'A large 2022 review brought together 223 studies of slow breathing and what it does to the heart.',
                found: 'The heartbeat varied more during the practice, right after it, and also after a longer period of practising. In a small separate experiment, people felt more relaxed when the breath out was longer than the breath in, as in the exercise [[sigh]].' },
            he: { title: 'למה נשימה איטית מרגיעה?',
                short: 'כשנושמים לאט, הדופק עולה ויורד יותר, יחד עם הנשימה. זה סימן מקובל לכך שהחלק במערכת העצבים שעוזר לגוף לנוח פעיל יותר.',
                tested: 'סקירה גדולה מ־2022 איחדה 223 מחקרים על נשימה איטית ועל מה שהיא עושה ללב.',
                found: 'הדופק השתנה יותר בזמן התרגול, מיד אחריו, וגם אחרי תקופה של תרגול. בניסוי קטן אחר אנשים הרגישו רגועים יותר כשהנשיפה הייתה ארוכה מהשאיפה, כמו בתרגיל [[sigh]].' },
            ru: { title: 'Почему медленное дыхание успокаивает?',
                short: 'Когда вы дышите медленно, пульс сильнее ускоряется и замедляется вместе с дыханием. Это известный признак того, что активнее работает часть нервной системы, помогающая телу отдыхать.',
                tested: 'Большой обзор 2022 года объединил 223 исследования медленного дыхания и его влияния на сердце.',
                found: 'Пульс менялся сильнее во время практики, сразу после неё и после более долгого периода занятий. В другом небольшом эксперименте люди чувствовали себя спокойнее, когда выдох был длиннее вдоха, как в упражнении [[sigh]].' } },
        stress: { kind: 'q', sources: ['finchamMeta'], related: ['time', 'pace', 'sigh'],
            en: { title: 'Do breathing exercises really reduce stress?',
                short: 'Yes. On average, people who did breathing exercises felt less stressed.',
                tested: 'Researchers combined 12 trials with 785 adults. Some people did breathing exercises and others didn’t.',
                found: 'Those who did breathing exercises reported less stress. The difference was small to medium. Similar results were seen for anxiety and low mood.' },
            he: { title: 'תרגילי נשימה באמת מפחיתים לחץ?',
                short: 'כן. בממוצע, מי שעשו תרגילי נשימה הרגישו פחות לחוצים.',
                tested: 'חוקרים איחדו 12 ניסויים עם 785 מבוגרים. חלק מהאנשים עשו תרגילי נשימה וחלק לא.',
                found: 'מי שעשו תרגילי נשימה דיווחו על פחות לחץ. ההבדל היה קטן עד בינוני. תוצאות דומות נמצאו גם בחרדה ובמצב רוח ירוד.' },
            ru: { title: 'Дыхательные упражнения правда снижают стресс?',
                short: 'Да. В среднем те, кто делал дыхательные упражнения, чувствовали меньше стресса.',
                tested: 'Учёные объединили 12 испытаний с участием 785 взрослых. Одни делали дыхательные упражнения, другие нет.',
                found: 'Те, кто делал упражнения, сообщали о меньшем стрессе. Разница была от небольшой до средней. Похожие результаты были для тревоги и подавленности.' } },
        pace: { kind: 'q', sources: ['finchamTrial'], related: ['coherent', 'calm', 'time'],
            en: { title: 'Is there a perfect breathing pace?',
                short: 'The best pace is the one that feels comfortable to you. In a large trial, people felt less stressed with a slow pace and with an ordinary one.',
                tested: '400 people breathed with guidance for about 10 minutes a day, for four weeks. Half breathed about 5.5 times a minute, half 12 times a minute.',
                found: 'After a month, both groups felt less stressed, by the same amount. So feel free to choose the pace you enjoy, and simply practise.' },
            he: { title: 'יש קצב נשימה מושלם?',
                short: 'הקצב הטוב ביותר הוא זה שנוח לכם. בניסוי גדול אנשים הרגישו פחות לחוצים גם בקצב איטי וגם בקצב רגיל.',
                tested: '400 אנשים נשמו עם הדרכה בערך 10 דקות ביום, במשך ארבעה שבועות. חצי נשמו בערך 5.5 פעמים בדקה, וחצי 12 פעמים בדקה.',
                found: 'אחרי חודש שתי הקבוצות הרגישו פחות לחוצות, ובאותה מידה. אז אפשר לבחור בשקט את הקצב שנעים לכם, ופשוט לתרגל.' },
            ru: { title: 'Есть ли идеальный темп дыхания?',
                short: 'Лучший темп — тот, который вам удобен. В большом испытании люди чувствовали меньше стресса и при медленном темпе, и при обычном.',
                tested: '400 человек дышали по подсказкам около 10 минут в день четыре недели. Половина делала около 5,5 вдохов в минуту, половина — 12.',
                found: 'Через месяц обе группы чувствовали меньше стресса, причём одинаково. Так что спокойно выбирайте приятный вам темп и просто занимайтесь.' } },
        time: { kind: 'q', sources: ['balban', 'finchamTrial'], related: ['stress', 'sigh', 'pace'],
            en: { title: 'How long do I need to practise?',
                short: 'Five minutes a day is a great start. Two studies we rely on used 5 to 10 minutes a day, for about a month.',
                tested: 'In one, people practised 5 minutes a day for 28 days. In the other, about 10 minutes a day for four weeks.',
                found: 'In both, people felt better by the end. In the first study they practised on about 20 of the 28 days on average, so missing a day is fine.' },
            he: { title: 'כמה זמן צריך לתרגל?',
                short: '5 דקות ביום הן התחלה מצוינת. בשני מחקרים שאנחנו נשענים עליהם תרגלו 5 עד 10 דקות ביום, במשך כחודש.',
                tested: 'באחד תרגלו 5 דקות ביום במשך 28 ימים. בשני, בערך 10 דקות ביום במשך ארבעה שבועות.',
                found: 'בשניהם אנשים הרגישו טוב יותר בסוף. במחקר הראשון תרגלו בממוצע בערך 20 ימים מתוך 28, אז לא נורא לפספס יום.' },
            ru: { title: 'Сколько нужно заниматься?',
                short: 'Пять минут в день — отличное начало. В двух исследованиях, на которые мы опираемся, занимались по 5–10 минут в день около месяца.',
                tested: 'В одном занимались 5 минут в день 28 дней. В другом — около 10 минут в день четыре недели.',
                found: 'В обоих к концу люди чувствовали себя лучше. В первом они занимались в среднем около 20 дней из 28, так что пропустить день не страшно.' } },
        sleep: { kind: 'q', sources: ['bedtime', 'evening', 'cleveland'], related: ['coherent', 'sigh', 'windDown'],
            en: { title: 'Which breath suits bedtime?',
                short: 'There are several, so pick the one you enjoy. [[coherent]] is slow and even, and in [[sigh]] the breath out is long. You can stay with either for as long as you like. [[windDown]] is a short exercise with a long hold: about four rounds, and that’s it.',
                tested: 'A 2026 review gathered 9 studies of slow breathing before bed: up to 10 breaths a minute, 457 people in all. In a 2019 study, young adults breathed about 6 times a minute for 15 minutes before sleep, every evening for 30 days. Others spent that time on social media.',
                found: 'In the review, people reported sleeping longer and better. Sleep measured with devices didn’t give a clear answer yet. In the 2019 study too, those who breathed slowly rated their sleep better after the 30 days than before, and those on social media didn’t. That slow, steady rhythm is the closest to [[coherent]].' },
            he: { title: 'איזו נשימה מתאימה לפני השינה?',
                short: 'יש כמה, אז בחרו את זו שנעימה לכם. [[coherent]] היא נשימה איטית ושווה, [[sigh]] היא נשימה עם נשיפה ארוכה, ובשתיהן אפשר להמשיך כמה שרוצים. [[windDown]] הוא תרגיל קצר עם עצירה ארוכה: בערך ארבעה סבבים, וזהו.',
                tested: 'סקירה מ־2026 אספה 9 מחקרים על נשימה איטית לפני השינה: עד 10 נשימות בדקה, 457 אנשים בסך הכול. במחקר מ־2019 צעירים נשמו בערך 6 פעמים בדקה, 15 דקות לפני השינה, בכל ערב במשך 30 יום. אחרים היו בזמן הזה ברשתות חברתיות.',
                found: 'בסקירה, אנשים דיווחו שהם ישנים יותר זמן וטוב יותר. במדידות של השינה במכשירים עוד אין תשובה ברורה. גם במחקר מ־2019, מי שנשמו לאט דירגו את השינה שלהם אחרי 30 הימים טוב יותר מלפני כן, ומי שהיו ברשתות לא. הקצב האיטי והקבוע הזה הכי קרוב ל־[[coherent]].' },
            ru: { title: 'Какое дыхание подходит перед сном?',
                short: 'Их несколько, выбирайте то, что вам приятно. [[coherent]] — медленное и ровное дыхание, а в [[sigh]] выдох долгий. Оба можно продолжать сколько захочется. [[windDown]] — короткое упражнение с долгой задержкой: около четырёх раундов, и всё.',
                tested: 'Обзор 2026 года собрал 9 исследований медленного дыхания перед сном: до 10 вдохов в минуту, всего 457 человек. В исследовании 2019 года молодые люди дышали около 6 раз в минуту по 15 минут перед сном, каждый вечер в течение 30 дней. Другие проводили это время в соцсетях.',
                found: 'В обзоре люди сообщали, что спят дольше и лучше. Измерения сна приборами пока не дают ясного ответа. И в исследовании 2019 года те, кто дышал медленно, оценили свой сон после 30 дней лучше, чем до них, а те, кто был в соцсетях, — нет. Этот медленный ровный ритм ближе всего к [[coherent]].' } },
        nose: { kind: 'q', sources: ['zelano'], related: ['nostril', 'brain'],
            en: { title: 'Nose or mouth?',
                short: 'Breathing in through the nose sets a rhythm in parts of the brain linked to emotion and memory. Breathing out through the mouth is fine too.',
                tested: 'Researchers recorded activity inside the brains of people with epilepsy who already had electrodes in place, and gave healthy people short tests of faces and memory.',
                found: 'Areas linked to smell, emotion and memory moved in step with the breath through the nose. People recognised fearful faces faster while breathing in through the nose, and remembered better.' },
            he: { title: 'האף או הפה?',
                short: 'נשימה דרך האף יוצרת קצב באזורים במוח שקשורים לרגש ולזיכרון. גם לנשוף דרך הפה זה בסדר גמור.',
                tested: 'חוקרים מדדו פעילות בתוך המוח של אנשים עם אפילפסיה, שכבר היו להם אלקטרודות, ונתנו לאנשים בריאים מבחנים קצרים של פרצופים וזיכרון.',
                found: 'אזורים שקשורים לריח, לרגש ולזיכרון פעלו בקצב של הנשימה דרך האף. בזמן שאיפה דרך האף אנשים זיהו מהר יותר פרצופים מפוחדים, וגם זכרו טוב יותר.' },
            ru: { title: 'Нос или рот?',
                short: 'Дыхание через нос задаёт ритм в областях мозга, связанных с эмоциями и памятью. Выдыхать через рот тоже совершенно нормально.',
                tested: 'Учёные записали активность внутри мозга людей с эпилепсией, у которых уже стояли электроды, и дали здоровым людям короткие тесты на лица и память.',
                found: 'Области, связанные с запахом, эмоциями и памятью, работали в такт дыханию через нос. На вдохе через нос люди быстрее узнавали испуганные лица и лучше запоминали.' } },
        safe: { kind: 'q', sources: ['laborde', 'cramer', 'drowning'], related: ['box', 'windDown', 'coherent'],
            en: { title: 'Who should be careful?',
                short: 'Slow, comfortable breathing is considered safe for most people. Holding the breath and fast or forceful breathing need care.',
                tested: 'One review collected reports of people harmed while doing yoga. Another report looked at drownings linked to holding the breath under water.',
                found: 'The advice for beginners is to avoid forceful breathing. Never practise in water or while driving. If you are pregnant, or have a breathing or heart condition or high blood pressure, choose a technique without holds, such as [[coherent]].',
                note: 'If you have a medical condition, ask your doctor first. If something feels wrong, stop and breathe normally.' },
            he: { title: 'מי צריך להיזהר?',
                short: 'נשימה איטית ונוחה נחשבת בטוחה לרוב האנשים. עצירות נשימה ונשימה מהירה או מאומצת דורשות זהירות.',
                tested: 'סקירה אחת אספה דיווחים על אנשים שנפגעו בזמן יוגה. דוח אחר בדק מקרי טביעה שקשורים לעצירת נשימה מתחת למים.',
                found: 'ההמלצה למתחילים היא להימנע מנשימה מאומצת. לעולם אל תתרגלו במים או בזמן נהיגה. בהיריון, או אם יש לכם בעיית נשימה או לב או לחץ דם גבוה, בחרו טכניקה בלי עצירות, כמו [[coherent]].',
                note: 'אם יש לכם מצב רפואי, שאלו קודם רופא. אם משהו לא מרגיש טוב, הפסיקו וחזרו לנשום כרגיל.' },
            ru: { title: 'Кому стоит быть осторожнее?',
                short: 'Медленное удобное дыхание считается безопасным для большинства людей. Задержки, быстрое или усиленное дыхание требуют осторожности.',
                tested: 'Один обзор собрал сообщения о людях, пострадавших во время йоги. Другой отчёт изучил случаи утопления, связанные с задержкой дыхания под водой.',
                found: 'Новичкам советуют избегать усиленного дыхания. Никогда не занимайтесь в воде или за рулём. При беременности, проблемах с дыханием или сердцем и высоком давлении выберите технику без задержек, например [[coherent]].',
                note: 'Если у вас есть заболевание, сначала спросите врача. Если что-то не так, остановитесь и дышите как обычно.' } },

        // ---------- stories ----------
        sighs: { kind: 'story', sources: ['li'], related: ['sigh', 'brain'],
            en: { title: 'Why do we sigh when nobody’s listening?',
                short: 'Even on a perfectly ordinary day, your lungs have a reason to sigh. Every few minutes we take a deeper breath without noticing, and it reopens tiny air sacs that have closed.',
                tested: 'Researchers looked in the brains of mice for what turns an ordinary breath into a sigh.',
                found: 'A small group of cells in the breathing centre does it. When its signals were blocked, the mice stopped sighing but kept breathing. To sigh on purpose, try [[sigh]].' },
            he: { title: 'למה אנחנו נאנחים גם כשאף אחד לא שומע?',
                short: 'גם ביום הכי רגיל, לריאות שלכם יש סיבה להיאנח. כל כמה דקות אנחנו לוקחים נשימה עמוקה יותר בלי לשים לב, והיא פותחת מחדש שקיקי אוויר זעירים שנסגרו.',
                tested: 'חוקרים חיפשו במוח של עכברים מה הופך נשימה רגילה לאנחה.',
                found: 'קבוצה קטנה של תאים במרכז הנשימה עושה את זה. כשחסמו את האותות שלה, העכברים הפסיקו להיאנח אבל המשיכו לנשום. רוצים להיאנח בכוונה? נסו את [[sigh]].' },
            ru: { title: 'Почему мы вздыхаем, даже когда никто не слышит?',
                short: 'Даже в самый обычный день у ваших лёгких есть причина вздохнуть. Каждые несколько минут мы незаметно делаем более глубокий вдох, и он снова открывает крошечные воздушные мешочки, которые закрылись.',
                tested: 'Учёные искали в мозге мышей то, что превращает обычный вдох во вздох.',
                found: 'Это делает небольшая группа клеток в дыхательном центре. Когда её сигналы заблокировали, мыши перестали вздыхать, но продолжали дышать. Хотите вздохнуть намеренно? Попробуйте [[sigh]].' } },
        print: { kind: 'story', sources: ['soroka'], related: ['nose', 'nostril'],
            en: { title: 'Could someone recognise you by your breath?',
                short: 'It seems so. The way you breathe over a whole day is almost as personal as a fingerprint.',
                tested: '97 people wore a small device that recorded the air flowing through each nostril for up to 24 hours.',
                found: 'A computer could tell from the recording alone who it was, with about 97% accuracy. The personal pattern stayed the same over time.' },
            he: { title: 'אפשר לזהות אתכם לפי הנשימה?',
                short: 'מתברר שכן. הדרך שבה אתם נושמים לאורך יום שלם אישית כמעט כמו טביעת אצבע.',
                tested: '97 אנשים לבשו מכשיר קטן שהקליט את זרימת האוויר בכל נחיר, עד 24 שעות.',
                found: 'מחשב ידע לומר רק לפי ההקלטה מי האדם, בדיוק של כ־97%. הדפוס האישי נשאר דומה גם לאורך זמן.' },
            ru: { title: 'Можно ли узнать вас по дыханию?',
                short: 'Похоже, что да. То, как вы дышите в течение дня, почти так же индивидуально, как отпечаток пальца.',
                tested: '97 человек носили небольшое устройство, которое до 24 часов записывало поток воздуха в каждой ноздре.',
                found: 'Компьютер только по записи определял, кто это, с точностью около 97%. Личный рисунок дыхания сохранялся со временем.' } },
        silence: { kind: 'story', sources: ['music'], related: ['mantra', 'calm'],
            en: { title: 'What happens in the body when the music stops?',
                short: 'It relaxes. In one experiment, the silence between pieces of music was more calming than the quiet before them.',
                tested: '24 people, half of them musicians, listened to six styles of music. At a random moment there were two minutes of silence.',
                found: 'Faster music raised the pulse, the blood pressure and the amount of air breathed. In the silence all three dropped, even below where they had started.' },
            he: { title: 'מה קורה בגוף כשהמוזיקה נעצרת?',
                short: 'הוא נרגע. בניסוי אחד, השקט שבין קטעי המוזיקה הרגיע יותר מהשקט שלפניהם.',
                tested: '24 אנשים, חצי מהם מוזיקאים, הקשיבו לשישה סגנונות מוזיקה. ברגע אקראי היו שתי דקות של שקט.',
                found: 'מוזיקה מהירה העלתה את הדופק, את לחץ הדם ואת כמות האוויר שנושמים. בשקט שלושתם ירדו, אפילו מתחת לנקודת ההתחלה.' },
            ru: { title: 'Что происходит в теле, когда музыка замолкает?',
                short: 'Оно расслабляется. В одном эксперименте тишина между музыкальными отрывками успокаивала сильнее, чем тишина до них.',
                tested: '24 человека, половина из них музыканты, слушали музыку шести стилей. В случайный момент наступали две минуты тишины.',
                found: 'Быстрая музыка повышала пульс, давление и объём вдыхаемого воздуха. В тишине всё это снижалось, даже ниже исходного уровня.' } },
        mantra: { kind: 'story', sources: ['mantra'], related: ['coherent', 'silence', 'calm'],
            en: { title: 'What do a prayer, a mantra and slow breathing share?',
                short: 'A rhythm. Reciting a prayer or a mantra can bring the breath to about six a minute, much like the exercise [[coherent]].',
                tested: '23 healthy adults recited the Ave Maria in Latin or a yoga mantra, while their breathing and heartbeat were measured.',
                found: 'At six recitations a minute, the rhythms of the heart and the blood vessels became stronger and moved together.' },
            he: { title: 'מה משותף לתפילה, למנטרה ולנשימה איטית?',
                short: 'הקצב. אמירה של תפילה או מנטרה יכולה להביא את הנשימה לכשש פעמים בדקה, בדומה לתרגיל [[coherent]].',
                tested: '23 מבוגרים בריאים אמרו את תפילת "אווה מריה" בלטינית או מנטרה מהיוגה, ובזמן הזה מדדו להם את הנשימה והדופק.',
                found: 'בקצב של שש פעמים בדקה, המקצבים של הלב וכלי הדם התחזקו ופעלו יחד.' },
            ru: { title: 'Что общего у молитвы, мантры и медленного дыхания?',
                short: 'Ритм. Чтение молитвы или мантры может привести дыхание примерно к шести разам в минуту, почти как в упражнении [[coherent]].',
                tested: '23 здоровых взрослых читали «Аве Мария» на латыни или йогическую мантру, а учёные измеряли дыхание и пульс.',
                found: 'При шести повторениях в минуту ритмы сердца и сосудов усиливались и совпадали.' } },
        brain: { kind: 'story', sources: ['yackle'], related: ['calm', 'sighs', 'nose'],
            en: { title: 'Does the brain listen to your breath?',
                short: 'We usually think the brain tells the lungs what to do. In mice, a message also goes the other way: from the breathing centre to an area that keeps us alert.',
                tested: 'Researchers switched off about 175 cells in the breathing centre of mice.',
                found: 'The mice breathed as usual but became calmer, and spent less time in alert, active states. It is a fascinating clue to [[calm|why slow breathing calms us]].' },
            he: { title: 'המוח מקשיב לנשימה?',
                short: 'בדרך כלל חושבים שהמוח אומר לריאות מה לעשות. אצל עכברים יש מסר גם בכיוון ההפוך: ממרכז הנשימה אל אזור ששומר על ערנות.',
                tested: 'חוקרים השביתו כ־175 תאים במרכז הנשימה של עכברים.',
                found: 'העכברים נשמו כרגיל אבל נעשו רגועים יותר, ובילו פחות זמן במצבים ערניים ופעילים. זה רמז מרתק לשאלה [[calm|למה נשימה איטית מרגיעה]].' },
            ru: { title: 'Слушает ли мозг ваше дыхание?',
                short: 'Обычно мы думаем, что мозг говорит лёгким, что делать. У мышей сигнал идёт и в обратную сторону: из дыхательного центра в область, которая поддерживает бодрость.',
                tested: 'Учёные отключили около 175 клеток в дыхательном центре мышей.',
                found: 'Мыши дышали как обычно, но стали спокойнее и меньше времени проводили в бодром, активном состоянии. Это увлекательная подсказка, [[calm|почему медленное дыхание успокаивает]].' } },

        // ---------- techniques ----------
        sigh: { kind: 'tech', level: 2, sources: ['balban'], related: ['sighs', 'calm', 'time'],
            en: { short: 'In a month-long study, five minutes a day of this breath improved people’s mood more than meditation did.',
                tested: '108 people, most of them students, practised at home for 28 days, 5 minutes a day. Some did this breath, some other breathing exercises, and some meditation.',
                found: 'All the groups felt less anxious. Compared with meditation, the clearest improvement in mood was with this breath, and people also breathed more slowly in general.' },
            he: { short: 'במחקר של חודש, חמש דקות ביום של הנשימה הזו שיפרו את מצב הרוח יותר ממדיטציה.',
                tested: '108 אנשים, רובם סטודנטים, תרגלו בבית במשך 28 ימים, 5 דקות ביום. חלק עשו את הנשימה הזו, חלק תרגילי נשימה אחרים, וחלק מדיטציה.',
                found: 'כל הקבוצות הרגישו פחות חרדה. לעומת מדיטציה, השיפור הברור ביותר במצב הרוח היה עם הנשימה הזו, וגם קצב הנשימה הכללי ירד.' },
            ru: { short: 'В исследовании длиной в месяц пять минут такого дыхания в день улучшали настроение сильнее, чем медитация.',
                tested: '108 человек, в основном студенты, занимались дома 28 дней по 5 минут. Одни делали это дыхание, другие — иные дыхательные упражнения, третьи — медитацию.',
                found: 'Тревоги стало меньше во всех группах. По сравнению с медитацией настроение заметнее всего улучшалось с этим дыханием, и в целом люди стали дышать медленнее.' } },
        box: { kind: 'tech', level: 2, sources: ['balban'], related: ['sigh', 'safe', 'time'],
            en: { short: 'Athletes and rescue teams use it to stay calm under pressure. In a study, people’s mood improved with it.',
                tested: 'It was one of three breathing exercises in a study of 108 people, 5 minutes a day for 28 days.',
                found: 'People were in a better mood after practising, and all the groups felt less anxious.' },
            he: { short: 'ספורטאים וצוותי חירום משתמשים בה כדי להישאר רגועים תחת לחץ. במחקר, מצב הרוח של מי שתרגלו אותה השתפר.',
                tested: 'היא הייתה אחד משלושה תרגילי נשימה במחקר של 108 אנשים, 5 דקות ביום במשך 28 ימים.',
                found: 'אחרי התרגול אנשים היו במצב רוח טוב יותר, וכל הקבוצות הרגישו פחות חרדה.' },
            ru: { short: 'Спортсмены и спасатели используют его, чтобы сохранять спокойствие под давлением. В исследовании у тех, кто его практиковал, улучшилось настроение.',
                tested: 'Это было одно из трёх дыхательных упражнений в исследовании со 108 участниками, 5 минут в день 28 дней.',
                found: 'После практики настроение у людей было лучше, и тревоги стало меньше во всех группах.' } },
        coherent: { kind: 'tech', level: 3, sources: ['laborde', 'finchamTrial'], related: ['sleep', 'pace', 'calm', 'mantra'],
            en: { short: 'Slow breathing has been studied a great deal, and its effect on the heart’s rhythm is clear.',
                tested: 'A review of 223 studies looked at slow breathing and the heart. A separate trial with 400 people compared this pace with 12 breaths a minute.',
                found: 'Slow breathing makes the heartbeat vary more, a sign linked to rest. In the trial, people felt less stressed after a month, at both paces. See [[pace|Is there a perfect breathing pace?]]' },
            he: { short: 'נשימה איטית נחקרה הרבה מאוד, וההשפעה שלה על קצב הלב ברורה.',
                tested: 'סקירה של 223 מחקרים בדקה נשימה איטית ואת הלב. ניסוי נפרד עם 400 אנשים השווה את הקצב הזה ל־12 נשימות בדקה.',
                found: 'נשימה איטית גורמת לדופק להשתנות יותר, וזה סימן שקשור למנוחה. בניסוי, אחרי חודש אנשים הרגישו פחות לחוצים בשני הקצבים. עוד על זה: [[pace|יש קצב נשימה מושלם?]]' },
            ru: { short: 'Медленное дыхание изучали очень много, и его влияние на ритм сердца ясно.',
                tested: 'Обзор 223 исследований рассматривал медленное дыхание и сердце. Отдельное испытание с 400 участниками сравнило этот темп с 12 вдохами в минуту.',
                found: 'При медленном дыхании пульс меняется сильнее, и это признак, связанный с отдыхом. В испытании через месяц люди чувствовали меньше стресса при обоих темпах. Об этом: [[pace|Есть ли идеальный темп дыхания?]]' } },
        windDown: { kind: 'tech', level: 2, sources: ['vierra', 'cleveland'], related: ['sleep', 'safe', 'coherent'],
            en: { short: 'In a small study, the pulse and blood pressure were a little lower right after practising.',
                tested: '43 healthy young adults, about half of them regularly short of sleep (under 7 hours a night), did 4-7-8 breathing: three sets of six rounds, with a minute of normal breathing between them.',
                found: 'In both groups the pulse and the upper blood pressure number were lower right afterwards. It is a short exercise: Cleveland Clinic’s guide does four rounds in a row, and so does Sha. To go on for longer, see [[sleep|Which breath suits bedtime?]]' },
            he: { short: 'במחקר קטן, מיד אחרי התרגול הדופק ולחץ הדם היו קצת נמוכים יותר.',
                tested: '43 צעירים בריאים, בערך חצי מהם ישנים דרך קבע פחות מ־7 שעות בלילה, עשו נשימת \u20664‑7‑8\u2069: שלוש פעמים שישה סבבים, עם דקה של נשימה רגילה ביניהן.',
                found: 'בשתי הקבוצות הדופק ולחץ הדם העליון היו נמוכים יותר מיד אחרי התרגול. זה תרגיל קצר: במדריך של קליבלנד קליניק עושים ארבעה סבבים ברצף, וכך גם בשָׁה. רוצים להמשיך? כתבנו על זה כאן: [[sleep|איזו נשימה מתאימה לפני השינה?]]' },
            ru: { short: 'В небольшом исследовании сразу после практики пульс и давление были немного ниже.',
                tested: '43 здоровых молодых человека, около половины из них постоянно недосыпали (меньше 7 часов за ночь), выполнили дыхание 4‑7‑8: три подхода по шесть раундов, с минутой обычного дыхания между ними.',
                found: 'В обеих группах пульс и верхнее давление сразу после этого были ниже. Это короткое упражнение: в руководстве Cleveland Clinic делают четыре раунда подряд, и в «Ша» тоже. Если хочется продолжить, об этом здесь: [[sleep|Какое дыхание подходит перед сном?]]' } },
        nostril: { kind: 'tech', level: 3, sources: ['nam'], related: ['nose', 'print', 'coherent'],
            en: { short: 'A classic yoga breath with quite a few studies behind it. The clearest finding is lower blood pressure.',
                tested: 'A 2024 review gathered 14 studies. Six of them, with 525 people, compared this breath with doing nothing or with a pretend exercise.',
                found: 'On average the upper blood pressure number dropped by about 7 points.',
                note: 'It doesn’t replace treatment for high blood pressure.' },
            he: { short: 'נשימה קלאסית מהיוגה, עם לא מעט מחקרים מאחוריה. הממצא הברור ביותר הוא ירידה בלחץ הדם.',
                tested: 'סקירה מ־2024 אספה 14 מחקרים. שישה מהם, עם 525 אנשים, השוו את הנשימה הזו לאי־עשייה או לתרגיל דמה.',
                found: 'בממוצע לחץ הדם העליון ירד בכ־7 נקודות.',
                note: 'היא לא מחליפה טיפול בלחץ דם גבוה.' },
            ru: { short: 'Классическое дыхание из йоги, о котором есть немало исследований. Самый ясный результат — снижение давления.',
                tested: 'Обзор 2024 года собрал 14 исследований. Шесть из них, с 525 участниками, сравнили это дыхание с бездействием или мнимым упражнением.',
                found: 'В среднем верхнее давление снизилось примерно на 7 пунктов.',
                note: 'Оно не заменяет лечение высокого давления.' } },
        wake: { kind: 'tech', level: 1, sources: ['vandiest', 'telles'], related: ['sigh', 'calm', 'pace'],
            en: { short: 'In yoga, a long breath in and a short breath out is considered energising.',
                tested: 'Two small experiments, with 30 and 40 people, compared a long breath in with a long breath out.',
                found: 'In the larger one, people felt livelier and less anxious afterwards, whichever rhythm they used. In the other, a long breath out was the more relaxing one. So choose by how you want to feel: to calm down, try [[sigh]].' },
            he: { short: 'ביוגה, שאיפה ארוכה ונשיפה קצרה נחשבות מעוררות.',
                tested: 'שני ניסויים קטנים, עם 30 ו־40 אנשים, השוו שאיפה ארוכה לנשיפה ארוכה.',
                found: 'בגדול מביניהם אנשים הרגישו אחר כך ערניים יותר ופחות חרדים, בכל קצב שבדקו. בשני, נשיפה ארוכה הייתה המרגיעה יותר. אז בחרו לפי מה שאתם צריכים: כדי להירגע, נסו את [[sigh]].' },
            ru: { short: 'В йоге долгий вдох и короткий выдох считаются бодрящими.',
                tested: 'Два небольших эксперимента, с 30 и 40 участниками, сравнили долгий вдох с долгим выдохом.',
                found: 'В большем из них люди потом чувствовали себя бодрее и спокойнее при любом ритме. В другом долгий выдох расслаблял сильнее. Выбирайте по тому, что вам нужно: чтобы успокоиться, попробуйте [[sigh]].' } },
        // shown only to people the owner approved, like the technique itself
        wimhof: { kind: 'tech', level: 2, sources: ['kox', 'drowning'], related: ['safe', 'brain'],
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
                note: 'Тренировка включала также холод и медитацию. Всегда сидя или лёжа и никогда в воде или рядом с ней.' } }
    };

    const t = (key, vars) => I18n.t(key, vars);
    const words = a => a[I18n.lang] || a.en;
    // one name everywhere in the app: the everyday name. The professional name is always the small line under it.
    const titleOf = id => (ARTICLES[id].kind === 'tech' ? Programs.text(id, 'name') : words(ARTICLES[id]).title);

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

    function techDot(id) {
        const dot = el('span', 'tech-dot');
        dot.style.setProperty('--tech', Programs.TECHNIQUES[id].color);
        return dot;
    }

    function link(id, text, go) {
        const b = el('button', 'learn-link', text);
        b.addEventListener('click', () => go(id));
        return b;
    }

    const QUOTES = { en: '“”', he: '„”', ru: '«»' };
    const quoted = id => { const [open, close] = QUOTES[I18n.lang] || QUOTES.en; return open + titleOf(id) + close; };

    // Fills `node` with text, turning [[id]] and [[id|words]] into links. Articles this person may not see stay plain words.
    function fill(node, text, nav) {
        text.split(/(\[\[[^\]]+\]\])/).forEach(part => {
            const m = part.match(/^\[\[(\w+)(?:\|(.+))?\]\]$/);
            if (!m) node.append(part);
            else {
                const words = m[2] || quoted(m[1]);
                node.append(nav.allowed(m[1]) ? link(m[1], words, nav.go) : words);
            }
        });
        return node;
    }

    function renderHome(root, nav) {
        root.appendChild(el('p', 'research-note', t('research.note')));
        ['q', 'tech', 'story'].forEach(kind => {
            root.appendChild(el('h3', 'learn-heading', t('research.group.' + kind)));
            const glyphs = [];
            const list = el('div', 'preset-list' + (kind === 'tech' ? ' tech-list' : ''));
            // techniques in the same order as in the techniques list
            const ids = kind === 'tech' ? Object.keys(Programs.TECHNIQUES).filter(id => ARTICLES[id])
                : Object.keys(ARTICLES).filter(id => ARTICLES[id].kind === kind);
            ids.filter(nav.allowed).forEach(id => {
                const row = el('button', 'preset');
                const text = el('div', 'preset-text');
                text.appendChild(el('div', 'preset-name', titleOf(id)));
                if (kind === 'tech') {
                    // the same row as in the techniques list, with the professional name as its small line
                    const cv = el('canvas', 'tech-rhythm');
                    cv.setAttribute('aria-hidden', 'true');
                    row.style.setProperty('--tech', Programs.TECHNIQUES[id].color);
                    row.appendChild(cv);
                    glyphs.push([cv, id]);
                    text.appendChild(el('div', 'preset-desc', Programs.text(id, 'pro')));
                    if (SHOW_LEVELS) text.appendChild(levelMark(ARTICLES[id].level));
                }
                row.appendChild(text);
                row.insertAdjacentHTML('beforeend', '<svg class="chev" width="20" height="20"><use href="#i-chevron"/></svg>');
                row.addEventListener('click', () => nav.go(id));
                list.appendChild(row);
            });
            root.appendChild(list);
            glyphs.forEach(([cv, id]) => nav.drawGlyph(cv, id));   // only now, when they have a size
            if (kind === 'tech' && SHOW_LEVELS) root.appendChild(el('p', 'research-note', t('research.levelNote')));
        });
    }

    function renderArticle(root, id, nav) {
        const a = ARTICLES[id], w = words(a);
        const title = el('h3', 'learn-title', titleOf(id));
        title.tabIndex = -1;   // so the reader's place moves here when the page changes
        root.appendChild(title);
        if (a.kind === 'tech') {
            const line = el('p', 'tech-pro');
            line.append(techDot(id), el('span', '', Programs.officialName(id)));
            root.appendChild(line);
            if (SHOW_LEVELS) root.appendChild(levelMark(a.level));
        }
        root.appendChild(fill(el('p', 'learn-short'), w.short, nav));
        ['tested', 'found', 'note'].filter(part => w[part]).forEach(part => {
            const box = el('div', 'research-entry');
            box.appendChild(el('h4', '', t(part === 'note' ? 'research.goodToKnow' : 'research.' + part)));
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
            const b = el('button', 'chip');
            if (ARTICLES[r].kind === 'tech') b.appendChild(techDot(r));   // tells a breath from an article
            b.append(titleOf(r));
            b.addEventListener('click', () => nav.go(r));
            chips.appendChild(b);
        });
        const all = el('button', 'chip', t('research.all'));
        all.addEventListener('click', () => nav.go(null));
        chips.appendChild(all);
        root.appendChild(chips);
    }

    // id: an article, or null for the list. nav: { allowed(id), go(id), tryIt(techniqueId), drawGlyph(canvas, techniqueId) }
    function render(root, id, nav) {
        root.innerHTML = '';
        if (id) renderArticle(root, id, nav);
        else renderHome(root, nav);
    }

    return { render, has: id => !!ARTICLES[id], ARTICLES, SOURCES };
})();
