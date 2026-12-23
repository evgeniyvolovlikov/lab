import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

const baseURL = 'http://127.0.0.1:4300';
const mockBaseURL = 'http://127.0.0.1:4301';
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
    snapshotPathTemplate: resolve(
        __dirname,
        '../tests/visual/baselines/{projectName}/{platform}/{arg}{ext}',
    ),
    expect: {
        toHaveScreenshot: {
            animations: 'disabled',
            caret: 'hide',
            scale: 'css',
            maxDiffPixelRatio: 0.005,
        },
    },
    testIgnore: '**/*.mock.spec.ts',
    projects: [
        { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
        {
            name: 'mobile-chromium',
            testIgnore: ['**/*.desktop.spec.ts', '**/*.mock.spec.ts'],
            use: { ...devices['Pixel 7'] },
        },
        { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
        {
            name: 'mock-chromium',
            testMatch: '**/*.mock.spec.ts',
            testIgnore: [],
            use: { ...devices['Desktop Chrome'], baseURL: mockBaseURL },
        },
        {
            name: 'mock-mobile',
            testMatch: '**/*.mock.spec.ts',
            testIgnore: [],
            use: { ...devices['Pixel 7'], baseURL: mockBaseURL },
        },
        {
            name: 'visual-desktop',
            testDir: '../tests/visual',
            use: {
                ...devices['Desktop Chrome'],
                baseURL: mockBaseURL,
                viewport: { width: 1280, height: 900 },
                deviceScaleFactor: 1,
            },
        },
        {
            name: 'visual-mobile',
            testDir: '../tests/visual',
            use: { ...devices['Pixel 7'], baseURL: mockBaseURL, deviceScaleFactor: 1 },
        },
    ],
    webServer: [
        {
            command: 'pnpm exec ng serve --configuration production --host 127.0.0.1 --port 4300',
            cwd: resolve(__dirname, '..'),
            url: baseURL,
            reuseExistingServer: false,
            timeout: 120_000,
        },
        {
            command: 'pnpm exec ng serve --configuration test --host 127.0.0.1 --port 4301',
            cwd: resolve(__dirname, '..'),
            url: mockBaseURL,
            reuseExistingServer: false,
            timeout: 120_000,
        },
    ],
});
