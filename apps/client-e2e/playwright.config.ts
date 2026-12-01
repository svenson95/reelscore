import { workspaceRoot } from '@nx/devkit';
import { nxE2EPreset } from '@nx/playwright/preset';
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env['BASE_URL'] || 'http://localhost:4200';
const reuseExistingServer =
  !process.env['CI'] && process.env['E2E_REUSE_SERVERS'] === 'true';

export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL,
    trace: 'on-first-retry',
  },

  webServer: [
    {
      command: 'npx nx run api:serve:development',
      url: 'http://localhost:3333',
      reuseExistingServer,
      cwd: workspaceRoot,
      timeout: 120_000,
    },
    {
      command: 'npx nx run client:serve:development',
      url: baseURL,
      reuseExistingServer,
      cwd: workspaceRoot,
      timeout: 120_000,
    },
  ],

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    // Uncomment for mobile browsers support
    /* {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    }, */

    // Uncomment for branded browsers
    /* {
      name: 'Microsoft Edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    {
      name: 'Google Chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    } */
  ],
});
