import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`algorithm topic edit in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
            localStorage.setItem('lab.language', 'en');
        }, theme);
        await page.goto('/algorithms/topics/binary-search/edit');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('heading', { name: 'Edit topic', exact: true })).toBeVisible();
        await page.mouse.move(0, 0);
        await test.info().attach('render', {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }),
            contentType: 'image/png',
        });
        await expect(page).toHaveScreenshot(`algorithm-topic-edit-${theme}.png`);
    });
}
