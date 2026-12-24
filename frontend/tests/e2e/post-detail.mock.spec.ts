import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('opens a material, reloads it and restores list filters', async ({ page }) => {
    await page.goto('/blog?type=tutorial');
    await page.getByRole('link', { name: 'Binary search in Python' }).click();
    await expect(page).toHaveURL(/\/blog\/2\?type=tutorial/);
    await expect(
        page.getByRole('heading', { name: 'Binary search in Python', exact: true }),
    ).toBeVisible();
    await expect(page.locator('pre code')).toContainText('def binary_search');
    await expect(page.getByRole('table')).toContainText('O(log n)');
    await page.reload();
    await expect(
        page.getByRole('heading', { name: 'Binary search in Python', exact: true }),
    ).toBeVisible();
    expect(
        (
            await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
                .analyze()
        ).violations,
    ).toEqual([]);
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Knowledge Base' })
        .click();
    await expect(page).toHaveURL(/\/blog\?type=tutorial/);
    await expect(page.getByLabel('Material type', { exact: true })).toHaveValue('tutorial');
});

test('missing material displays a not found state inside the layout', async ({ page }) => {
    await page.goto('/blog/missing');
    await expect(page.getByRole('heading', { name: 'Material not found' })).toBeVisible();
    await expect(
        page
            .getByRole('navigation', { name: 'Breadcrumbs' })
            .getByRole('link', { name: 'Knowledge Base' }),
    ).toBeVisible();
});

test('HTML examples in archived materials remain inert code', async ({ page }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
        if (new URL(request.url()).hostname === 'example.com') externalRequests.push(request.url());
    });
    await page.goto('/blog/12');
    await expect(page.locator('app-markdown-viewer code')).toContainText(
        '<img src=x onerror=alert(1)>',
    );
    await expect(
        page.locator('app-markdown-viewer img, app-markdown-viewer [onerror]'),
    ).toHaveCount(0);
    await expect(page.locator('app-markdown-viewer a')).toHaveCount(0);
    expect(externalRequests).toEqual([]);
});
