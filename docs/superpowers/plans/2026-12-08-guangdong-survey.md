# 广东主题二维码问卷 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish a mobile-first Guangdong survey on GitHub Pages, collect responses through FormSubmit, and generate a QR code plus printable A4 poster.

**Architecture:** A dependency-free static site uses ES modules for survey data, pure validation/payload helpers, and browser UI behavior. Node's built-in test runner verifies pure logic; Playwright verifies the rendered workflow. GitHub Pages serves the final public HTTPS site.

**Tech Stack:** HTML, CSS, browser JavaScript, Node.js test runner, Playwright, FormSubmit AJAX, GitHub Pages.

---

### Task 1: Project scaffold and failing core tests

**Files:**
- Create: `package.json`
- Create: `tests/core.test.js`

- [ ] **Step 1: Create the package manifest**

```json
{
  "name": "guangdong-survey",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "test": "node --test",
    "serve": "npx http-server . -p 4173 -c-1"
  }
}
```

- [ ] **Step 2: Write failing tests for validation and submission payloads**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAnswers, buildSubmissionPayload } from '../assets/core.js';

test('validateAnswers reports required questions that are missing', () => {
  const answers = { ageGroup: '18-24', relation: '' };
  assert.deepEqual(validateAnswers(answers), ['relation', 'city', 'overallScore']);
});

test('buildSubmissionPayload uses Chinese labels and ignores draft fields', () => {
  const payload = buildSubmissionPayload({
    ageGroup: '18-24',
    relation: '曾到访广东',
    city: '广州',
    overallScore: '5',
    foods: ['早茶', '烧鹅'],
    foodInterest: '5',
    culture: ['粤剧'],
    travelType: '城市漫游',
    recommendation: ['美食'],
    serviceScore: '4',
    revisit: '愿意',
    message: '烟火气很足'
  }, {
    formEmail: '2232240171@qq.com'
  }, {
    submittedAt: '2026-12-08 20:00:00',
    submissionId: 'survey-123',
    pageUrl: 'https://example.github.io/guangdong-survey/'
  });

  assert.equal(payload._subject, '广东主题调查问卷｜新回复');
  assert.equal(payload._template, 'table');
  assert.equal(payload['年龄段'], '18-24');
  assert.equal(payload['最熟悉的广东城市'], '广州');
  assert.equal(payload['广东美食偏好'], '早茶、烧鹅');
  assert.equal(payload['提交编号'], 'survey-123');
});
```

- [ ] **Step 3: Run the test and confirm the expected missing-module failure**

Run: `npm test`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `assets/core.js`.

### Task 2: Pure survey logic

**Files:**
- Create: `assets/core.js`
- Test: `tests/core.test.js`

- [ ] **Step 1: Implement required-question validation**

```js
const REQUIRED_KEYS = [
  'ageGroup',
  'relation',
  'city',
  'overallScore',
  'foods',
  'foodInterest',
  'culture',
  'travelType',
  'recommendation',
  'serviceScore',
  'revisit',
  'message'
];

export function validateAnswers(answers) {
  return REQUIRED_KEYS.filter((key) => {
    const value = answers[key];
    return Array.isArray(value) ? value.length === 0 : !String(value ?? '').trim();
  });
}
```

- [ ] **Step 2: Implement the FormSubmit payload builder**

```js
const FIELD_LABELS = {
  ageGroup: '年龄段',
  relation: '与广东的关系',
  city: '最熟悉的广东城市',
  overallScore: '城市整体印象评分',
  foods: '广东美食偏好',
  foodInterest: '饮食文化兴趣评分',
  culture: '感兴趣的岭南文化',
  travelType: '偏好的旅行类型',
  recommendation: '最值得推荐的内容',
  serviceScore: '文旅服务满意度',
  revisit: '再次到访意愿',
  message: '你心中的广东'
};

export function buildSubmissionPayload(answers, config, meta) {
  const payload = {
    _subject: '广东主题调查问卷｜新回复',
    _template: 'table',
    _captcha: 'false',
    _honey: '',
    '提交编号': meta.submissionId,
    '提交时间': meta.submittedAt,
    '页面地址': meta.pageUrl
  };

  for (const [key, label] of Object.entries(FIELD_LABELS)) {
    payload[label] = Array.isArray(answers[key])
      ? answers[key].join('、')
      : String(answers[key] ?? '');
  }

  return payload;
}
```

- [ ] **Step 3: Run tests and confirm both pass**

Run: `npm test`

Expected: 2 tests pass, 0 failures.

### Task 3: Survey content and page structure

**Files:**
- Create: `assets/survey-data.js`
- Create: `assets/form-config.js`
- Create: `index.html`

- [ ] **Step 1: Encode all 12 required questions and their options in `survey-data.js`**

The export is `surveyQuestions`, an ordered array. Each item has `id`, `type`, `title`, `hint`, `required`, and either `options` or `scale`.

- [ ] **Step 2: Centralize the FormSubmit email and public URL in `form-config.js`**

```js
export const formConfig = {
  formEmail: '2232240171@qq.com',
  formEndpoint: 'https://formsubmit.co/ajax/2232240171@qq.com'
};
```

- [ ] **Step 3: Create semantic page regions**

`index.html` contains a compact photo header, privacy note, progress bar, survey form mount point, submit status area, and a success panel template. It loads `assets/app.js` as a module.

- [ ] **Step 4: Validate the HTML has 12 rendered question articles in a browser**

Run the local server and inspect the page; expected: one form with 12 question cards and no console errors.

### Task 4: Responsive visual design and real Guangdong image

**Files:**
- Create: `assets/styles.css`
- Create: `assets/guangdong.jpg`
- Create: `assets/ATTRIBUTIONS.md`

- [ ] **Step 1: Download a reusable Guangdong city photo from Wikimedia Commons**

Save it as `assets/guangdong.jpg`; record author, source page, and license in `ATTRIBUTIONS.md`.

- [ ] **Step 2: Implement the visual system**

Use Canton red `#b7352d`, teal `#126b68`, ink `#1d2a2a`, paper `#f6f2ea`, and a restrained photo band. Use 8px maximum card radius, no decorative gradient orbs, and 44px minimum control height.

- [ ] **Step 3: Implement 360px, tablet, and desktop layouts**

At 360px, all fields stack to one column; desktop may use two columns only inside option groups. No horizontal scrolling, clipping, or text overlap.

- [ ] **Step 4: Verify layout in browser at 360x800, 390x844, 768x1024, and 1440x1000**

Expected: no element extends beyond the viewport and headings remain fully visible.

### Task 5: Browser behavior, persistence, and submission

**Files:**
- Create: `assets/app.js`
- Modify: `assets/core.js`
- Modify: `tests/core.test.js`

- [ ] **Step 1: Add failing tests for answer normalization and duplicate-submit keys**

```js
test('normalizeAnswers trims text and turns checkboxes into arrays', () => {
  assert.deepEqual(normalizeAnswers({ message: '  广东  ', foods: '早茶' }), {
    message: '广东',
    foods: ['早茶']
  });
});

test('submissionKey changes only when the submission id changes', () => {
  assert.equal(submissionKey('abc'), 'guangdong-survey-submitted:abc');
  assert.notEqual(submissionKey('abc'), submissionKey('def'));
});
```

- [ ] **Step 2: Run tests and confirm the two new tests fail because the helpers are missing**

Run: `npm test`

Expected: FAIL with `normalizeAnswers is not a function`.

- [ ] **Step 3: Implement the two helpers and rerun tests**

Run: `npm test`

Expected: 4 tests pass, 0 failures.

- [ ] **Step 4: Implement rendering and interaction**

`app.js` renders every question from `surveyQuestions`, updates progress from required IDs, restores and saves a debounced `localStorage` draft, focuses the first invalid field, and clears the draft after success.

- [ ] **Step 5: Implement FormSubmit AJAX submission**

POST JSON to `formConfig.formEndpoint` with `Accept: application/json`. Disable the submit button while pending. On success, call `sessionStorage.setItem(submissionKey(id), '1')`, clear draft, and show the success panel. On failure, keep answers and show a retry message.

- [ ] **Step 6: Implement no-JavaScript fallback and duplicate-session state**

The document contains a `<noscript>` notice. If a submitted marker exists for the current 24-hour submission id, the success panel replaces the form.

### Task 6: QR code and A4 poster

**Files:**
- Create: `scripts/generate-qr.mjs`
- Create: `poster.html`
- Create: `qr.png`
- Create: `assets/poster.css`

- [ ] **Step 1: Add a QR generation script**

Use the `qrcode` npm package to encode the final GitHub Pages URL at 960px with high error correction.

- [ ] **Step 2: Build the A4 poster**

The poster contains the title “说说你心中的广东”, a one-sentence invitation, the QR image, the public URL as text, and “匿名填写 · 约 3 分钟”.

- [ ] **Step 3: Decode the generated QR**

Use a QR reader or `zbarimg` to confirm the decoded value exactly matches the GitHub Pages URL.

- [ ] **Step 4: Print preview the poster**

Expected: one A4 page, QR not cropped, title and URL readable at 100%.

### Task 7: End-to-end verification

**Files:**
- Create: `tests/e2e.spec.js`
- Create: `playwright.config.js`

- [ ] **Step 1: Add browser tests for required validation and successful submission**

Route the FormSubmit request in Playwright. Assert that incomplete submission focuses the first missing field, complete submission produces the success panel, and the request JSON contains all 12 labelled answers.

- [ ] **Step 2: Run automated tests**

Run: `npm test && npx playwright test`

Expected: all unit and end-to-end tests pass with 0 failures.

- [ ] **Step 3: Inspect screenshots at four target viewports**

Expected: no overlap, clipping, or horizontal scroll; the primary form is visible immediately on mobile.

### Task 8: GitHub Pages publication

**Files:**
- Create: `.gitignore`
- Create: `README.md`

- [ ] **Step 1: Add repository documentation**

README includes local run steps, FormSubmit activation note, response destination, privacy statement, and QR regeneration command.

- [ ] **Step 2: Initialize Git and commit the verified project**

```bash
git init -b main
git add .
git commit -m "feat: publish Guangdong survey form"
```

- [ ] **Step 3: Create the public GitHub repository and push**

```bash
gh repo create guangdong-survey --public --source=. --remote=origin --push
```

- [ ] **Step 4: Enable GitHub Pages from the main branch root**

Use the GitHub CLI or repository settings. Confirm the Pages deployment reaches `built` status.

- [ ] **Step 5: Regenerate the QR from the final Pages URL**

Run `node scripts/generate-qr.mjs <final-pages-url>`, commit the generated `qr.png`, and push.

- [ ] **Step 6: Verify the public site**

Open the Pages URL in a browser, complete one test submission, and confirm the success state. Tell the user to activate FormSubmit from the QQ mailbox and delete the test response.

## Self-Review

- Spec coverage: all 12 questions, mobile layout, FormSubmit delivery, privacy, duplicate handling, QR poster, GitHub Pages, and viewport tests are represented.
- Placeholder scan: no implementation placeholders remain; the QR generator receives the final URL at build time.
- Type consistency: `validateAnswers`, `normalizeAnswers`, `buildSubmissionPayload`, `submissionKey`, and `formConfig` are named consistently across tasks.
