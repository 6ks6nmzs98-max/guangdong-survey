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

const MULTI_KEYS = new Set(['foods', 'culture', 'recommendation']);

export function validateAnswers(answers) {
  return REQUIRED_KEYS.filter((key) => {
    const value = answers[key];
    return Array.isArray(value) ? value.length === 0 : !String(value ?? '').trim();
  });
}

export function normalizeAnswers(rawAnswers) {
  return Object.fromEntries(
    Object.entries(rawAnswers).map(([key, value]) => {
      if (MULTI_KEYS.has(key)) {
        const values = Array.isArray(value) ? value : [value];
        return [
          key,
          values
            .map((item) => String(item ?? '').trim())
            .filter(Boolean)
        ];
      }

      return [key, String(value ?? '').trim()];
    })
  );
}

export function submissionKey(submissionId) {
  return `guangdong-survey-submitted:${submissionId}`;
}

export function buildMailtoUrl(answers, destination, meta) {
  const lines = [
    `提交时间：${meta.submittedAt}`,
    `页面地址：${meta.pageUrl}`,
    '',
    ...Object.entries(FIELD_LABELS).map(([key, label]) => {
      const value = Array.isArray(answers[key])
        ? answers[key].join('、')
        : String(answers[key] ?? '');
      return `${label}：${value}`;
    })
  ];

  const subject = '广东主题调查问卷｜问卷答复';
  const body = lines.join('\n');
  return `mailto:${encodeURIComponent(destination)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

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
