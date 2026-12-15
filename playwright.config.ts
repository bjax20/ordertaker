import { defineConfig, devices } from '@playwright/test'

// Accessibility checks in a real browser (npm run test:a11y). Unit tests stay in vitest.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5199',
    ...devices['Pixel 7'],
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npx vite --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: true,
  },
})
