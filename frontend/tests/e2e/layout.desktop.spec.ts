import { expect, test } from '@playwright/test';

test('desktop sidebar collapses without empty group labels', async ({ page }) => {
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

test('content scroll leaves the header and sidebar stationary', async ({ page }) => {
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

test('hovered compact links remain distinct from the active link', async ({ page }) => {
    await page.goto('/portfolio');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    const investments = page.getByRole('link', { name: 'Investments' });
    const portfolio = page.getByRole('link', { name: 'Portfolio' });
    await investments.hover();
    await expect(portfolio).toHaveAttribute('aria-current', 'page');
    await expect(investments).not.toHaveAttribute('aria-current', 'page');
    await expect
        .poll(async () => {
            const a = await investments.boundingBox();
            const b = await portfolio.boundingBox();
            if (!a || !b) return -1;
            return b.y - a.y - a.height;
        })
        .toBeGreaterThanOrEqual(4);
    await expect
        .poll(async () => {
            const a = await investments.evaluate(
                (element) => getComputedStyle(element).backgroundColor,
            );
            const b = await portfolio.evaluate(
                (element) => getComputedStyle(element).backgroundColor,
            );
            return a !== b;
        })
        .toBe(true);
    await expect(investments).toHaveCSS('width', '40px');
});

test('language control preserves keyboard focus indication', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Collapse sidebar' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('combobox', { name: 'Choose language' })).toBeFocused();
    await expect(page.locator('.language-control')).not.toHaveCSS('outline-style', 'none');
});

test('sidebar behavior matches the tablet breakpoint when resizing', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto('/dashboard');

    const sidebar = page.locator('#lab-sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).not.toHaveAttribute('inert', '');
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();

    await page.setViewportSize({ width: 767, height: 900 });
    await expect(sidebar).toHaveAttribute('inert', '');
    await expect(sidebar).toBeHidden();
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(sidebar).toBeVisible();

    await page.setViewportSize({ width: 768, height: 900 });
    await expect(sidebar).toBeVisible();
    await expect(sidebar).not.toHaveAttribute('inert', '');
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
});
