import { expect, test } from '@playwright/test';

test('production does not register the mock service worker', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    const registrations = await page.evaluate(async () =>
        (await navigator.serviceWorker.getRegistrations()).map(
            (registration) =>
                registration.active?.scriptURL ??
                registration.installing?.scriptURL ??
                registration.waiting?.scriptURL,
        ),
    );
    expect(registrations).toEqual([]);
    const mockScript = await page.request.get('/mockServiceWorker.js');
    // Angular's SPA fallback may answer with HTML rather than a 404.
    expect((await mockScript.body()).toString()).not.toContain('Mock Service Worker');
});
