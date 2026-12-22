import { expect, test } from '@playwright/test';

test('root opens login and preview opens dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    await page.getByRole('link', { name: 'Open dashboard (preview)' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('navigation updates the active link and opens the destination', async ({ page, isMobile }) => {
    await page.goto('/dashboard');
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    if (isMobile) {
        await page.getByRole('button', { name: 'Expand sidebar' }).click();
    }
    await navigation.getByRole('link', { name: 'Market', exact: true }).click();
    await expect(page).toHaveURL(/\/market$/);
    await expect(page.getByRole('heading', { name: 'Market' })).toBeVisible();
    if (isMobile) {
        await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
        await expect(navigation).toBeHidden();
        await page.getByRole('button', { name: 'Expand sidebar' }).click();
    }
    await expect(navigation.getByRole('link', { name: 'Market' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    await expect(navigation.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
        'aria-current',
        'page',
    );
});

test('unknown route displays the not-found page', async ({ page }) => {
    await page.goto('/unknown-route');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
