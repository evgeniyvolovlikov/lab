import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`material detail in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
            localStorage.setItem('lab.language', 'en');
        }, theme);
        await page.goto('/blog/2');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(
            page.getByRole('heading', { name: 'Binary search in Python', exact: true }),
        ).toBeVisible();
        await expect(page.locator('pre code')).toContainText('def binary_search');
        await page.mouse.move(0, 0);
        await test.info().attach('render', {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }),
            contentType: 'image/png',
        });
        await expect(page).toHaveScreenshot(`post-detail-${theme}.png`);
    });
}
