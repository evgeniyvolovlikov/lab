import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
    test(`dashboard accessibility in ${theme} theme`, async ({ page, isMobile }) => {
        await page.goto('/dashboard');
        if (theme === 'dark') {
            await page.getByRole('button', { name: 'Switch to dark theme' }).click();
        }
        if (isMobile) {
            await page.getByRole('button', { name: 'Expand sidebar' }).click();
        }
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const result = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
        expect(result.violations).toEqual([]);
    });
}
