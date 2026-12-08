import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMailtoUrl,
  buildSubmissionPayload,
  normalizeAnswers,
  submissionKey,
  validateAnswers
} from '../assets/core.js';

test('validateAnswers reports required questions that are missing', () => {
  const answers = { ageGroup: '18-24', relation: '' };
  assert.deepEqual(validateAnswers(answers), [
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
  ]);
});

test('buildSubmissionPayload uses Chinese labels and ignores draft fields', () => {
  const payload = buildSubmissionPayload(
    {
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
    },
    {
      formEmail: '2232240171@qq.com'
    },
    {
      submittedAt: '2026-12-08 20:00:00',
      submissionId: 'survey-123',
      pageUrl: 'https://example.github.io/guangdong-survey/'
    }
  );

  assert.equal(payload._subject, '广东主题调查问卷｜新回复');
  assert.equal(payload._template, 'table');
  assert.equal(payload['年龄段'], '18-24');
  assert.equal(payload['最熟悉的广东城市'], '广州');
  assert.equal(payload['广东美食偏好'], '早茶、烧鹅');
  assert.equal(payload['提交编号'], 'survey-123');
});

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

test('buildMailtoUrl includes the destination, subject and every answer', () => {
  const url = buildMailtoUrl(
    {
      ageGroup: '25-34',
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
    },
    '2232240171@qq.com',
    {
      submittedAt: '2026-12-08 20:00:00',
      pageUrl: 'https://example.github.io/guangdong-survey/'
    }
  );

  assert.match(url, /^mailto:2232240171%40qq\.com\?/);
  assert.match(url, /subject=/);
  assert.match(url, /body=/);
  assert.match(decodeURIComponent(url), /广东美食偏好：早茶、烧鹅/);
  assert.match(decodeURIComponent(url), /你心中的广东：烟火气很足/);
});
