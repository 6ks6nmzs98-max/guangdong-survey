import { expect, test } from '@playwright/test';

const viewports = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 1000 }
];

for (const viewport of viewports) {
  test(`layout stays inside ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#survey-title')).toBeVisible();

    const metrics = await page.evaluate(() => {
      const overflow = [...document.querySelectorAll('body *')]
        .filter((element) => {
          const style = getComputedStyle(element);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          if (element.closest('[aria-hidden="true"]')) return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1);
        })
        .slice(0, 10)
        .map((element) => ({
          tag: element.tagName,
          className:
            typeof element.className === 'string' ? element.className : '',
          text: element.textContent?.trim().slice(0, 60)
        }));

      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth,
        surveyTop: document.querySelector('#survey-title').getBoundingClientRect().top,
        overflow
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(metrics.overflow).toEqual([]);
    expect(metrics.surveyTop).toBeLessThan(viewport.height);

    await page.screenshot({
      path: `artifacts/${viewport.name}.png`,
      fullPage: true
    });
  });
}
