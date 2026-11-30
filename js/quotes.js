// Wisdom quotes, shown at the end of every practice (breathing and "Notice your surroundings").
// One is picked completely at random each time, from the whole list; nothing is remembered.
//
// The wording and sources come from the owner's checked lists, kept in docs/:
//   docs/wisdom-quotes-picks-corrected.docx  (Hebrew, with full sources)
//   docs/wisdom-quotes-he-en-ru.docx         (Hebrew, English and Russian, with the editions used)
// Each entry is { he|en|ru: [quote, short source shown under it] }. The full references are in
// those documents; the app shows only a short source line.
//
// BEFORE A PUBLIC / COMMERCIAL RELEASE: check copyright. Some quotes come from modern works and
// modern translations (Thich Nhat Hanh, Viktor Frankl, Carl Rogers, Jon Kabat-Zinn, and several
// published English and Russian translations). Short quotes are usually fine, but this must be
// checked before the app is offered to the general public. (Also noted in docs/ROADMAP.md.)
const Quotes = (() => {
    const LIST = [
        { // 01
            he: ["כל הנשמה תהלל יה", "תהילים קנ, ו"],
            en: ["Let every thing that hath breath praise the LORD.", "Psalms 150:6"],
            ru: ["Всё дышащее да хвалит Господа!", "Псалом 150:6"] },
        { // 02
            he: ["ויפח באפיו נשמת חיים", "בראשית ב, ז"],
            en: ["And breathed into his nostrils the breath of life.", "Genesis 2:7"],
            ru: ["И вдунул в лице его дыхание жизни.", "Бытие 2:7"] },
        { // 03
            he: ["הרפו ודעו", "תהילים מו, יא"],
            en: ["Let be, and know…", "Psalms 46:11"],
            ru: ["Остановитесь и познайте…", "Псалом 45:11"] },
        { // 04
            he: ["נר ה' נשמת אדם, חפש כל חדרי בטן.", "משלי כ, כז"],
            en: ["The spirit of man is the lamp of the LORD, searching all the inward parts.", "Proverbs 20:27"],
            ru: ["Светильник Господень — дух человека, испытывающий все глубины сердца.", "Притчи 20:27"] },
        { // 05
            he: ["כי כל עוד נשמתי בי, ורוח אלוה באפי.", "איוב כז, ג"],
            en: ["All the while my breath is in me, and the spirit of God is in my nostrils.", "Job 27:3"],
            ru: ["Доколе еще дыхание мое во мне и дух Божий в ноздрях моих.", "Иов 27:3"] },
        { // 06
            he: ["מן המצר קראתי יה, ענני במרחב יה.", "תהילים קיח, ה"],
            en: ["Out of my straits I called upon the LORD; He answered me with great enlargement.", "Psalms 118:5"],
            ru: ["Из тесноты воззвал я к Господу, — и услышал меня, и на пространное место вывел меня Господь.", "Псалом 117:5"] },
        { // 07
            he: ["אך אל אלהים דומיה נפשי.", "תהילים סב, ב"],
            en: ["Only for God doth my soul wait in stillness.", "Psalms 62:2"],
            ru: ["Только в Боге успокаивается душа моя.", "Псалом 61:2"] },
        { // 08
            he: ["צוף דבש אמרי נעם, מתוק לנפש ומרפא לעצם.", "משלי טז, כד"],
            en: ["Pleasant words are as a honeycomb, sweet to the soul, and health to the bones.", "Proverbs 16:24"],
            ru: ["Приятная речь — сотовый мед, сладка для души и целебна для костей.", "Притчи 16:24"] },
        { // 09
            he: ["לך אכל בשמחה לחמך, ושתה בלב טוב יינך.", "קהלת ט, ז"],
            en: ["Go thy way, eat thy bread with joy, and drink thy wine with a merry heart.", "Ecclesiastes 9:7"],
            ru: ["Итак иди, ешь с весельем хлеб твой, и пей в радости сердца вино твое.", "Екклесиаст 9:7"] },
        { // 10
            he: ["ומתוק האור, וטוב לעינים לראות את השמש.", "קהלת יא, ז"],
            en: ["And the light is sweet, and a pleasant thing it is for the eyes to behold the sun.", "Ecclesiastes 11:7"],
            ru: ["Сладок свет, и приятно для глаз видеть солнце.", "Екклесиаст 11:7"] },
        { // 11
            he: ["טובים השנים מן האחד, אשר יש להם שכר טוב בעמלם.", "קהלת ד, ט"],
            en: ["Two are better than one; because they have a good reward for their labour.", "Ecclesiastes 4:9"],
            ru: ["Двоим лучше, нежели одному; потому что у них есть доброе вознаграждение в труде их.", "Екклесиаст 4:9"] },
        { // 12
            he: ["גם כי אלך בגיא צלמות לא אירא רע, כי אתה עמדי.", "תהילים כג, ד"],
            en: ["Yea, though I walk through the valley of the shadow of death, I will fear no evil, for Thou art with me.", "Psalms 23:4"],
            ru: ["Если я пойду и долиною смертной тени, не убоюсь зла, потому что Ты со мной.", "Псалом 22:4"] },
        { // 13
            he: ["ואהבת לרעך כמוך.", "ויקרא יט, יח"],
            en: ["Thou shalt love thy neighbour as thyself.", "Leviticus 19:18"],
            ru: ["Люби ближнего твоего, как самого себя.", "Левит 19:18"] },
        { // 14
            he: ["אם אין אני לי מי לי, וכשאני לעצמי מה אני, ואם לא עכשיו אימתי", "הלל, פרקי אבות א, יד"],
            en: ["If I am not for myself, who will be for me? But if I am only for myself, what am I? And if not now, when?", "Hillel, Pirkei Avot 1:14"],
            ru: ["Если я не за себя, кто за меня? Но если я только за себя, что я? И если не сейчас, то когда?", "Гилель, Пиркей Авот 1:14"] },
        { // 15
            he: ["כל הנשימה תהלל יה.", "בראשית רבה יד, ט"],
            en: ["Let every breath praise the Lord.", "Bereshit Rabbah 14:9"],
            ru: ["Пусть каждый вдох славит Господа.", "Берешит Рабба 14:9"] },
        { // 16
            he: ["איזהו עשיר? השמח בחלקו.", "בן זומא, פרקי אבות ד, א"],
            en: ["Who is rich? He who rejoices in his portion.", "Ben Zoma, Pirkei Avot 4:1"],
            ru: ["Кто богат? Тот, кто доволен своей участью.", "Бен Зома, Пиркей Авот 4:1"] },
        { // 17
            he: ["איזהו חכם? הלומד מכל אדם.", "בן זומא, פרקי אבות ד, א"],
            en: ["Who is wise? He who learns from all men.", "Ben Zoma, Pirkei Avot 4:1"],
            ru: ["Кто мудр? Тот, кто учится у каждого человека.", "Бен Зома, Пиркей Авот 4:1"] },
        { // 18
            he: ["במקום שאין אנשים, השתדל להיות איש.", "הלל, פרקי אבות ב, ה"],
            en: ["In a place where there are no men, strive to be a man.", "Hillel, Pirkei Avot 2:5"],
            ru: ["Там, где нет людей, старайся быть человеком.", "Гилель, Пиркей Авот 2:5"] },
        { // 19
            he: ["לא עליך המלאכה לגמר, ולא אתה בן חורין לבטל ממנה.", "רבי טרפון, פרקי אבות ב, טז"],
            en: ["It is not thy duty to complete the work, but neither art thou free to desist from it.", "Rabbi Tarfon, Pirkei Avot 2:16"],
            ru: ["Не тебе завершить работу, но и отказаться от неё ты не вправе.", "Рабби Тарфон, Пиркей Авот 2:16"] },
        { // 20
            he: ["היום קצר והמלאכה מרבה.", "רבי טרפון, פרקי אבות ב, טו"],
            en: ["The day is short, the task is great.", "Rabbi Tarfon, Pirkei Avot 2:15"],
            ru: ["День короток, а работы много.", "Рабби Тарфон, Пиркей Авот 2:15"] },
        { // 21
            he: ["על שלשה דברים העולם קיים: על הדין, ועל האמת, ועל השלום.", "רבן שמעון בן גמליאל, פרקי אבות א, יח"],
            en: ["The world is sustained by three things: justice, truth, and peace.", "Rabban Shimon ben Gamliel, Pirkei Avot 1:18"],
            ru: ["Мир держится на трёх вещах: на справедливости, истине и мире.", "Рабан Шимон бен Гамлиэль, Пиркей Авот 1:18"] },
        { // 22
            he: ["ודע, שהאדם צריך לעבור על גשר צר מאד מאד, והכלל והעיקר שלא יתפחד כלל.", "רבי נחמן מברסלב, ליקוטי מוהר\"ן ב, מח"],
            en: ["Know that a person must cross a very, very narrow bridge, and the essential thing is not to give in to fear at all.", "Rebbe Nachman of Breslov, Likutei Moharan II, 48"],
            ru: ["Знай: человеку предстоит перейти очень-очень узкий мост, и самое главное — нисколько не поддаваться страху.", "Рабби Нахман из Брацлава, Ликутей Моаран II, 48"] },
        { // 23
            he: ["אין שום יאוש בעולם כלל.", "רבי נחמן מברסלב, ליקוטי מוהר\"ן ב, עח"],
            en: ["There is no despair in the world at all.", "Rebbe Nachman of Breslov, Likutei Moharan II, 78"],
            ru: ["В мире вовсе нет отчаяния.", "Рабби Нахман из Брацлава, Ликутей Моаран II, 78"] },
        { // 24
            he: ["במקום שאדם חושב במחשבה שם הוא כולו.", "בשם הבעל שם טוב, כתר שם טוב א, מב"],
            en: ["Where a person's thoughts are, there the whole person is.", "Attributed to the Baal Shem Tov, Keter Shem Tov I, 42"],
            ru: ["Где мысли человека, там и он весь.", "Приписывается Бааль-Шем-Тову, Кетер Шем Тов I, 42"] },
        { // 25
            he: ["טובה מילה אחת המביאה שלווה מאלף מילים ריקות.", "דהמפדה 100"],
            en: ["Better than a thousand useless words is one useful word, hearing which one attains peace.", "Dhammapada 100"],
            ru: ["Одно полезное слово, услышав которое становятся спокойными, лучше тысячи речей, составленных из бесполезных слов.", "Дхаммапада 100"] },
        { // 26
            he: ["כשהוא שואף נשימה ארוכה, הוא יודע: \"אני שואף נשימה ארוכה\". כשהוא נושף נשימה ארוכה, הוא יודע: \"אני נושף נשימה ארוכה\".", "סוטרת הנשימה, מג'ג'ימה ניקאיה 118"],
            en: ["Breathing in long, he discerns, 'I am breathing in long'; or breathing out long, he discerns, 'I am breathing out long.'", "Anapanasati Sutta, Majjhima Nikaya 118"],
            ru: ["Делая долгий вдох, он осознаёт: «Я делаю долгий вдох»; делая долгий выдох, он осознаёт: «Я делаю долгий выдох».", "Анапанасати-сутта, Маджхима-никая 118"] },
        { // 27
            he: ["שואף, אני מרגיע את גופי. נושף, אני מחייך.", "תיק נהאט האן, Peace Is Every Step"],
            en: ["Breathing in, I calm my body. Breathing out, I smile.", "Thich Nhat Hanh, Peace Is Every Step"],
            ru: ["Вдыхая, я успокаиваю свое тело. Выдыхая, я улыбаюсь.", "Тит Нат Хан, Peace Is Every Step"] },
        { // 28
            he: ["רגשות באים והולכים כמו עננים בשמיים נושבי רוח. הנשימה המודעת היא העוגן שלי.", "תיק נהאט האן, Gatha for Observing Feelings"],
            en: ["Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.", "Thich Nhat Hanh, Gatha for Observing Feelings"],
            ru: ["Чувства приходят и уходят, как облака в ветреном небе. Осознанное дыхание — мой якорь.", "Тит Нат Хан, Gatha for Observing Feelings"] },
        { // 29
            he: ["גם אם אדם ינצח אלף פעמים אלף אנשים בקרב, מי שמנצח את עצמו הוא הגדול שבמנצחים.", "דהמפדה 103"],
            en: ["If one man conquer in battle a thousand times thousand men, and if another conquer himself, he is the greatest of conquerors.", "Dhammapada 103"],
            ru: ["Даже если один человек тысячу раз победит в битве тысячу людей, величайший победитель — тот, кто победил самого себя.", "Дхаммапада 103"] },
        { // 30
            he: ["הנשימה היא הגשר המחבר את החיים אל התודעה, המאחד את הגוף עם המחשבות.", "תיק נהאט האן, The Miracle of Mindfulness"],
            en: ["Breath is the bridge which connects life to consciousness, which unites your body to your thoughts.", "Thich Nhat Hanh, The Miracle of Mindfulness"],
            ru: ["Дыхание — это мост, соединяющий жизнь и сознание, объединяющий тело и мысль.", "Тит Нат Хан, «Чудо осознанности»"] },
        { // 31
            he: ["כשהנשימה נעה, התודעה נעה; כשהנשימה שוקטת, התודעה שוקטת.", "האטה יוגה פרדיפיקה 2.2"],
            en: ["When the breath moves, the mind moves; when the breath becomes still, the mind becomes still.", "Hatha Yoga Pradipika 2.2"],
            ru: ["Когда дыхание движется, движется и ум; когда дыхание успокаивается, успокаивается и ум.", "Хатха-йога-прадипика 2.2"] },
        { // 32
            he: ["הוליכני מן הלא־ממשי אל הממשי, מן החושך אל האור.", "בריהדארניאקה אופנישד 1.3.28"],
            en: ["Lead me from the unreal to the real! Lead me from darkness to light!", "Brihadaranyaka Upanishad 1.3.28"],
            ru: ["Веди меня от небытия к бытию. Веди меня от тьмы к свету.", "Брихадараньяка-упанишада 1.3.28"] },
        { // 33
            he: ["כאשר מחשבות מזיקות מטרידות, יש לטפח את המחשבות המנוגדות להן.", "יוגה סוטרות 2.33"],
            en: ["When troubled by harmful thoughts, cultivate their opposites.", "Yoga Sutras 2.33"],
            ru: ["Дабы преградить путь мыслям, враждебным йоге, должно вызывать мысли противоположные.", "Йога-сутры 2.33"] },
        { // 34
            he: ["מי יכול להניח למים עכורים לשקוט ולהתבהר בהדרגה?", "דאו דה ג'ינג 15"],
            en: ["Who can (make) the muddy water (clear)? Let it be still, and it will gradually become clear.", "Tao Te Ching 15"],
            ru: ["Кто может дать мутной воде отстояться, чтобы она постепенно стала прозрачной?", "Дао дэ цзин 15"] },
        { // 35
            he: ["איש האמת נושם מעקביו, ואילו האדם הרגיל נושם מגרונו.", "ג'ואנג-דזה, פרק 6"],
            en: ["The breathing of the true man comes (even) from his heels, while men generally breathe (only) from their throats.", "Zhuangzi, chapter 6"],
            ru: ["Настоящий человек дышит пятками, а обыкновенные люди дышат горлом.", "Чжуан-цзы, глава 6"] },
        { // 36
            he: ["מי שיודע שיש לו די, הוא עשיר.", "דאו דה ג'ינג 33"],
            en: ["He who is satisfied with his lot is rich.", "Tao Te Ching 33"],
            ru: ["Знающий достаток богат.", "Дао дэ цзин 33"] },
        { // 37
            he: ["לדעת מה שאתה יודע, ולדעת מה שאינך יודע, זו הידיעה האמיתית.", "קונפוציוס, האנלקטים 2.17"],
            en: ["When you know a thing, to hold that you know it; and when you do not know a thing, to allow that you do not know it — this is knowledge.", "Confucius, Analects 2.17"],
            ru: ["Знать, что знаешь, и признавать, что не знаешь, — вот что такое знание.", "Конфуций, Лунь юй 2.17"] },
        { // 38
            he: ["החזק אינו מי שגובר על אחרים במאבק, אלא מי ששולט בעצמו בשעת כעס.", "חדית׳, צחיח אל־בוכארי 6114"],
            en: ["The strong man is not the good wrestler; but the strong man is he who controls himself when he is angry.", "Hadith, Sahih al-Bukhari 6114"],
            ru: ["Не тот силён, кто побеждает многих, силён лишь тот, кто (способен) владеть собой в гневе.", "Хадис, Сахих аль-Бухари 6114"] },
        { // 39
            he: ["חיוכך בפני אחיך הוא צדקה.", "חדית׳, ג׳אמע אל־תרמידי 1956"],
            en: ["Your smiling in the face of your brother is charity.", "Hadith, Jami at-Tirmidhi 1956"],
            ru: ["Твоя улыбка брату — это милостыня.", "Хадис, Джами ат-Тирмизи 1956"] },
        { // 40
            he: ["בשום מקום אין לאדם מקלט שקט ושליו יותר מנפשו שלו.", "מרקוס אורליוס, הגיגים 4.3"],
            en: ["For nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul.", "Marcus Aurelius, Meditations 4.3"],
            ru: ["А нигде человек не уединяется тише и покойнее, чем у себя в душе.", "Марк Аврелий, «Наедине с собой» 4.3"] },
        { // 41
            he: ["הנפש נצבעת בצבע מחשבותיה.", "מרקוס אורליוס, הגיגים 5.16"],
            en: ["For the soul is dyed by the thoughts.", "Marcus Aurelius, Meditations 5.16"],
            ru: ["Душа окрашивается своими мыслями.", "Марк Аврелий, «Наедине с собой» 5.16"] },
        { // 42
            he: ["החיים ארוכים, אם יודעים להשתמש בהם.", "סנקה, על קוצר החיים 2.1"],
            en: ["Life is long, if you know how to use it.", "Seneca, On the Shortness of Life 2.1"],
            ru: ["Жизнь длинна, если знаешь, на что ее употребить.", "Сенека, «О скоротечности жизни» 2.1"] },
        { // 43
            he: ["אפשר לקחת מהאדם הכול, חוץ מדבר אחד: החירות האנושית האחרונה – לבחור את עמדתו בכל מערכת נסיבות נתונה, לבחור את דרכו שלו.", "ויקטור פראנקל, האדם מחפש משמעות"],
            en: ["A person may be deprived of everything except one thing: the final human freedom to choose their attitude in whatever circumstances they face, and to choose their own path.", "Viktor Frankl, Man’s Search for Meaning"],
            ru: ["У человека можно отнять все, кроме одного: последней свободы человека — выбирать собственное отношение к любым обстоятельствам, выбирать собственный путь.", "Виктор Франкл, «Человек в поисках смысла»"] },
        { // 44
            he: ["מי שיש לו \"למה\" לחיות, יכול לשאת כמעט כל \"איך\".", "פרידריך ניטשה, דמדומי האלילים"],
            en: ["He who has a why to live for can bear almost any how.", "Friedrich Nietzsche, Twilight of the Idols"],
            ru: ["У кого есть «зачем» жить, тот может вынести почти любое «как».", "Фридрих Ницше, «Сумерки идолов»"] },
        { // 45
            he: ["הפרדוקס המוזר הוא שכאשר אני מקבל את עצמי כפי שאני, אז אני משתנה.", "קרל רוג׳רס, On Becoming a Person"],
            en: ["The curious paradox is that when I accept myself as I am, then I change.", "Carl Rogers, On Becoming a Person"],
            ru: ["Любопытный парадокс — когда я принимаю себя таким, каков я есть, я изменяюсь.", "Карл Роджерс, «О становлении личностью»"] },
        { // 46
            he: ["אי אפשר לעצור את הגלים, אבל אפשר ללמוד לגלוש עליהם.", "מצוטט אצל ג׳ון קבט־זין"],
            en: ["You can't stop the waves, but you can learn to surf.", "Quoted by Jon Kabat-Zinn"],
            ru: ["Ты не можешь остановить волны, но ты можешь оседлать их.", "Цитирует Джон Кабат-Зинн"] }
    ];

    // { text, source } in the given language (falls back to English).
    function random(lang) {
        const q = LIST[Math.floor(Math.random() * LIST.length)];
        const [text, source] = q[lang] || q.en;
        return { text, source };
    }

    return { random, count: LIST.length };
})();
