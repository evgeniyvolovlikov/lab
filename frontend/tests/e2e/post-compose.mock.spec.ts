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
    await expect(page.locator('#post-title-error')).toHaveText('Required field.');
    await expect(
        page.locator('app-field-feedback').filter({ has: page.locator('#post-title') }),
    ).toHaveAttribute('data-field-invalid', 'true');

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('My first material');
    await expect(page.locator('#post-title-error')).toHaveText('');
    await page
        .getByRole('textbox', { name: 'Summary', exact: true })
        .fill('Created in the mock editor');
    await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('python');
    await page.getByRole('combobox', { name: 'Material type', exact: true }).selectOption('note');
    await page.getByLabel('Tags (comma-separated)', { exact: true }).fill('Python, Example');
    await page
        .getByRole('textbox', { name: 'Markdown', exact: true })
        .fill('# Example\n\n**Content**');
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
    await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
        'My first material',
    );
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Edited material');
    await page
        .getByRole('combobox', { name: 'Material status', exact: true })
        .selectOption('published');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Edited material', exact: true })).toBeVisible();
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Knowledge Base' })
        .click();
    await page.getByRole('searchbox').fill('Edited material');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Edited material' })).toBeVisible();
});

test('warns before discarding unsaved changes in route navigation', async ({ page }) => {
    await page.goto('/blog/new');
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Unsaved');
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/blog\/new$/);
    await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Unsaved');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/blog$/);
});

test('persists creation, archiving, restoring and deletion in the mock database', async ({
    page,
}) => {
    await page.goto('/blog/new');
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Persistent reading note');
    await page
        .getByRole('textbox', { name: 'Summary', exact: true })
        .fill('Example of a reading note');
    await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('books');
    await page.getByRole('textbox', { name: 'Markdown', exact: true }).fill('# Reading notes');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Persistent reading note' })).toBeVisible();
    const detailUrl = page.url();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Persistent reading note' })).toBeVisible();
    await page.getByRole('button', { name: 'Archive material' }).click();
    await expect(page.getByRole('button', { name: 'Restore as draft' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Restore as draft' })).toBeVisible();
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Knowledge Base' })
        .click();
    await page.getByRole('tab', { name: 'Archive' }).click();
    await expect(page.getByRole('link', { name: 'Persistent reading note' })).toBeVisible();
    await page.getByRole('link', { name: 'Persistent reading note' }).click();
    await page.getByRole('button', { name: 'Restore as draft' }).click();
    await expect(page.getByRole('button', { name: 'Archive material' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Archive material' })).toBeVisible();
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('button', { name: 'Delete material' }).click();
    await expect(page.getByRole('heading', { name: 'Persistent reading note' })).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete material' }).click();
    await expect(page).toHaveURL(/\/blog\?status=archived$/);
    await page.goto(detailUrl);
    await expect(page.getByRole('heading', { name: 'Material not found' })).toBeVisible();
});

test('creates a blog category inline without losing draft content and persists it', async ({
    page,
}) => {
    await page.goto('/blog/new');
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Reading record');
    await page.getByRole('button', { name: 'New category' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Reading journal');
    await page
        .locator('.classification-form')
        .getByRole('button', { name: 'New category' })
        .click();
    await expect(
        page.getByRole('combobox', { name: 'Category', exact: true }).locator('option:checked'),
    ).toHaveText('Reading journal');
    await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
        'Reading record',
    );
    await page.getByRole('textbox', { name: 'Summary', exact: true }).fill('Summary');
    await page.getByRole('textbox', { name: 'Markdown', exact: true }).fill('# Notes');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Reading record' })).toBeVisible();
    await page.goto('/blog/new');
    await expect(
        page
            .getByRole('combobox', { name: 'Category', exact: true })
            .locator('option', { hasText: 'Reading journal' }),
    ).toHaveCount(1);
});

test('creates a custom material type and tag, links multiple categories and manages classifications', async ({
    page,
}) => {
    await page.goto('/blog/new');
    await page
        .getByRole('textbox', { name: 'Title', exact: true })
        .fill('Personal reading journal');
    await page.getByRole('textbox', { name: 'Summary', exact: true }).fill('My reading notes');
    await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('books');
    await page.getByText('Additional categories', { exact: true }).click();
    await page.getByRole('checkbox', { name: 'Personal', exact: true }).check();

    for (const [button, name] of [
        ['New material type', 'Reading diary'],
        ['New tag', 'Reading practice'],
    ] as const) {
        await page.getByRole('button', { name: button, exact: true }).click();
        await page.getByRole('textbox', { name: 'Name', exact: true }).fill(name);
        await page
            .locator('.classification-form')
            .getByRole('button', { name: button, exact: true })
            .click();
        await expect(page.locator('.classification-form')).toHaveCount(0);
    }
    await expect(
        page
            .getByRole('combobox', { name: 'Material type', exact: true })
            .locator('option:checked'),
    ).toHaveText('Reading diary');
    await expect(page.getByLabel('Tags (comma-separated)', { exact: true })).toHaveValue(
        'Reading practice',
    );
    await page.getByRole('textbox', { name: 'Markdown', exact: true }).fill('# Notes');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Personal reading journal' })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Reading diary', { exact: true })).toBeVisible();
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Knowledge Base' })
        .click();
    await page
        .getByRole('combobox', { name: 'Material type', exact: true })
        .selectOption({ label: 'Reading diary' });
    await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('personal');
    await expect(page.getByRole('article')).toHaveCount(1);
    await page.getByRole('button', { name: 'Manage lists' }).click();
    await page.getByRole('button', { name: 'Edit: Reading diary', exact: true }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Book journal');
    await page
        .locator('.classification-form')
        .getByRole('button', { name: 'Save', exact: true })
        .click();
    await expect(
        page.getByRole('button', { name: 'Edit: Book journal', exact: true }),
    ).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete: Book journal', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('This classification is used');
});
