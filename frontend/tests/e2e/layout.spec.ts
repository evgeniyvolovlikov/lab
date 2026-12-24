import { expect, test } from '@playwright/test';

test('theme remains selected after reload', async ({ page }) => {
    await page.goto('/dashboard');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
});

test('settings icon is available as an SVG asset', async ({ page }) => {
    const response = await page.request.get('/icons/settings.svg');
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/svg+xml');
});

test('mobile sidebar closes via Escape and outside click while protecting covered content', async ({
    page,
}) => {
    await page.setViewportSize({ width: 393, height: 800 });
    await page.goto('/dashboard');
    const toggle = page.getByRole('button', { name: 'Expand sidebar' });
    await toggle.click();
    await expect(page.locator('main')).toHaveAttribute('inert', '');
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(page.locator('main')).not.toHaveAttribute('inert', '');
    await toggle.click();
    await page.locator('.sidebar-dismiss').click({ position: { x: 370, y: 120 } });
    await expect(toggle).toBeFocused();
    await expect(page.locator('main')).not.toHaveAttribute('inert', '');
});
