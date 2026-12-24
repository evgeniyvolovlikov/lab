import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('searches, filters, tracks and simulates an application with persistent data', async ({
    page,
}) => {
    await page.goto('/jobs');
    await expect(page.getByRole('heading', { name: 'Jobs', exact: true })).toBeVisible();
    await expect(page.getByText('Vacancies found: 12')).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByRole('button', { name: 'Previous', exact: true }).click();
    await page
        .getByRole('searchbox', { name: 'Search vacancies' })
        .fill('Python Backend Developer');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('combobox', { name: 'Source', exact: true }).selectOption('hh');
    await expect(page.getByText('Vacancies found: 1')).toBeVisible();
    await page.getByRole('button', { name: 'Add to favorites' }).click();
    await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
    await page.getByRole('tab', { name: 'Favorites', exact: true }).click();
    await expect(
        page.getByRole('link', { name: 'Python Backend Developer', exact: true }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Python Backend Developer', exact: true }).click();
    await expect(
        page.getByRole('heading', { name: 'Python Backend Developer', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.getByRole('button', { name: 'Send simulated application' }).click();
    await expect(page.locator('#job-resume-error')).toHaveText('Required field.');
    await expect(page.locator('#job-letter-error')).toHaveText('Required field.');
    await page.getByRole('combobox', { name: 'Resume', exact: true }).selectOption('python-resume');
    await page
        .getByRole('textbox', { name: 'Cover letter', exact: true })
        .fill('Portfolio and experience with Python.');
    await expect(page.locator('#job-letter-error')).toHaveText('');
    await page.getByRole('button', { name: 'Send simulated application' }).click();
    await expect(page.getByRole('combobox', { name: 'My tracking status' })).toHaveValue('applied');
    await page.getByRole('combobox', { name: 'My tracking status' }).selectOption('interview');
    await expect(page.locator('app-badge').getByText('Interview', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'My tracking status' })).toBeEnabled();
    await page.reload();
    await expect(page.getByRole('combobox', { name: 'My tracking status' })).toHaveValue(
        'interview',
    );
    await page
        .getByRole('navigation', { name: 'Breadcrumbs' })
        .getByRole('link', { name: 'Jobs' })
        .click();
    await expect(page.getByRole('tab', { name: 'Favorites' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    await page.getByRole('tab', { name: 'My applications' }).click();
    await expect(
        page.getByRole('link', { name: 'Python Backend Developer', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Archive vacancy' }).click();
    await expect(page.getByText('No matching vacancies.')).toBeVisible();
    await page.getByRole('tab', { name: 'Archive', exact: true }).click();
    await expect(
        page.getByRole('link', { name: 'Python Backend Developer', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Restore vacancy' }).click();
    await expect(page.getByText('No matching vacancies.')).toBeVisible();
    await page.getByRole('tab', { name: 'My applications' }).click();
    await expect(
        page.getByRole('link', { name: 'Python Backend Developer', exact: true }),
    ).toBeVisible();
});

test('labels external applications as manual and remains accessible at responsive widths', async ({
    page,
}) => {
    await page.goto('/jobs');
    await page.getByRole('combobox', { name: 'Source', exact: true }).selectOption('jooble');
    await expect(
        page.getByRole('link', { name: 'Angular / Python Fullstack Developer', exact: true }),
    ).toBeVisible();
    for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(
            await page
                .locator('app-jobs')
                .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
        ).toBe(true);
    }
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
    expect(results.violations).toEqual([]);
    await page
        .getByRole('link', { name: 'Angular / Python Fullstack Developer', exact: true })
        .click();
    await expect(page.getByRole('button', { name: 'Apply', exact: true })).toHaveCount(0);
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Record external application' }).click();
    await expect(page.getByText('Recorded manually', { exact: true })).toBeVisible();
});
