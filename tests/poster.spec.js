import { expect, test } from '@playwright/test';

test('poster renders a scannable QR code and the live URL', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1400 });
  await page.goto('/poster.html');

  const expectedUrl = 'https://6ks6nmzs98-max.github.io/guangdong-survey/?v=4';
  const poster = page.locator('.poster');
  const qrImage = page.locator('.qr-image');

  await expect(page.locator('#public-url')).toHaveText(expectedUrl);
  await expect(qrImage).toBeVisible();
  await expect
    .poll(() => qrImage.evaluate((image) => image.complete && image.naturalWidth > 0))
    .toBe(true);

  const box = await poster.boundingBox();
  expect(box.width).toBeGreaterThan(790);
  expect(box.width).toBeLessThan(800);
  expect(box.height).toBeGreaterThan(1120);
  expect(box.height).toBeLessThan(1130);

  await page.screenshot({
    path: 'artifacts/poster.png',
    fullPage: true
  });

  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: 'artifacts/poster.pdf',
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true
  });
});
