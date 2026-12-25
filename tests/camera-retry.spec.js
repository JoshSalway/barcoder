import { test, expect } from '@playwright/test'

test.use({
  permissions: ['camera'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

test('Try Again restarts the camera after an unreadable photo', async ({ page }) => {
  await page.goto('/scan')
  test.setTimeout(90_000) // an unreadable photo is tried 25 ways before giving up
  const playing = () => page.locator('video').evaluate((v) => !!v.srcObject && !v.paused)
  await expect.poll(playing).toBe(true)
  await page.locator('input[type=file]').setInputFiles('public/icon-192.png')
  await expect(page.getByRole('alert')).toContainText('Could not find a barcode', { timeout: 60_000 })
  await page.getByRole('button', { name: 'Try Again' }).click()
  await expect.poll(playing).toBe(true)
})
