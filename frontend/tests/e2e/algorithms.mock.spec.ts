import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('creates, renames and deletes categories with persistent mock storage', async ({ page }) => {
    await page.goto('/algorithms');
    await expect(page.getByRole('link', { name: /Searching/ })).toBeVisible();
    await page.getByRole('button', { name: 'New category' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Trie');
    await page.getByLabel('Description', { exact: true }).fill('Prefix trees');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Trie' })).toBeVisible();
    const detailUrl = page.url();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Trie' })).toBeVisible();
    await page.getByRole('button', { name: 'Edit category' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Prefix Trees');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Prefix Trees' })).toBeVisible();
    expect(page.url()).toBe(detailUrl);
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Algorithms' })
        .click();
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

test('creates a topic in a category and persists its article and code', async ({ page }) => {
    await page.goto('/algorithms/categories/arrays');
    await page.getByRole('link', { name: 'New topic' }).click();
    await expect(page.getByRole('checkbox', { name: 'Arrays', exact: true })).toBeChecked();
    await page.locator('#topic-title').fill('Linear Search');
    await page.locator('#topic-summary').fill('Search each item.');
    await page.locator('#topic-theory').fill('## Steps\nInspect each element.');
    await page.locator('#topic-implementation').fill('def search(items):\n    return items[0]');
    await page.locator('#topic-status').selectOption('published');
    await page.locator('#topic-time').fill('O(n)');
    await page.locator('#topic-space').fill('O(1)');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Linear Search', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.locator('pre code')).toContainText('def search');
    await page.getByRole('link', { name: 'Edit topic' }).click();
    await page.locator('#topic-title').fill('Linear scan');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Linear scan', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Archive topic' }).click();
    await page.getByRole('button', { name: 'Restore as draft', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Archive topic' })).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete topic' }).click();
    await expect(page).toHaveURL(/\/algorithms\/categories\/arrays/);
    await expect(page.getByRole('heading', { name: 'Linear scan', exact: true })).toHaveCount(0);
});

test('navigates through category, topic, problem and multiple Python solutions', async ({
    page,
}) => {
    await page.goto('/algorithms/categories/arrays');
    await expect(page.getByRole('heading', { name: 'Problems', exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: 'Binary Search', exact: true }).click();
    await page.getByRole('link', { name: 'New problem' }).click();
    await expect(page.getByRole('checkbox', { name: 'Binary Search' })).toBeChecked();
    await page.locator('#problem-title').fill('Insertion position');
    await page.locator('#problem-description').fill('Find where the target belongs.');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Insertion position' })).toBeVisible();
    for (const title of ['Iterative', 'Recursive']) {
        await page.getByRole('button', { name: 'New solution' }).click();
        await page.locator('#solution-title').fill(title);
        await page.locator('#solution-code').fill('def solve(values):\n    return 0');
        await page.locator('#solution-status').selectOption('published');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    }
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Recursive', exact: true })).toBeVisible();
    await expect(page.locator('pre code')).toHaveCount(2);
    await page.getByRole('button', { name: 'Edit problem' }).click();
    await page.locator('#problem-status').selectOption('solved');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Solved', { exact: true })).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete problem' }).click();
    await expect(page.getByRole('alert')).toContainText('Delete linked solutions first');
    for (let i = 0; i < 2; i++) {
        page.once('dialog', (dialog) => dialog.accept());
        await page.getByRole('button', { name: 'Delete solution' }).first().click();
        await expect(page.getByRole('button', { name: 'Delete solution' })).toHaveCount(1 - i);
    }
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete problem' }).click();
    await expect(page.getByRole('heading', { name: 'Binary Search', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Insertion position' })).toHaveCount(0);
});
