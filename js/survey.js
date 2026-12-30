// The short questionnaire: what people like, what gets in their way, and what they would add.
// It is offered once, by itself (offerSurvey in js/app.js), and always open from the menu.
// Nothing is sent by the app: the answers become an ordinary message, and the person chooses whom to send it to.
//
// Texts are in i18n.js: the question under 'survey.q.<id>', each answer under 'survey.<id>.<option>', and the line
// it becomes in the message under 'survey.msg.<id>'.
const Survey = (() => {
    const KEY = 'sha.survey.v1';   // when it was offered (or opened from the menu): it never offers itself twice
    const AFTER = 5;               // practices before it is offered
    const RATES = [1, 2, 3, 4, 5];
    const MAX_WORDS = 400;
    const t = (key, vars) => I18n.t(key, vars);

    // alone: an answer that can't go together with the others ("Nothing")
    const QUESTIONS = [
        { id: 'feel', kind: 'rate' },
        { id: 'liked', kind: 'many', options: ['dot', 'look', 'breaths', 'sounds', 'simple', 'learn', 'journal'] },
        { id: 'hard', kind: 'many', options: ['start', 'find', 'small', 'pace', 'sounds', 'many', 'nothing'], alone: 'nothing' },
        { id: 'more', kind: 'many', options: ['voice', 'breaths', 'sounds', 'reminders', 'minute', 'enough'], alone: 'enough' },
        { id: 'words', kind: 'words' }
    ];

    // If the phone keeps no storage (markAsked returns false), it is better never to offer than to offer every time.
    function due(practices) {
        try { return practices >= AFTER && !localStorage.getItem(KEY); } catch (e) { return false; }
    }
    function markAsked() {
        try { localStorage.setItem(KEY, new Date().toISOString().slice(0, 10)); return true; } catch (e) { return false; }
    }

    let answers = {};   // { feel: 4, liked: ['dot'], words: '…' }, kept while the app is open, so closing by mistake loses nothing
    const answered = q => (q.kind === 'many' ? (answers[q.id] || []).length > 0 : q.kind === 'words' ? !!(answers.words || '').trim() : !!answers[q.id]);
    const anyAnswer = () => QUESTIONS.some(answered);

    // The answers as a message, one line for each question that was answered.
    function message() {
        const lines = QUESTIONS.filter(answered).map(q => {
            if (q.kind === 'rate') return t('survey.msg.feel', { n: answers.feel, of: RATES.length });
            if (q.kind === 'words') return t('survey.msg.words', { text: answers.words.trim() });
            return t('survey.msg.' + q.id, { list: q.options.filter(o => answers[q.id].includes(o)).map(o => t(`survey.${q.id}.${o}`)).join(' · ') });
        });
        return [t('survey.msg.title'), ...lines, t('survey.msg.pass')].join('\n');
    }

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    // hooks.share(text) opens the phone's share window (shareText in js/app-menu.js)
    function render(root, hooks) {
        root.replaceChildren(el('p', 'hint survey-intro', t('survey.intro')));
        const send = el('button', 'primary-btn', t('survey.send'));
        const refresh = () => { send.disabled = !anyAnswer(); };

        QUESTIONS.forEach(q => {
            const title = el('h3', 'survey-question', t('survey.q.' + q.id));
            title.id = 'survey-q-' + q.id;
            root.appendChild(title);
            const box = { rate: rateRow, many: optionChips, words: wordsField }[q.kind](q, refresh);
            box.setAttribute('aria-labelledby', title.id);
            root.appendChild(box);
            if (q.kind === 'rate') {
                const ends = el('div', 'survey-ends');
                ends.id = 'survey-ends';
                box.setAttribute('aria-describedby', ends.id);
                ends.append(el('span', '', t('survey.feel.low')), el('span', '', t('survey.feel.high')));
                root.appendChild(ends);
            }
        });

        root.appendChild(el('p', 'hint survey-how', t('survey.how')));
        root.appendChild(send);
        const status = el('p', 'hint survey-status');
        status.setAttribute('role', 'status');
        root.appendChild(status);

        send.addEventListener('click', async () => {
            const text = message();
            const result = await hooks.share(text);
            if (result === 'cancelled' || result === 'busy') return;
            if (result === 'failed') { showStatus(status, `${t('share.failed')}\n${text}`); return; }
            answers = {};
            const thanks = el('p', 'survey-thanks', t(result === 'copied' ? 'survey.copied' : 'survey.thanks'));
            thanks.setAttribute('role', 'status');
            thanks.tabIndex = -1;
            root.replaceChildren(thanks);
            thanks.focus({ preventScroll: true });
        });
        refresh();
    }

    // Marks the chosen buttons, for the eye and for screen readers.
    const mark = (buttons, isOn) => buttons.forEach(([b, value]) => {
        b.classList.toggle('selected', isOn(value));
        b.setAttribute('aria-pressed', isOn(value));
    });

    function rateRow(q, changed) {
        const row = el('div', 'segmented');
        row.setAttribute('role', 'group');
        const buttons = RATES.map(n => [el('button', '', String(n)), n]);
        const refresh = () => mark(buttons, n => answers[q.id] === n);
        buttons.forEach(([b, n]) => {
            b.addEventListener('click', () => {
                answers[q.id] = answers[q.id] === n ? undefined : n;   // a second tap takes the answer back
                refresh();
                changed();
            });
            row.appendChild(b);
        });
        refresh();
        return row;
    }

    function optionChips(q, changed) {
        const box = el('div', 'chip-row survey-options');
        box.setAttribute('role', 'group');
        const buttons = q.options.map(o => [el('button', 'chip', t(`survey.${q.id}.${o}`)), o]);
        const chosen = () => answers[q.id] || [];
        const refresh = () => mark(buttons, o => chosen().includes(o));
        buttons.forEach(([b, o]) => {
            b.addEventListener('click', () => {
                if (chosen().includes(o)) answers[q.id] = chosen().filter(x => x !== o);
                else if (o === q.alone) answers[q.id] = [o];
                else answers[q.id] = [...chosen().filter(x => x !== q.alone), o];
                refresh();
                changed();
            });
            box.appendChild(b);
        });
        refresh();
        return box;
    }

    function wordsField(q, changed) {
        const field = el('textarea', 'text-input survey-words');
        field.rows = 3;
        field.maxLength = MAX_WORDS;
        field.dir = 'auto';
        field.value = answers.words || '';
        field.addEventListener('input', () => { answers.words = field.value; changed(); });
        return field;
    }

    return { due, markAsked, render, QUESTIONS };
})();
