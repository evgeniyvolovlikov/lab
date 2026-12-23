import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`market layout in ${theme} theme`, async ({ page, isMobile }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
            localStorage.setItem('lab.language', 'en');
        }, theme);
        await page.goto('/market');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        if (isMobile) {
            await page.getByRole('button', { name: 'Expand sidebar' }).click();
            await page.getByRole('button', { name: 'Collapse sidebar' }).blur();
        }
        await page.mouse.move(0, 0);
        await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
        // Include the actual render in the report, including passing comparisons.
        await test.info().attach('render', {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }),
            contentType: 'image/png',
        });
        await expect(page).toHaveScreenshot(`market-${theme}.png`);
    });
}
