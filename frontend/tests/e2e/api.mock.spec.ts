import { expect, test } from '@playwright/test';

test('MSW intercepts the health endpoint before the application starts', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    const response = await page.evaluate(async () => {
        const response = await fetch('/api/health');
        return { status: response.status, body: await response.json() };
    });
    expect(response).toEqual({ status: 200, body: { status: 'ok', source: 'mock' } });
});
