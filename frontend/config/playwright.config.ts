import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

const baseURL = 'http://127.0.0.1:4300';
const ci = Boolean(process.env['CI']);

export default defineConfig({
    testDir: '../tests/e2e',
    outputDir: '../test-results',
    fullyParallel: true,
    forbidOnly: ci,
    retries: ci ? 1 : 0,
    workers: ci ? 2 : undefined,
    reporter: [
        ['list'],
        ['html', { outputFolder: resolve(__dirname, '../playwright-report'), open: 'never' }],
    ],
    use: {
        baseURL,
        colorScheme: 'light',
        reducedMotion: 'reduce',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
        {
            name: 'mobile-chromium',
            testIgnore: '**/*.desktop.spec.ts',
            use: { ...devices['Pixel 7'] },
        },
    ],
    webServer: {
        command: 'pnpm exec ng serve --configuration production --host 127.0.0.1 --port 4300',
        cwd: resolve(__dirname, '..'),
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
    },
});
