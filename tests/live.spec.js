import { expect, test } from '@playwright/test';

const liveUrl = process.env.LIVE_URL;

test.skip(!liveUrl, 'Set LIVE_URL to verify the published GitHub Pages site.');
test.setTimeout(90_000);

test('published survey is reachable and renders all questions', async ({ page }) => {
  await page.goto(liveUrl, { waitUntil: 'commit', timeout: 60_000 });

  await expect(page).toHaveTitle(/广东.*问卷/);
  await expect(page.getByTestId('question-card')).toHaveCount(12);
  await expect(page.locator('#survey-title')).toBeVisible();
  await expect(page.getByRole('button', { name: '提交问卷' })).toBeVisible();
});

test('published poster loads the live QR and public URL', async ({ page }) => {
  await page.goto(new URL('poster.html', liveUrl).href, {
    waitUntil: 'commit',
    timeout: 60_000
  });

  await expect(page.locator('#public-url')).toHaveText(liveUrl);
  await expect
    .poll(() =>
      page.locator('.qr-image').evaluate((image) => image.complete && image.naturalWidth > 0)
    )
    .toBe(true);
});
