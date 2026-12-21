import { defineConfig } from '@playwright/test'
const url = 'http://127.0.0.1:4180/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  reporter: 'list',
  use: {
    baseURL: url,
    viewport: { width: 1440, height: 900 },
    browserName: 'chromium',
    ...(process.env.PW_BROWSER === 'bundled' ? {} : { channel: 'chrome' }),
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run preview',
    url,
    reuseExistingServer: !process.env.CI,
    timeout: 25000,
  },
})
