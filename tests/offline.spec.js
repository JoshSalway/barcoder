import { test, expect } from '@playwright/test'

test('opens offline after a single visit', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.goto('/list')
  await expect(page.getByRole('heading', { name: 'Saved Barcodes' })).toBeVisible()
})
