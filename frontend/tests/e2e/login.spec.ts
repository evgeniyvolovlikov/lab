import { expect, test } from '@playwright/test';

test('login form is centered, responsive and does not submit credentials', async ({ page }) => {
    await page.goto('/login');

    const container = page.locator('.login-content');
    const avatar = page.locator('app-image.login-avatar');
    const login = page.getByLabel('Login or email', { exact: true });
    const password = page.getByLabel('Password', { exact: true });

    await expect(avatar).toHaveCSS('width', '96px');
    await expect(avatar).toHaveCSS('height', '96px');
    await expect(password).toHaveAttribute('type', 'password');
    await expect(login).toHaveAttribute('autocomplete', 'username');
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect
        .poll(async () => {
            const box = await container.boundingBox();
            const viewport = page.viewportSize();
            if (!box || !viewport) return Infinity;
            return Math.max(
                Math.abs(box.x + box.width / 2 - viewport.width / 2),
                Math.abs(box.y + box.height / 2 - viewport.height / 2),
            );
        })
        .toBeLessThan(2);

    await login.fill('demo@example.test');
    await password.fill('demo-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(login).toHaveValue('demo@example.test');
    await expect(password).toHaveValue('demo-password');
});

test('login respects stored language and dark theme', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('lab.theme', 'dark');
        localStorage.setItem('lab.language', 'ru');
    });
    await page.goto('/login');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByLabel('Логин или почта')).toBeVisible();
    await expect(page.getByLabel('Пароль', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible();
});

test('login inputs and button use an inset focus outline', async ({ page }) => {
    await page.goto('/login');
    const login = page.getByLabel('Login or email', { exact: true });
    const password = page.getByLabel('Password', { exact: true });
    const button = page.getByRole('button', { name: 'Sign in', exact: true });

    for (const control of [login, password, button]) {
        await control.focus();
        await expect(control).toBeFocused();
        await expect(control).toHaveCSS('outline-offset', '-2px');
        await expect(control).toHaveCSS('outline-width', '2px');
        await expect(control).toHaveCSS('outline-style', 'solid');
    }
});
