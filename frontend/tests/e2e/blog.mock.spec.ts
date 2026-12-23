import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('filters, searches, paginates and restores posts through MSW', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.getByRole('heading', { name: 'Knowledge Base', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How the stock exchange works' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByText('Materials found: 10')).toBeVisible();

    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole('article')).toHaveCount(4);

    await page.getByRole('tab', { name: 'Drafts' }).click();
    await expect(page).toHaveURL(/status=draft$/);
    await expect(page.getByRole('article')).toHaveCount(3);
    await page.getByLabel('Category', { exact: true }).selectOption('python');
    await expect(page.getByRole('article')).toHaveCount(2);
    await page.getByLabel('Tag', { exact: true }).selectOption('Pandas');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Analyzing historical prices' })).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Category', { exact: true })).toHaveValue('python');
    await expect(page.getByLabel('Tag', { exact: true })).toHaveValue('Pandas');
    await expect(page.getByRole('heading', { name: 'Analyzing historical prices' })).toBeVisible();

    await page.getByRole('searchbox', { name: 'Search materials' }).fill('missing');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('No materials found.')).toBeVisible();

    await page.getByRole('button', { name: 'Reset filters' }).click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.getByRole('article')).toHaveCount(6);
    await page.getByRole('tab', { name: 'Archive' }).click();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.getByRole('heading', { name: 'Stack and queue exercises' })).toBeVisible();
});

test('blog works with keyboard navigation and has no detected accessibility violations', async ({
    page,
}) => {
    await page.goto('/blog?sort=oldest');
    await expect(page.getByRole('heading', { name: 'Pandas time series basics' })).toBeVisible();
    const tabs = page.getByRole('tablist');
    await tabs.getByRole('tab', { name: 'All', exact: true }).focus();
    await page.keyboard.press('End');
    await expect(tabs.getByRole('tab', { name: 'Archive' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    await expect(page.getByRole('article')).toHaveCount(2);

    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(results.violations).toEqual([]);
});

test('book summaries can be filtered across subjects and deep-linked', async ({ page }) => {
    await page.goto('/blog?type=book-summary');
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(
        page.getByRole('heading', { name: 'Grokking Algorithms — reading notes' }),
    ).toBeVisible();
    await expect(
        page.getByRole('heading', { name: 'The Intelligent Investor — reading notes' }),
    ).toBeVisible();
    await expect(page.getByLabel('Material type', { exact: true })).toHaveValue('book-summary');
    await page.getByLabel('Category', { exact: true }).selectOption('finance');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(
        page.getByRole('heading', { name: 'The Intelligent Investor — reading notes' }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Material type', { exact: true })).toHaveValue('book-summary');
    await expect(page.getByLabel('Category', { exact: true })).toHaveValue('finance');
    await expect(page.getByRole('article')).toHaveCount(1);
});
