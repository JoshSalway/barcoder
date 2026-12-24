import { test, expect } from '@playwright/test'

const OLD_WORKER = `
const CACHE_NAME = 'barcode-v1';
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.put('/scan', new Response(
      '<!doctype html><html><head><title>OLD SCAN</title></head><body><h1>Old scan</h1></body></html>',
      { headers: { 'Content-Type': 'text/html' } }
    ));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
`

test('an update drops a stale cached scan page and keeps saved codes', async ({ page, context }) => {
  let serveOld = true
  await context.route('**/sw.js', (route) => {
    if (!serveOld) return route.continue()
    return route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: OLD_WORKER,
    })
  })

  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.getByLabel('Digits').fill('96385074')
  await page.getByRole('button', { name: 'Save Barcode' }).click()
  await page.goto('/scan')
  await expect(page.getByRole('heading', { name: 'Old scan' })).toBeVisible()

  serveOld = false
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const changed = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('service worker did not take control')), 15000)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        clearTimeout(timer)
        resolve()
      }, { once: true })
    })
    await registration.update()
    await changed

    // claim() fires controllerchange while activate is still deleting the old cache.
    const deadline = Date.now() + 15000
    let keys = []
    let state = ''
    while (Date.now() < deadline) {
      const reg = await navigator.serviceWorker.getRegistration()
      state = reg && reg.active ? reg.active.state : ''
      keys = await caches.keys()
      if (state === 'activated' && !keys.includes('barcode-v1')) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw new Error(`old cache still present after activation: ${keys.join(',') || 'none'} state=${state}`)
  })

  await page.goto('/scan')
  await expect(page.getByRole('heading', { name: 'Scan Barcode' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Old scan' })).toHaveCount(0)
  await page.goto('/list')
  await expect(page.locator('.item-digits', { hasText: '96385074' })).toBeVisible()
})
