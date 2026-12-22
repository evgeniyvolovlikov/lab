import { expect, test } from '@playwright/test';

test('desktop sidebar collapses without empty group labels', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop sidebar only');
    await page.goto('/market');
    const sidebar = page.locator('#lab-sidebar');
    const width = await sidebar.evaluate((element) => element.clientWidth);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(sidebar.locator('.navigation-title')).toHaveCount(0);
    await expect.poll(() => sidebar.evaluate((element) => element.clientWidth)).toBeLessThan(width);
    const market = sidebar.getByRole('link', { name: 'Market' });
    await expect(market).toBeVisible();
    await expect
        .poll(async () => {
            const link = await market.boundingBox();
            const icon = await market.locator('app-icon').boundingBox();
            if (!link || !icon) return Infinity;
            return Math.abs(link.x + link.width / 2 - icon.x - icon.width / 2);
        })
        .toBeLessThan(2);
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(sidebar.locator('.navigation-title')).toHaveCount(4);
});

test('content scroll leaves the header and sidebar stationary', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop layout only');
    await page.goto('/portfolio');
    const header = page.locator('app-header');
    const sidebar = page.locator('#lab-sidebar');
    const main = page.getByRole('main');
    const headerBefore = await header.boundingBox();
    const sidebarBefore = await sidebar.boundingBox();
    await main.evaluate((element) => {
        const spacer = document.createElement('div');
        spacer.style.height = '2000px';
        element.append(spacer);
        element.scrollTop = 500;
    });
    await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await header.boundingBox()).toEqual(headerBefore);
    expect(await sidebar.boundingBox()).toEqual(sidebarBefore);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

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
