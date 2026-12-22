import { expect, test } from '@playwright/test';

test('captures the expanded layout in both themes', async ({ page, isMobile }, testInfo) => {
    await page.goto('/market');
    if (isMobile) {
        await page.getByRole('button', { name: 'Expand sidebar' }).click();
    }
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    for (const theme of ['light', 'dark'] as const) {
        if (theme === 'dark') {
            await page.getByRole('button', { name: 'Switch to dark theme' }).click();
        }
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await testInfo.attach(`market-${theme}`, {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide' }),
            contentType: 'image/png',
        });
    }
});
