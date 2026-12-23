import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`problem detail in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selected) => {
            localStorage.setItem('lab.theme', selected);
            localStorage.setItem('lab.language', 'en');
        }, theme);
        await page.goto('/algorithms/topics/binary-search/problems/find-target');
        await expect(
            page.getByRole('heading', { name: 'Find a target in a sorted array', exact: true }),
        ).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await page.mouse.move(0, 0);
        await test
            .info()
            .attach('render', {
                body: await page.screenshot({
                    animations: 'disabled',
                    caret: 'hide',
                    scale: 'css',
                }),
                contentType: 'image/png',
            });
        await expect(page).toHaveScreenshot(`algorithm-problem-detail-${theme}.png`);
    });
}
