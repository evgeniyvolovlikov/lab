import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`blog layout in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
            localStorage.setItem('lab.language', 'en');
        }, theme);
        await page.goto('/blog');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(
            page.getByRole('heading', { name: 'How the stock exchange works' }),
        ).toBeVisible();
        await expect(page.getByLabel('Category', { exact: true })).toBeEnabled();
        await page.mouse.move(0, 0);
        // Include the actual render in the report, including passing comparisons.
        await test.info().attach('render', {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }),
            contentType: 'image/png',
        });
        await expect(page).toHaveScreenshot(`blog-${theme}.png`);
    });
}
