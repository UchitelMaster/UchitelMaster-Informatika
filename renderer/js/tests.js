import {
  loadData,
  saveData,
  saveJsonDialog,
  openJsonDialog,
  confirmAction,
  showError,
  showInfo
} from './storage.js';

const TESTS_FILE = 'tests.json';
const RU_LETTERS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ';

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function letterFor(index) {
  return RU_LETTERS[index] || String(index + 1);
}

function getDefaultInformaticsQuestions() {
  return [
    {
      id: uid(),
      text: 'Чему равно десятичное число 45 в двоичной системе счисления?',
      type: 'single',
      options: [
        { id: uid(), text: '101101', isCorrect: true },
        { id: uid(), text: '110101', isCorrect: false },
        { id: uid(), text: '101011', isCorrect: false },
        { id: uid(), text: '100111', isCorrect: false }
      ]
    },
    {
      id: uid(),
      text: 'Сколько байт занимает растровое изображение размером 64 × 64 пикселя при палитре из 16 цветов?',
      type: 'single',
      options: [
        { id: uid(), text: '2048 байт', isCorrect: true },
        { id: uid(), text: '4096 байт', isCorrect: false },
        { id: uid(), text: '16384 байт', isCorrect: false },
        { id: uid(), text: '512 байт', isCorrect: false }
      ]
    },
    {
      id: uid(),
      text: 'Какие из перечисленных логических операций являются базовыми в алгебре логики?',
      type: 'multiple',
      options: [
        { id: uid(), text: 'Конъюнкция (И)', isCorrect: true },
        { id: uid(), text: 'Дизъюнкция (ИЛИ)', isCorrect: true },
        { id: uid(), text: 'Инверсия (НЕ)', isCorrect: true },
        { id: uid(), text: 'Конкатенация строк', isCorrect: false }
      ]
    }
  ];
}

export async function initTests() {
  const titleInput = document.getElementById('test-title-input');
  const btnModeEditor = document.getElementById('tests-mode-editor');
  const btnGenerate = document.getElementById('tests-generate-variant');
  const btnShowKey = document.getElementById('tests-show-key');
  const btnImportJson = document.getElementById('tests-import-json');
  const btnExportJson = document.getElementById('tests-export-json');
  const btnPrint = document.getElementById('tests-print');

  const editorView = document.getElementById('tests-editor-view');
  const variantView = document.getElementById('tests-variant-view');
  const keyView = document.getElementById('tests-key-view');

  const formTitle = document.getElementById('question-form-title');
  const form = document.getElementById('question-form');
  const qText = document.getElementById('q-text');
  const qOptionsList = document.getElementById('q-options-list');
  const btnAddOption = document.getElementById('q-add-option');
  const btnSubmit = document.getElementById('q-submit-btn');
  const btnCancelEdit = document.getElementById('q-cancel-edit');

  const questionsListEl = document.getElementById('questions-list');
  const countBadge = document.getElementById('tests-count-badge');

  const variantSheet = document.getElementById('variant-sheet');
  const keySheet = document.getElementById('key-sheet');
  const variantInfoLabel = document.getElementById('variant-info-label');
  const keyInfoLabel = document.getElementById('key-info-label');
  const btnReshuffle = document.getElementById('tests-reshuffle');
  const btnPrintVariant = document.getElementById('tests-print-variant');
  const btnPrintKey = document.getElementById('tests-print-key');

  const state = {
    title: 'Проверочная работа по информатике',
    questions: [],
    editingId: null,
    activeMode: 'editor',
    variantNumber: 0,
    generatedVariant: null
  };

  const saved = await loadData(TESTS_FILE, null);
  if (saved && typeof saved === 'object') {
    if (typeof saved.title === 'string') state.title = saved.title;
    if (Array.isArray(saved.questions)) state.questions = saved.questions;
  } else {
    state.questions = getDefaultInformaticsQuestions();
    await persistTests();
  }
  titleInput.value = state.title;

  async function persistTests() {
    await saveData(TESTS_FILE, {
      version: 1,
      title: state.title,
      updatedAt: new Date().toISOString(),
      questions: state.questions
    });
  }

  function getSelectedType() {
    const checked = form.querySelector('input[name="q-type"]:checked');
    return checked ? checked.value : 'single';
  }

  function setSelectedType(type) {
    const radio = form.querySelector(`input[name="q-type"][value="${type}"]`);
    if (radio) radio.checked = true;
  }

  function createOptionRow(text = '', isCorrect = false) {
    const type = getSelectedType();
    const row = document.createElement('div');
    row.className = 'option-editor-row';

    const selector = document.createElement('input');
    selector.type = type === 'single' ? 'radio' : 'checkbox';
    selector.name = 'q-correct-opt';
    selector.checked = Boolean(isCorrect);
    selector.title = 'Отметить как правильный ответ';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'input';
    input.placeholder = 'Текст варианта ответа';
    input.value = text;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-danger btn-xs';
    removeBtn.textContent = '×';
    removeBtn.title = 'Удалить вариант';
    removeBtn.addEventListener('click', () => {
      if (qOptionsList.children.length <= 2) {
        showError('У вопроса должно быть минимум 2 варианта ответа.', 'Редактор вопросов');
        return;
      }
      row.remove();
    });

    row.append(selector, input, removeBtn);
    qOptionsList.appendChild(row);
  }

  function resetForm() {
    state.editingId = null;
    formTitle.textContent = 'Новый вопрос';
    btnSubmit.textContent = 'Добавить вопрос';
    btnCancelEdit.hidden = true;
    qText.value = '';
    setSelectedType('single');
    qOptionsList.innerHTML = '';
    createOptionRow('', true);
    createOptionRow('', false);
    createOptionRow('', false);
    createOptionRow('', false);
  }

  function syncOptionSelectorTypes() {
    const type = getSelectedType();
    let hadChecked = false;
    qOptionsList.querySelectorAll('input[name="q-correct-opt"]').forEach((el) => {
      el.type = type === 'single' ? 'radio' : 'checkbox';
      if (type === 'single') {
        if (el.checked && hadChecked) el.checked = false;
        if (el.checked) hadChecked = true;
      }
    });
  }

  form.querySelectorAll('input[name="q-type"]').forEach((radio) => {
    radio.addEventListener('change', syncOptionSelectorTypes);
  });

  btnAddOption.addEventListener('click', () => {
    createOptionRow('', false);
  });

  btnCancelEdit.addEventListener('click', resetForm);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = qText.value.trim();
    if (!text) {
      await showError('Введите текст вопроса.', 'Проверка формы');
      return;
    }

    const type = getSelectedType();
    const options = [];
    qOptionsList.querySelectorAll('.option-editor-row').forEach((row) => {
      const optInput = row.querySelector('input[type="text"]');
      const check = row.querySelector('input[name="q-correct-opt"]');
      const optText = optInput.value.trim();
      if (optText) {
        options.push({
          id: uid(),
          text: optText,
          isCorrect: Boolean(check.checked)
        });
      }
    });

    if (options.length < 2) {
      await showError('Заполните минимум 2 варианта ответа.', 'Проверка формы');
      return;
    }

    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount === 0) {
      await showError('Отметьте хотя бы один правильный ответ.', 'Проверка формы');
      return;
    }

    if (state.editingId) {
      const idx = state.questions.findIndex((q) => q.id === state.editingId);
      if (idx !== -1) {
        state.questions[idx] = { id: state.editingId, text, type, options };
      }
    } else {
      state.questions.push({ id: uid(), text, type, options });
    }

    state.generatedVariant = null;
    await persistTests();
    resetForm();
    renderQuestionsList();
  });

  function renderQuestionsList() {
    const count = state.questions.length;
    countBadge.textContent = `${count} ${pluralizeQuestions(count)}`;

    if (count === 0) {
      questionsListEl.innerHTML = `
        <div class="empty-state">
          Пока нет ни одного вопроса.<br>
          Создайте первый вопрос в форме слева или импортируйте готовый JSON.
        </div>
      `;
      return;
    }

    questionsListEl.innerHTML = state.questions
      .map((q, index) => {
        const typeLabel = q.type === 'multiple' ? 'Несколько ответов' : 'Один ответ';
        const optsHtml = q.options
          .map(
            (opt, i) => `
              <li class="${opt.isCorrect ? 'is-correct' : ''}">
                ${letterFor(i)}) ${escapeHtml(opt.text)} ${opt.isCorrect ? '✓' : ''}
              </li>
            `
          )
          .join('');

        return `
          <div class="question-card" data-id="${escapeHtml(q.id)}">
            <div class="question-card-head">
              <div>
                <div class="question-card-title">${index + 1}. ${escapeHtml(q.text)}</div>
                <span class="badge">${typeLabel}</span>
              </div>
              <div class="question-card-actions">
                <button class="btn btn-secondary btn-xs" data-action="edit">Изменить</button>
                <button class="btn btn-danger btn-xs" data-action="delete">Удалить</button>
              </div>
            </div>
            <ul class="question-options-preview">${optsHtml}</ul>
          </div>
        `;
      })
      .join('');
  }

  function pluralizeQuestions(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'вопрос';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'вопроса';
    return 'вопросов';
  }

  questionsListEl.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const card = btn.closest('.question-card');
    if (!card) return;
    const id = card.dataset.id;
    const question = state.questions.find((q) => q.id === id);
    if (!question) return;

    if (btn.dataset.action === 'edit') {
      state.editingId = question.id;
      formTitle.textContent = 'Редактирование вопроса';
      btnSubmit.textContent = 'Сохранить изменения';
      btnCancelEdit.hidden = false;
      qText.value = question.text;
      setSelectedType(question.type);
      qOptionsList.innerHTML = '';
      question.options.forEach((opt) => createOptionRow(opt.text, opt.isCorrect));
      qText.focus();
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmAction('Удалить этот вопрос из проверочной работы?', 'Удаление вопроса');
      if (!confirmed) return;
      state.questions = state.questions.filter((q) => q.id !== id);
      if (state.editingId === id) resetForm();
      state.generatedVariant = null;
      await persistTests();
      renderQuestionsList();
    }
  });

  function setMode(mode) {
    state.activeMode = mode;
    editorView.hidden = mode !== 'editor';
    variantView.hidden = mode !== 'variant';
    keyView.hidden = mode !== 'key';

    btnModeEditor.classList.toggle('is-active', mode === 'editor');
    btnShowKey.classList.toggle('is-active', mode === 'key');
  }

  function buildShuffledVariant() {
    state.variantNumber += 1;
    state.generatedVariant = shuffleArray(state.questions).map((q) => ({
      id: q.id,
      text: q.text,
      type: q.type,
      options: shuffleArray(q.options)
    }));
  }

  function renderVariantSheet() {
    const list = state.generatedVariant || state.questions;
    const varLabel = state.generatedVariant ? `Вариант №${state.variantNumber}` : 'Базовый вариант';
    variantInfoLabel.textContent = `${varLabel} • Вопросов: ${list.length}`;

    const questionsHtml = list
      .map((q, idx) => {
        const hint = q.type === 'multiple' ? '(выберите все верные ответы)' : '(выберите один ответ)';
        const opts = q.options
          .map((opt, i) => `<li>${letterFor(i)}) ${escapeHtml(opt.text)}</li>`)
          .join('');
        return `
          <div class="sheet-question">
            <div class="sheet-question-text">
              ${idx + 1}. ${escapeHtml(q.text)}
              <span class="sheet-question-hint">${hint}</span>
            </div>
            <ul class="sheet-options">${opts}</ul>
          </div>
        `;
      })
      .join('');

    variantSheet.innerHTML = `
      <div class="sheet-header">
        <h2>${escapeHtml(state.title || 'Проверочная работа по информатике')} — ${varLabel}</h2>
        <div class="sheet-meta">
          <span>ФИО ученика: ___________________________</span>
          <span>Класс: ________</span>
          <span>Дата: «____» ____________ 202__ г.</span>
        </div>
      </div>
      ${questionsHtml}
    `;
  }

  function renderKeySheet() {
    const list = state.generatedVariant || state.questions;
    const varLabel = state.generatedVariant
      ? `Ключ ответов — Вариант №${state.variantNumber}`
      : 'Ключ ответов — Базовый порядок';
    keyInfoLabel.textContent = varLabel;

    const rowsHtml = list
      .map((q, idx) => {
        const correctParts = [];
        q.options.forEach((opt, i) => {
          if (opt.isCorrect) {
            correctParts.push(`<strong>${letterFor(i)}</strong> — ${escapeHtml(opt.text)}`);
          }
        });
        return `
          <tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(q.text)}</td>
            <td>${correctParts.join('<br>')}</td>
          </tr>
        `;
      })
      .join('');

    keySheet.innerHTML = `
      <div class="sheet-header">
        <h2>${escapeHtml(state.title || 'Проверочная работа по информатике')}</h2>
        <div><strong>${varLabel}</strong> (экземпляр для учителя)</div>
      </div>
      <table class="key-table">
        <thead>
          <tr>
            <th style="width:48px">№</th>
            <th>Вопрос</th>
            <th>Правильный ответ</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  btnModeEditor.addEventListener('click', () => setMode('editor'));

  btnGenerate.addEventListener('click', async () => {
    if (state.questions.length === 0) {
      await showError('Добавьте хотя бы один вопрос, чтобы сгенерировать вариант.', 'Генерация варианта');
      return;
    }
    buildShuffledVariant();
    renderVariantSheet();
    setMode('variant');
  });

  btnReshuffle.addEventListener('click', () => {
    if (state.questions.length === 0) return;
    buildShuffledVariant();
    renderVariantSheet();
  });

  btnShowKey.addEventListener('click', async () => {
    if (state.questions.length === 0) {
      await showError('Нет вопросов для формирования ключа ответов.', 'Ключ ответов');
      return;
    }
    renderKeySheet();
    setMode('key');
  });

  titleInput.addEventListener('input', () => {
    state.title = titleInput.value.trim() || 'Проверочная работа по информатике';
    persistTests();
  });

  btnExportJson.addEventListener('click', async () => {
    const payload = {
      app: 'Учитель-Мастер Информатика',
      version: 1,
      title: state.title,
      exportedAt: new Date().toISOString(),
      questions: state.questions
    };
    const stamp = new Date().toISOString().slice(0, 10);
    const savedPath = await saveJsonDialog(payload, `test-informatika-${stamp}.json`);
    if (savedPath) {
      await showInfo(`Проверочная работа сохранена в JSON:\n${savedPath}`, 'Экспорт JSON');
    }
  });

  btnImportJson.addEventListener('click', async () => {
    const imported = await openJsonDialog();
    if (!imported) return;
    if (!imported || !Array.isArray(imported.questions)) {
      await showError('Выбранный файл не содержит корректного списка вопросов.', 'Импорт JSON');
      return;
    }

    const validQuestions = imported.questions
      .filter((q) => q && typeof q.text === 'string' && Array.isArray(q.options) && q.options.length >= 2)
      .map((q) => ({
        id: q.id || uid(),
        text: q.text.trim(),
        type: q.type === 'multiple' ? 'multiple' : 'single',
        options: q.options.map((o) => ({
          id: o.id || uid(),
          text: String(o.text || '').trim(),
          isCorrect: Boolean(o.isCorrect)
        }))
      }));

    if (validQuestions.length === 0) {
      await showError('В файле не найдено валидных вопросов.', 'Импорт JSON');
      return;
    }

    state.title = typeof imported.title === 'string' && imported.title.trim() ? imported.title.trim() : state.title;
    state.questions = validQuestions;
    state.generatedVariant = null;
    titleInput.value = state.title;

    await persistTests();
    resetForm();
    renderQuestionsList();
    setMode('editor');
    await showInfo(`Загружено вопросов: ${validQuestions.length}`, 'Импорт JSON');
  });

  async function triggerPrint() {
    if (state.questions.length === 0) {
      await showError('Нет вопросов для печати.', 'Печать');
      return;
    }
    if (state.activeMode === 'editor') {
      renderVariantSheet();
      setMode('variant');
    }
    window.print();
  }

  btnPrint.addEventListener('click', triggerPrint);
  btnPrintVariant.addEventListener('click', () => window.print());
  btnPrintKey.addEventListener('click', () => window.print());

  resetForm();
  renderQuestionsList();
  setMode('editor');
}
