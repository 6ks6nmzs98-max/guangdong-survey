import { expect, test } from '@playwright/test';

test('renders the complete survey and validates required answers', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/广东.*问卷/);
  await expect(page.getByTestId('question-card')).toHaveCount(12);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('心中的广东');

  await page.getByRole('button', { name: '提交问卷' }).click();
  await expect(page.getByRole('status')).toContainText('还有');
  await expect(page.locator('input[name="ageGroup"]').first()).toBeFocused();
});

test('submits all twelve labelled answers and shows the success state', async ({ page }) => {
  let submittedPayload;
  await page.route('https://formsubmit.co/ajax/**', async (route) => {
    submittedPayload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: 'true', message: 'ok' })
    });
  });

  await page.goto('/');

  await page.locator('label:has(input[name="ageGroup"][value="25-34"])').click();
  await page.locator('label:has(input[name="relation"][value="在粤学习或工作"])').click();
  await page.locator('select[name="city"]').selectOption('广州');
  await page.locator('label:has(input[name="overallScore"][value="5"])').click();
  await page.locator('label:has(input[name="foods"][value="早茶点心"])').click();
  await page.locator('label:has(input[name="foods"][value="烧鹅烧腊"])').click();
  await page.locator('label:has(input[name="foodInterest"][value="5"])').click();
  await page.locator('label:has(input[name="culture"][value="骑楼与老街"])').click();
  await page.locator('label:has(input[name="travelType"][value="城市漫游"])').click();
  await page.locator('label:has(input[name="recommendation"][value="美食"])').click();
  await page.locator('label:has(input[name="serviceScore"][value="4"])').click();
  await page.locator('label:has(input[name="revisit"][value="愿意"])').click();
  await page.locator('textarea[name="message"]').fill('开放、务实，也很有烟火气。');

  await page.getByRole('button', { name: '提交问卷' }).click();

  await expect(page.getByTestId('success-panel')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('提交成功');
  expect(submittedPayload).toMatchObject({
    年龄段: '25-34',
    '与广东的关系': '在粤学习或工作',
    最熟悉的广东城市: '广州',
    广东美食偏好: '早茶点心、烧鹅烧腊',
    '你心中的广东': '开放、务实，也很有烟火气。'
  });
  expect(Object.keys(submittedPayload)).toHaveLength(19);
});

test('offers a mail fallback when the form service is unavailable', async ({ page }) => {
  await page.route('https://formsubmit.co/ajax/**', async (route) => {
    await route.fulfill({
      status: 521,
      contentType: 'text/plain',
      body: 'error code: 521'
    });
  });

  await page.goto('/');

  await page.locator('label:has(input[name="ageGroup"][value="25-34"])').click();
  await page.locator('label:has(input[name="relation"][value="在粤学习或工作"])').click();
  await page.locator('select[name="city"]').selectOption('广州');
  await page.locator('label:has(input[name="overallScore"][value="5"])').click();
  await page.locator('label:has(input[name="foods"][value="早茶点心"])').click();
  await page.locator('label:has(input[name="foodInterest"][value="5"])').click();
  await page.locator('label:has(input[name="culture"][value="骑楼与老街"])').click();
  await page.locator('label:has(input[name="travelType"][value="城市漫游"])').click();
  await page.locator('label:has(input[name="recommendation"][value="美食"])').click();
  await page.locator('label:has(input[name="serviceScore"][value="4"])').click();
  await page.locator('label:has(input[name="revisit"][value="愿意"])').click();
  await page.locator('textarea[name="message"]').fill('开放、务实，也很有烟火气。');

  await page.getByRole('button', { name: '提交问卷' }).click();

  await expect(page.getByTestId('mail-fallback')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('自动投递暂时不可用');
  await expect(page.getByRole('link', { name: '用邮箱发送答案' })).toHaveAttribute(
    'href',
    /^mailto:2232240171%40qq\.com/
  );
  await expect(page.getByRole('button', { name: '重新提交' })).toBeVisible();
});
