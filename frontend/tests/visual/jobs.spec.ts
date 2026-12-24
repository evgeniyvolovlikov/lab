import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    for (const screen of ['list', 'detail'] as const) {
        test(`jobs ${screen} in ${theme} theme`, async ({ page }) => {
            await page.addInitScript((selectedTheme) => {
                localStorage.setItem('lab.theme', selectedTheme);
                localStorage.setItem('lab.language', 'en');
            }, theme);
            await page.goto(screen === 'list' ? '/jobs' : '/jobs/python-backend');
            await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
            if (screen === 'list') {
                await expect(page.getByText('Vacancies found: 12')).toBeVisible();
                await expect(
                    page.getByRole('link', { name: 'Python Backend Developer', exact: true }),
                ).toBeVisible();
            } else {
                await expect(
                    page.getByRole('heading', { name: 'Python Backend Developer', exact: true }),
                ).toBeVisible();
            }
            await page.mouse.move(0, 0);
            await test.info().attach('render', {
                body: await page.screenshot({
                    animations: 'disabled',
                    caret: 'hide',
                    scale: 'css',
                }),
                contentType: 'image/png',
            });
            await expect(page).toHaveScreenshot(`jobs-${screen}-${theme}.png`);
        });
    }
}
