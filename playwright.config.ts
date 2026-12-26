import fs from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const linuxPwChrome = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_PATH ||
  (fs.existsSync(linuxPwChrome) ? linuxPwChrome : undefined)

const launchOptions = executablePath
  ? {
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    }
  : undefined

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: undefined,
        ...(launchOptions ? { launchOptions } : {}),
      },
    },
    {
      name: 'mobile',
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        ...(launchOptions ? { launchOptions } : {}),
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: true,
    timeout: 30000,
  },
})
