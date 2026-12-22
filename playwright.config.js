import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

const port = process.env.PORT || '4791'

// Runs against the production build, so the service worker is the real one.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    wait: { stdout: /Local/ }, // polling a closed port hangs under WSL mirrored networking
  },
  projects: [
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'iphone', use: devices['iPhone 15'], testIgnore: /camera|offline/ },
  ],
})
