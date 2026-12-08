import {
  buildMailtoUrl,
  buildSubmissionPayload,
  normalizeAnswers,
  submissionKey,
  validateAnswers
} from './core.js';
import { formConfig } from './form-config.js';
import { surveyQuestions } from './survey-data.js';

const DRAFT_KEY = 'guangdong-survey-draft';
const SESSION_ID_KEY = 'guangdong-survey-session-id';

const form = document.querySelector('#survey-form');
const questionsRoot = document.querySelector('#questions');
const progressFill = document.querySelector('#progress-fill');
const progressCopy = document.querySelector('#progress-copy');
const formStatus = document.querySelector('#form-status');
const successPanel = document.querySelector('#success-panel');
const successMessage = document.querySelector('#success-message');
const restartButton = document.querySelector('#restart-button');
const mailFallback = document.querySelector('#mail-fallback');
const mailSendLink = document.querySelector('#mail-send-link');
const retryButton = document.querySelector('#retry-button');
const copyAnswerButton = document.querySelector('#copy-answer-button');
const submitButton = form.querySelector('.submit-button');

const state = {
  answers: {},
  submissionId: getSubmissionId()
};

renderQuestions();
restoreDraft();
updateProgress();

if (sessionStorage.getItem(submissionKey(state.submissionId))) {
  showSuccess('这个页面今天已经提交过问卷。如需再填一份，可以点击“重新填写一份”。');
}

form.addEventListener('change', handleFormChange);
form.addEventListener('input', handleTextInput);
form.addEventListener('submit', handleSubmit);
restartButton.addEventListener('click', restartSurvey);
retryButton.addEventListener('click', retrySubmission);
copyAnswerButton.addEventListener('click', copyAnswerSummary);
mailSendLink.addEventListener('click', () => {
  setStatus('已打开邮件应用，请确认收件人并点击发送。', 'notice');
});

function getSubmissionId() {
  const storedId = sessionStorage.getItem(SESSION_ID_KEY);
  if (storedId) return storedId;

  const datePart = new Date().toISOString().slice(0, 10);
  const randomPart =
    globalThis.crypto?.randomUUID?.().slice(0, 8) ??
    Math.random().toString(36).slice(2, 10);
  const nextId = `gd-${datePart}-${randomPart}`;
  sessionStorage.setItem(SESSION_ID_KEY, nextId);
  return nextId;
}

function renderQuestions() {
  const fragment = document.createDocumentFragment();

  surveyQuestions.forEach((question, index) => {
    fragment.append(createQuestionCard(question, index));
  });

  questionsRoot.replaceChildren(fragment);
}

function createQuestionCard(question, index) {
  const card = document.createElement('article');
  card.className = 'question-card';
  card.dataset.questionId = question.id;
  card.dataset.testid = 'question-card';

  const heading = document.createElement('div');
  heading.className = 'question-heading';

  const number = document.createElement('span');
  number.className = 'question-number';
  number.textContent = String(index + 1).padStart(2, '0');

  const headingCopy = document.createElement('div');
  const title = document.createElement('h3');
  title.id = `${question.id}-title`;
  title.textContent = question.title;
  if (question.required) {
    const required = document.createElement('span');
    required.className = 'required-mark';
    required.textContent = '*';
    required.setAttribute('aria-hidden', 'true');
    title.append(required);
  }

  const hint = document.createElement('p');
  hint.className = 'question-hint';
  hint.id = `${question.id}-hint`;
  hint.textContent = question.hint;

  headingCopy.append(title, hint);
  heading.append(number, headingCopy);
  card.append(heading);
  card.append(createQuestionInput(question));
  return card;
}

function createQuestionInput(question) {
  if (question.type === 'select') {
    return createSelect(question);
  }

  if (question.type === 'textarea') {
    return createTextarea(question);
  }

  return createChoiceFieldset(question);
}

function createChoiceFieldset(question) {
  const fieldset = document.createElement('fieldset');
  fieldset.className =
    question.type === 'scale' ? 'choice-fieldset scale-fieldset' : 'choice-fieldset';
  fieldset.setAttribute('aria-describedby', `${question.id}-hint`);

  const legend = document.createElement('legend');
  legend.className = 'sr-only';
  legend.textContent = question.title;
  fieldset.append(legend);

  const options = question.type === 'scale' ? question.scale : question.options;
  const optionGrid = document.createElement('div');
  optionGrid.className =
    question.type === 'scale' ? 'scale-grid' : 'option-grid';

  options.forEach(([value, label]) => {
    const option = document.createElement('label');
    option.className =
      question.type === 'scale' ? 'option scale-option' : 'option';

    const input = document.createElement('input');
    input.type = question.type === 'checkbox' ? 'checkbox' : 'radio';
    input.name = question.id;
    input.id = `${question.id}-${toSafeId(value)}`;
    input.value = value;
    input.required = question.required && question.type !== 'checkbox';
    input.addEventListener('invalid', (event) => event.preventDefault());

    const marker = document.createElement('span');
    marker.className = 'option-marker';
    marker.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'option-text';
    text.textContent = label;

    option.append(input, marker, text);
    optionGrid.append(option);
  });

  fieldset.append(optionGrid);

  if (question.type === 'scale') {
    const scaleLabels = document.createElement('div');
    scaleLabels.className = 'scale-labels';
    scaleLabels.innerHTML = '<span>较低</span><span>较高</span>';
    fieldset.append(scaleLabels);
  }

  if (question.maxSelections) {
    const limit = document.createElement('p');
    limit.className = 'selection-limit';
    limit.textContent = `最多选择 ${question.maxSelections} 项`;
    fieldset.append(limit);
  }

  return fieldset;
}

function createSelect(question) {
  const wrapper = document.createElement('div');
  wrapper.className = 'select-wrapper';

  const select = document.createElement('select');
  select.id = question.id;
  select.name = question.id;
  select.required = question.required;
  select.setAttribute('aria-describedby', `${question.id}-hint`);

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = question.placeholder;
  placeholder.disabled = true;
  placeholder.selected = true;
  select.append(placeholder);

  question.options.forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  });

  wrapper.append(select);
  return wrapper;
}

function createTextarea(question) {
  const wrapper = document.createElement('div');
  wrapper.className = 'textarea-wrapper';

  const textarea = document.createElement('textarea');
  textarea.id = question.id;
  textarea.name = question.id;
  textarea.rows = 4;
  textarea.maxLength = question.maxlength;
  textarea.placeholder = question.placeholder;
  textarea.required = question.required;
  textarea.setAttribute('aria-describedby', `${question.id}-hint`);

  const count = document.createElement('span');
  count.className = 'character-count';
  count.dataset.countFor = question.id;
  count.textContent = `0 / ${question.maxlength}`;

  textarea.addEventListener('input', () => {
    count.textContent = `${textarea.value.length} / ${question.maxlength}`;
  });

  wrapper.append(textarea, count);
  return wrapper;
}

function handleFormChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
    return;
  }

  const question = surveyQuestions.find((item) => item.id === target.name);
  if (!question) return;

  if (target.type === 'checkbox') {
    const selected = [...form.querySelectorAll(`input[name="${target.name}"]:checked`)].map(
      (input) => input.value
    );

    if (question.maxSelections && selected.length > question.maxSelections) {
      target.checked = false;
      setStatus(`“${question.title}”最多选择 ${question.maxSelections} 项。`, 'notice');
      return;
    }

    state.answers[target.name] = selected;
  } else {
    state.answers[target.name] = target.value;
  }

  markQuestionValidity(target.name, true);
  saveDraft();
  updateProgress();
}

function handleTextInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLTextAreaElement)) return;

  state.answers[target.name] = target.value;
  markQuestionValidity(target.name, true);
  saveDraft();
  updateProgress();
}

function collectAnswers() {
  const answers = {};

  surveyQuestions.forEach((question) => {
    if (question.type === 'checkbox') {
      answers[question.id] = [
        ...form.querySelectorAll(`input[name="${question.id}"]:checked`)
      ].map((input) => input.value);
      return;
    }

    const control = form.elements.namedItem(question.id);
    if (control instanceof RadioNodeList) {
      answers[question.id] = control.value;
      return;
    }

    answers[question.id] = control?.value ?? '';
  });

  state.answers = answers;
  return answers;
}

function updateProgress() {
  const answers = collectAnswers();
  const completed = surveyQuestions.length - validateAnswers(answers).length;
  const percent = Math.round((completed / surveyQuestions.length) * 100);

  progressCopy.textContent = `已完成 ${completed} / ${surveyQuestions.length}`;
  progressFill.style.width = `${percent}%`;
}

async function handleSubmit(event) {
  event.preventDefault();

  const answers = normalizeAnswers(collectAnswers());
  const missing = validateAnswers(answers);

  if (missing.length > 0) {
    markMissingQuestions(missing);
    setStatus(`还有 ${missing.length} 道题未完成，请检查标记的题目。`, 'error');
    focusQuestion(missing[0]);
    return;
  }

  clearMissingQuestionState();
  mailFallback.hidden = true;
  setPending(true);
  setStatus('正在提交，请稍候…', 'notice');

  const meta = {
    submittedAt: new Intl.DateTimeFormat('zh-CN', {
      dateStyle: 'medium',
      timeStyle: 'medium'
    }).format(new Date()),
    submissionId: state.submissionId,
    pageUrl: window.location.href.split('#')[0]
  };
  const payload = buildSubmissionPayload(answers, formConfig, meta);
  payload._honey = form.elements.namedItem('_honey').value;

  if (payload._honey) {
    setPending(false);
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    let response;

    try {
      response = await fetch(formConfig.formEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } finally {
      window.clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error(`Submission failed with ${response.status}`);
    }

    sessionStorage.setItem(submissionKey(state.submissionId), '1');
    localStorage.removeItem(DRAFT_KEY);
    mailFallback.hidden = true;
    setStatus('提交成功，谢谢你的参与。', 'success');
    showSuccess('你的答案已经提交成功。每一份认真回答，都会让这份调查更有温度。');
    window.scrollTo({ top: successPanel.offsetTop - 24, behavior: 'smooth' });
  } catch (error) {
    console.error(error);
    setPending(false);
    showMailFallback(answers, meta);
    setStatus('自动投递暂时不可用。你的答案已保留，请选择邮件发送或重新提交。', 'notice');
  }
}

function showSuccess(message) {
  form.hidden = true;
  successPanel.hidden = false;
  successMessage.textContent = message;
}

function restartSurvey() {
  sessionStorage.removeItem(submissionKey(state.submissionId));
  sessionStorage.removeItem(SESSION_ID_KEY);
  localStorage.removeItem(DRAFT_KEY);
  state.submissionId = getSubmissionId();
  state.answers = {};
  form.reset();
  form.hidden = false;
  successPanel.hidden = true;
  mailFallback.hidden = true;
  clearMissingQuestionState();
  setStatus('', '');
  updateProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showMailFallback(answers, meta) {
  mailSendLink.href = buildMailtoUrl(answers, formConfig.formEmail, meta);
  mailFallback.hidden = false;
  mailFallback.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function retrySubmission() {
  mailFallback.hidden = true;
  form.requestSubmit();
}

async function copyAnswerSummary() {
  const body = decodeURIComponent(mailSendLink.href.split('&body=')[1] ?? '');

  try {
    await navigator.clipboard.writeText(body);
    setStatus('答案已复制，可以粘贴到邮件中发送。', 'success');
  } catch {
    setStatus('复制失败，请点击“用邮箱发送答案”直接发送。', 'notice');
  }
}

function markMissingQuestions(missing) {
  surveyQuestions.forEach((question) => {
    markQuestionValidity(question.id, !missing.includes(question.id));
  });
}

function markQuestionValidity(questionId, isValid) {
  const card = questionsRoot.querySelector(`[data-question-id="${questionId}"]`);
  if (!card) return;

  card.classList.toggle('is-invalid', !isValid);
  card.querySelectorAll('input, select, textarea').forEach((control) => {
    control.setAttribute('aria-invalid', String(!isValid));
  });
}

function clearMissingQuestionState() {
  questionsRoot.querySelectorAll('.question-card.is-invalid').forEach((card) => {
    card.classList.remove('is-invalid');
    card.querySelectorAll('[aria-invalid="true"]').forEach((control) => {
      control.removeAttribute('aria-invalid');
    });
  });
}

function focusQuestion(questionId) {
  const card = questionsRoot.querySelector(`[data-question-id="${questionId}"]`);
  const control = card?.querySelector('input, select, textarea');
  if (!control) return;

  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  window.setTimeout(() => control.focus({ preventScroll: true }), 240);
}

function setPending(isPending) {
  submitButton.disabled = isPending;
  submitButton.classList.toggle('is-pending', isPending);
  submitButton.querySelector('span').textContent = isPending ? '正在提交…' : '提交问卷';
}

function setStatus(message, type) {
  formStatus.textContent = message;
  formStatus.className = 'form-status';
  if (type) formStatus.classList.add(`is-${type}`);
}

function saveDraft() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(state.answers));
  } catch {
    // Draft persistence is optional; submission still works without storage.
  }
}

function restoreDraft() {
  let draft;
  try {
    draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}');
  } catch {
    localStorage.removeItem(DRAFT_KEY);
    return;
  }

  if (!draft || typeof draft !== 'object') return;

  surveyQuestions.forEach((question) => {
    const value = draft[question.id];
    if (value == null) return;

    if (question.type === 'checkbox' && Array.isArray(value)) {
      value.forEach((selectedValue) => {
        const input = form.querySelector(
          `input[name="${question.id}"][value="${CSS.escape(selectedValue)}"]`
        );
        if (input) input.checked = true;
      });
      return;
    }

    Object.entries(form.elements).forEach(([name, control]) => {
      if (name !== question.id) return;

      if (control instanceof RadioNodeList) {
        [...control].forEach((input) => {
          input.checked = input.value === String(value);
        });
        return;
      }

      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
        control.value = String(value);
      }

      if (control instanceof HTMLTextAreaElement) {
        control.value = String(value);
        const count = document.querySelector(`[data-count-for="${question.id}"]`);
        if (count) count.textContent = `${control.value.length} / ${question.maxlength}`;
      }
    });
  });
}

function toSafeId(value) {
  return String(value).replace(/[^\w\u4e00-\u9fa5-]/g, '-');
}
