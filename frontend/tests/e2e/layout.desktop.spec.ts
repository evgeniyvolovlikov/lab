import { expect, test } from '@playwright/test';

test('desktop sidebar collapses without empty group labels', async ({ page }) => {
    await page.goto('/market');
    const sidebar = page.locator('#lab-sidebar');
    const width = await sidebar.evaluate((element) => element.clientWidth);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(sidebar.locator('.navigation-title')).toHaveCount(0);
    await expect.poll(() => sidebar.evaluate((element) => element.clientWidth)).toBeLessThan(width);
    const market = sidebar.getByRole('link', { name: 'Market' });
    await expect(market).toBeVisible();
    await expect
        .poll(async () => {
            const link = await market.boundingBox();
            const icon = await market.locator('app-icon').boundingBox();
            if (!link || !icon) return Infinity;
            return Math.abs(link.x + link.width / 2 - icon.x - icon.width / 2);
        })
        .toBeLessThan(2);
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(sidebar.locator('.navigation-title')).toHaveCount(4);
});

test('content scroll leaves the header and sidebar stationary', async ({ page }) => {
    await page.goto('/portfolio');
    const header = page.locator('app-header');
    const sidebar = page.locator('#lab-sidebar');
    const main = page.getByRole('main');
    const headerBefore = await header.boundingBox();
    const sidebarBefore = await sidebar.boundingBox();
    await main.evaluate((element) => {
        const spacer = document.createElement('div');
        spacer.style.height = '2000px';
        element.append(spacer);
        element.scrollTop = 500;
    });
    await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await header.boundingBox()).toEqual(headerBefore);
    expect(await sidebar.boundingBox()).toEqual(sidebarBefore);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('hovered compact links remain distinct from the active link', async ({ page }) => {
    await page.goto('/portfolio');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    const investments = page.getByRole('link', { name: 'Investments' });
    const portfolio = page.getByRole('link', { name: 'Portfolio' });
    await investments.hover();
    await expect(portfolio).toHaveAttribute('aria-current', 'page');
    await expect(investments).not.toHaveAttribute('aria-current', 'page');
    await expect
        .poll(async () => {
            const a = await investments.boundingBox();
            const b = await portfolio.boundingBox();
            if (!a || !b) return -1;
            return b.y - a.y - a.height;
        })
        .toBeGreaterThanOrEqual(4);
    await expect
        .poll(async () => {
            const a = await investments.evaluate(
                (element) => getComputedStyle(element).backgroundColor,
            );
            const b = await portfolio.evaluate(
                (element) => getComputedStyle(element).backgroundColor,
            );
            return a !== b;
        })
        .toBe(true);
    await expect(investments).toHaveCSS('width', '40px');
});

for (const theme of ['light', 'dark'] as const) {
    test(`header controls have one visible focus border in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
            localStorage.setItem('lab.theme', selectedTheme);
        }, theme);
        await page.goto('/dashboard');
        const sidebarToggle = page.getByRole('button', { name: 'Collapse sidebar' });
        const language = page.getByRole('combobox', { name: 'Choose language' });
        const languageControl = page.locator('.language-control');
        const themeToggle = page.locator('app-switch-theme button');

        await sidebarToggle.focus();
        await expect(sidebarToggle).toHaveCSS('outline-offset', '-2px');
        await page.keyboard.press('Tab');
        await expect(language).toBeFocused();
        await expect(languageControl).toHaveCSS('outline-offset', '-2px');
        await language.selectOption('ru');
        await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
        await expect(languageControl).toHaveCSS('outline-offset', '-2px');
        await themeToggle.focus();
        await expect(themeToggle).toBeFocused();

        const color = theme === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)';
        await expect(themeToggle).toHaveCSS('outline-style', 'solid');
        await expect(themeToggle).toHaveCSS('outline-width', '2px');
        await expect(themeToggle).toHaveCSS('outline-offset', '-2px');
        await expect(themeToggle).toHaveCSS('outline-color', color);
    });
}

test('sidebar behavior matches the tablet breakpoint when resizing', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto('/dashboard');

    const sidebar = page.locator('#lab-sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).not.toHaveAttribute('inert', '');
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();

    await page.setViewportSize({ width: 767, height: 900 });
    await expect(sidebar).toHaveAttribute('inert', '');
    await expect(sidebar).toBeHidden();
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(sidebar).toBeVisible();

    await page.setViewportSize({ width: 768, height: 900 });
    await expect(sidebar).toBeVisible();
    await expect(sidebar).not.toHaveAttribute('inert', '');
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
});

test('sidebar scrollbar is hidden and content is themed', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    await page.goto('/market');

    const sidebar = page.locator('.sidebar-scroll');
    const main = page.getByRole('main');
    await main.evaluate((element) => {
        const spacer = document.createElement('div');
        spacer.style.height = '1600px';
        element.append(spacer);
    });

    for (const area of [sidebar, main]) {
        await expect
            .poll(() => area.evaluate((element) => element.scrollHeight > element.clientHeight))
            .toBe(true);
        await area.evaluate((element) => (element.scrollTop = 100));
        await expect.poll(() => area.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    }

    await expect
        .poll(() =>
            sidebar.evaluate(
                (element) =>
                    Math.round(element.getBoundingClientRect().width) - element.clientWidth,
            ),
        )
        .toBe(0);
    await expect(sidebar).toHaveCSS('scrollbar-width', 'none');

    for (const theme of ['light', 'dark'] as const) {
        if (theme === 'dark') {
            await page.getByRole('button', { name: 'Switch to dark theme' }).click();
        }
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const foreground = theme === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)';
        const background = theme === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)';

        if (browserName === 'chromium') {
            expect(
                await main.evaluate((element) => {
                    const thumb = getComputedStyle(element, '::-webkit-scrollbar-thumb');
                    return {
                        trackWidth: getComputedStyle(element, '::-webkit-scrollbar').width,
                        thumbColor: thumb.backgroundColor,
                        borderWidth: thumb.borderLeftWidth,
                        borderColor: thumb.borderLeftColor,
                    };
                }),
            ).toEqual({
                trackWidth: '4px',
                thumbColor: foreground,
                borderWidth: '1px',
                borderColor: background,
            });
        } else if (browserName === 'firefox') {
            // Playwright's patched Firefox applies hidden-scrollbars.css at browser level.
            // Verify the active author rule instead of the overridden computed width.
            expect(
                await main.evaluate((element) => {
                    function hasThinRule(rules: CSSRuleList): boolean {
                        return Array.from(rules).some((rule) => {
                            if (rule instanceof CSSStyleRule) {
                                return (
                                    rule.style.getPropertyValue('scrollbar-width') === 'thin' &&
                                    element.matches(rule.selectorText)
                                );
                            }
                            if (
                                rule instanceof CSSMediaRule &&
                                !matchMedia(rule.conditionText).matches
                            ) {
                                return false;
                            }
                            if (
                                rule instanceof CSSSupportsRule &&
                                !CSS.supports(rule.conditionText)
                            ) {
                                return false;
                            }
                            return rule instanceof CSSGroupingRule && hasThinRule(rule.cssRules);
                        });
                    }

                    return Array.from(document.styleSheets).some((sheet) =>
                        hasThinRule(sheet.cssRules),
                    );
                }),
            ).toBe(true);
            await expect(main).toHaveCSS('scrollbar-color', foreground + ' ' + background);
        }
    }
});
