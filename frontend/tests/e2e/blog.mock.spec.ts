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

test('list manager remains readable at narrow, tablet and desktop widths in Russian', async ({
    page,
}) => {
    await page.addInitScript(() => localStorage.setItem('lab.language', 'ru'));
    await page.goto('/blog');
    const trigger = page.getByRole('button', { name: 'Управление справочниками' });
    await trigger.focus();
    await trigger.click();
    const modal = page.getByRole('dialog', { name: 'Управление справочниками' });
    await expect(modal).toBeVisible();
    const longName = 'ОченьДлинноеНазваниеБезПробелов'.repeat(2);
    await modal.getByRole('button', { name: 'Новый тип материала', exact: true }).click();
    await modal.getByRole('textbox', { name: 'Название', exact: true }).fill(longName);
    await modal
        .locator('.classification-form')
        .getByRole('button', { name: 'Новый тип материала' })
        .click();
    await expect(modal.getByText(longName, { exact: true })).toBeVisible();

    for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const row = modal.locator('.entry').filter({ hasText: longName });
        await expect(row).toBeVisible();
        const geometry = await modal.evaluate((dialog, name) => {
            const row = Array.from(dialog.querySelectorAll('.entry')).find((item) =>
                item.textContent?.includes(name),
            )!;
            const label = row.querySelector('.entry-name')!.getBoundingClientRect();
            const buttons = Array.from(row.querySelectorAll('button'), (button) =>
                button.getBoundingClientRect(),
            );
            const bounds = dialog.getBoundingClientRect();
            return {
                withinViewport:
                    bounds.left >= 0 &&
                    bounds.right <= innerWidth &&
                    bounds.top >= 0 &&
                    bounds.bottom <= innerHeight,
                noHorizontalOverflow: dialog.scrollWidth <= dialog.clientWidth + 1,
                separated: label.right <= buttons[0]!.left && buttons[0]!.right <= buttons[1]!.left,
                readableWidth: label.width >= 80,
                touchTargets: buttons.every((button) => button.width >= 44 && button.height >= 44),
            };
        }, longName);
        expect(geometry, `viewport ${width}px`).toEqual({
            withinViewport: true,
            noHorizontalOverflow: true,
            separated: true,
            readableWidth: true,
            touchTargets: true,
        });
    }

    const search = modal.getByRole('searchbox', { name: 'Поиск по справочнику' });
    await search.fill('нетсовпадений');
    await expect(modal.getByText('Ничего не найдено.')).toBeVisible();
    await search.fill('конспект');
    await expect(modal.locator('.entry')).toHaveCount(1);
    await modal.getByRole('tab', { name: 'Типы', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(modal.getByRole('tab', { name: 'Категории', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    await expect(search).toHaveValue('');
    await page.keyboard.press('End');
    await expect(modal.getByRole('tab', { name: 'Теги', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();
    await expect(trigger).toBeFocused();
});

test('Russian reset button stays on one line and filters fit the viewport', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lab.language', 'ru'));
    await page.goto('/blog');
    const reset = page.getByRole('button', { name: 'Сбросить фильтры' });
    await expect(reset).toBeVisible();
    expect(await reset.evaluate((element) => getComputedStyle(element).whiteSpace)).toBe('nowrap');
    const geometry = await reset.evaluate((element) => {
        const select = element.parentElement!.querySelector('select')!;
        return {
            height: element.getBoundingClientRect().height,
            selectHeight: select.getBoundingClientRect().height,
            fits: element.parentElement!.scrollWidth <= element.parentElement!.clientWidth + 1,
        };
    });
    expect(Math.abs(geometry.height - geometry.selectHeight)).toBeLessThanOrEqual(1);
    expect(geometry.fits).toBe(true);
});

test('pins multiple materials across pages, persists through reload and respects filters', async ({
    page,
}) => {
    await page.goto('/blog?page=2');
    const material = page
        .getByRole('article')
        .filter({ has: page.getByRole('heading', { name: 'Pandas time series basics' }) });
    await material.getByRole('button', { name: 'Pin material: Pandas time series basics' }).click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.getByRole('article').first()).toContainText('Pandas time series basics');
    await page.getByRole('button', { name: 'Pin material: How the stock exchange works' }).click();
    await expect(
        page.getByRole('button', { name: 'Unpin material: How the stock exchange works' }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /^Unpin material:/ })).toHaveCount(2);
    await expect(page.getByRole('article').first()).toContainText('How the stock exchange works');
    await page.getByLabel('Category', { exact: true }).selectOption('python');
    await expect(page.getByRole('button', { name: /^Unpin material:/ })).toHaveCount(1);
    await page.getByRole('button', { name: 'Unpin material: Pandas time series basics' }).click();
    await expect(
        page.getByRole('button', { name: 'Pin material: Pandas time series basics' }),
    ).toBeVisible();
    await page.reload();
    await expect(
        page.getByRole('button', { name: 'Pin material: Pandas time series basics' }),
    ).toBeVisible();
});
