import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    locale: 'zh-CN',
    launchOptions: {
      args: ['--disable-ipv6']
    },
    viewport: { width: 390, height: 844 }
  },
  webServer: {
    command: 'npm.cmd run serve',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000
  }
});
