import { expect, test } from '@playwright/test';

test('changes the interface and title in three languages and persists the selection', async ({
    page,
    isMobile,
}) => {
    await page.goto('/portfolio');
    await expect(page.getByRole('heading', { name: 'Portfolio' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Choose language' }).selectOption('ru');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('heading', { name: 'Портфель' })).toBeVisible();
    await expect(page).toHaveTitle('Портфель | Lab');
    if (isMobile) {
        await page.getByRole('button', { name: 'Развернуть боковую панель' }).click();
    }
    await expect(page.getByRole('link', { name: 'Портфель' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    await page.getByRole('combobox', { name: 'Выбрать язык' }).selectOption('zh-CN');
    await expect(page.getByRole('heading', { name: '投资组合' })).toBeVisible();
    await expect(page).toHaveTitle('投资组合 | Lab');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('combobox', { name: '选择语言' })).toHaveValue('zh-CN');
    await page.getByRole('combobox', { name: '选择语言' }).selectOption('en');
    await expect(page.getByRole('heading', { name: 'Portfolio' })).toBeVisible();
    await expect(page).toHaveURL(/\/portfolio$/);
});
