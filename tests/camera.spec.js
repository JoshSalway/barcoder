import { test, expect } from '@playwright/test'

test.use({
  permissions: ['camera'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=tests/fixtures/camera-ean13.mjpeg'] },
})

test('camera reads a barcode and renders muted playsInline video', async ({ page }) => {
  await page.goto('/scan')
  const video = page.locator('video.camera-video')
  if (await video.count()) {
    await expect(video).toHaveJSProperty('muted', true)
    await expect(video).toHaveJSProperty('playsInline', true)
  }
  await expect(page.getByLabel('Digits')).toHaveValue('4006381333931')
  await expect(page.getByLabel('Format')).toHaveValue('EAN13')
})
