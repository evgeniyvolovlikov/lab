import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`blog lists dialog in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
            localStorage.setItem('lab.language', 'ru');
        }, theme);
        await page.goto('/blog');
        await page.getByRole('button', { name: 'Управление справочниками' }).click();
        const modal = page.getByRole('dialog', { name: 'Управление справочниками' });
        await expect(modal.getByText('Конспект книги', { exact: true })).toBeVisible();
        await page.mouse.move(0, 0);
        await test.info().attach('render', {
            body: await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }),
            contentType: 'image/png',
        });
        await expect(page).toHaveScreenshot(`blog-lists-${theme}.png`);
    });
}
