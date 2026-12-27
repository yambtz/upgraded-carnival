import { defineConfig, devices } from '@playwright/test'

// Not the dev port, so the tests never change reviews in a running dev server.
const PORT = '8788'
const baseURL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: 'tests/browser',
  forbidOnly: !!process.env.CI,
  // The tests share one in-memory server, so they run one at a time.
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: 'npm start',
    env: { PORT },
    url: baseURL,
    reuseExistingServer: false,
  },
})
