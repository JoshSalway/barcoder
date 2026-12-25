import { test, expect } from '@playwright/test'

test('opens offline after a single visit', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.goto('/list')
  await expect(page.getByRole('heading', { name: 'Saved Barcodes' })).toBeVisible()
})

test('installs and works offline when /website-analytics.js is blocked by an adblocker', async ({ page, context }) => {
  // Mirror production HTML where Cloudflare injects /website-analytics.js, while an adblocker blocks it.
  await context.route('**/', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      '</head>',
      '<script defer src="/website-analytics.js" referrerpolicy="origin"></script></head>'
    )
    await route.fulfill({ response, body })
  })
  await context.route('**/website-analytics.js', (route) => route.abort('blockedbyclient'))

  await page.goto('/')
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    if (!reg.active) throw new Error('service worker did not activate')
  })

  await context.setOffline(true)
  await page.goto('/list')
  await expect(page.getByRole('heading', { name: 'Saved Barcodes' })).toBeVisible()
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
})
