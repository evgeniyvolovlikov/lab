import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('creates a draft, previews Markdown, edits and finds the material through MSW', async ({
    page,
}) => {
    await page.goto('/blog');
    await page.getByRole('link', { name: 'New material' }).click();
    await expect(page).toHaveURL(/\/blog\/new$/);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Required fields');

    await page.getByLabel('Title', { exact: true }).fill('My first material');
    await page.getByLabel('Summary', { exact: true }).fill('Created in the mock editor');
    await page.getByLabel('Category', { exact: true }).selectOption('python');
    await page.getByLabel('Material type', { exact: true }).selectOption('note');
    await page.getByLabel('Tags (comma-separated)', { exact: true }).fill('Python, Example');
    await page.getByLabel('Markdown', { exact: true }).fill('# Example\n\n**Content**');
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Example', exact: true })).toBeVisible();
    await expect(page.locator('app-markdown-viewer strong')).toHaveText('Content');
    await page.getByRole('button', { name: 'Split', exact: true }).click();
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(
        page.getByRole('heading', { name: 'My first material', exact: true }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Edit material' }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('My first material');
    await page.getByLabel('Title', { exact: true }).fill('Edited material');
    await page.getByLabel('Material status', { exact: true }).selectOption('published');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Edited material', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Back to knowledge base' }).click();
    await page.getByRole('searchbox').fill('Edited material');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Edited material' })).toBeVisible();
});

test('warns before discarding unsaved changes in route navigation', async ({ page }) => {
    await page.goto('/blog/new');
    await page.getByLabel('Title', { exact: true }).fill('Unsaved');
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/blog\/new$/);
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Unsaved');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/blog$/);
});
