import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('creates, renames and deletes categories with persistent mock storage', async ({ page }) => {
    await page.goto('/algorithms');
    await expect(page.getByRole('link', { name: /Searching/ })).toBeVisible();
    await page.getByRole('button', { name: 'New category' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Trie');
    await page.getByLabel('Description', { exact: true }).fill('Prefix trees');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Trie' })).toBeVisible();
    const detailUrl = page.url();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Trie' })).toBeVisible();
    await page.getByRole('button', { name: 'Edit category' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Prefix Trees');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Prefix Trees' })).toBeVisible();
    expect(page.url()).toBe(detailUrl);
    await page.getByRole('link', { name: 'All categories' }).click();
    await expect(page).toHaveURL(/\/algorithms$/);
    await expect(page.getByRole('tab', { name: 'Categories' })).toBeVisible();
    await page.getByRole('searchbox').fill('Prefix Trees');
    await expect(page.getByRole('link', { name: /Prefix Trees/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Searching/ })).toHaveCount(0);
    await page.getByRole('link', { name: /Prefix Trees/ }).click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete category' }).click();
    await expect(page).toHaveURL(/\/algorithms$/);
    await page.reload();
    await expect(page.getByRole('link', { name: /Prefix Trees/ })).toHaveCount(0);
});

test('filters materials and blocks deletion of linked categories', async ({ page }) => {
    await page.goto('/algorithms');
    await page.getByRole('tab', { name: 'Algorithms', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Binary Search' })).toBeVisible();
    await page.getByRole('tab', { name: 'Data Structures' }).click();
    await expect(page.getByRole('heading', { name: 'Singly Linked List' })).toBeVisible();
    await page.getByRole('tab', { name: 'Problems' }).click();
    await expect(
        page.getByRole('heading', { name: 'Find a target in a sorted array' }),
    ).toBeVisible();
    await page.getByRole('tab', { name: 'Categories' }).click();
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('link', { name: /Searching/ }).click();
    await expect(page.getByRole('heading', { name: 'Binary Search' })).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete category' }).click();
    await expect(page.getByRole('alert')).toContainText('Move linked materials');
});
