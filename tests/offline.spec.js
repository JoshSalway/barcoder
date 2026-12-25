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

test('once installed, an old ?digits= link is opened without sending or caching its content', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  const sent = []
  // Requests that leave the worker reach routing; ones it answers itself do not.
  await context.route('**/*', async (route) => {
    const request = route.request()
    if (request.serviceWorker()) sent.push(request.url(), (await request.allHeaders()).referer || '')
    await route.continue()
  })
  await page.goto('/?digits=WIFI-SECRET&format=QR')
  await expect(page.getByLabel('Content')).toHaveValue('WIFI-SECRET')
  await page.waitForLoadState('networkidle')
  expect(sent.length).toBeGreaterThan(0)
  expect(sent.filter((url) => url.includes('WIFI-SECRET'))).toEqual([])
  const cached = await page.evaluate(async () => {
    const urls = []
    for (const key of await caches.keys()) {
      for (const request of await (await caches.open(key)).keys()) urls.push(request.url)
    }
    return urls
  })
  expect(cached.filter((url) => url.includes('WIFI-SECRET'))).toEqual([])
})
