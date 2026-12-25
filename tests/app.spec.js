import { test, expect } from '@playwright/test'

test('QR stays selected while typing', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Format').selectOption('QR')
  await page.getByLabel('Content').pressSequentially('4006381333931')
  await expect(page.getByLabel('Format')).toHaveValue('QR')
})

test('auto-detect follows digits smoothly without locking the select', async ({ page }) => {
  await page.goto('/')
  const input = page.getByLabel('Digits')
  const select = page.getByLabel('Format')

  await input.fill('4006381333931')
  await expect(select).toHaveValue('auto')
  await expect(page.locator('.status-ok')).toContainText('Auto: detected EAN-13 (valid)')
  await expect(input).toHaveAttribute('inputmode', 'text')

  // Editing 13 digits -> 12 digits re-evaluates smoothly in auto mode
  await input.fill('036000291452')
  await expect(select).toHaveValue('auto')
  await expect(page.locator('.status-ok')).toContainText('Auto: detected UPC-A (valid)')

  await input.fill('4006381333932')
  await expect(page.locator('.status-error')).toHaveText('EAN-13: invalid check digit')

  // Explicitly pinning EAN-13 holds across 13 -> 12 digit edits and can reset back to auto
  await input.fill('4006381333931')
  await select.selectOption('EAN13')
  await expect(select).toHaveValue('EAN13')
  await input.fill('400638133393')
  await expect(select).toHaveValue('EAN13')
  await expect(page.locator('.status-ok')).toContainText('EAN-13: added check digit 1')

  await input.fill('4006381333931')
  await select.selectOption('auto')
  await expect(select).toHaveValue('auto')
})

test('sets numeric inputMode only for strictly numeric formats', async ({ page }) => {
  await page.goto('/')
  const select = page.getByLabel('Format')
  const input = () => page.getByLabel(/^(Digits|Content)$/)

  await expect(input()).toHaveAttribute('inputmode', 'text')

  for (const fmt of ['CODE128', 'CODE39', 'CODE93', 'codabar', 'QR']) {
    await select.selectOption(fmt)
    await expect(input()).toHaveAttribute('inputmode', 'text')
  }

  for (const fmt of ['EAN13', 'EAN8', 'UPC', 'UPCE', 'ITF14', 'MSI', 'pharmacode']) {
    await select.selectOption(fmt)
    await expect(input()).toHaveAttribute('inputmode', 'numeric')
  }
})

test('1-click sample presets populate codes and round-trip through PNG scan', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'EAN-13 Product' }).click()
  await expect(page.getByLabel('Format')).toHaveValue('EAN13')
  await expect(page.getByLabel('Digits')).toHaveValue('4006381333931')
  await expect(page.locator('.barcode-render svg rect').nth(5)).toBeAttached()

  await page.getByRole('button', { name: 'QR URL' }).click()
  await expect(page.getByLabel('Format')).toHaveValue('QR')
  await expect(page.getByLabel('Content')).toHaveValue('https://barcoder.joshsalway.com')
  await expect(page.locator('.barcode-render canvas')).toBeVisible()

  await page.getByRole('button', { name: 'Code 128 Alphanumeric' }).click()
  await expect(page.getByLabel('Format')).toHaveValue('CODE128')
  await expect(page.getByLabel('Digits')).toHaveValue('BOX-1234')
  await expect(page.locator('.barcode-render svg rect').nth(5)).toBeAttached()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const file = test.info().outputPath('sample.png')
  await (await download).saveAs(file)

  await page.goto('/scan')
  await page.locator('input[type=file]').setInputFiles(file)
  await expect(page.getByLabel('Digits')).toHaveValue('BOX-1234')
  await expect(page.getByLabel('Format')).toHaveValue('CODE128')
})

test('explicit format errors surface inline and guard against blank PNG exports', async ({ page }) => {
  await page.goto('/')
  const select = page.getByLabel('Format')
  const input = () => page.getByLabel(/^(Digits|Content)$/)

  await select.selectOption('CODE128C')
  await input().fill('123')
  await expect(page.locator('.status-error')).toContainText('even number of digits')
  await expect(page.getByRole('button', { name: 'Download PNG' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Save Barcode' })).toBeDisabled()

  await select.selectOption('pharmacode')
  await input().fill('2')
  await expect(page.locator('.status-error')).toContainText('3 to 131070')

  await select.selectOption('CODE93')
  await input().fill('lowercase')
  await expect(page.locator('.status-error')).toContainText('uppercase')

  // Oversized QR payload fails renderer cleanly and disables Download PNG
  await select.selectOption('QR')
  await input().fill('x'.repeat(3000))
  await expect(page.locator('.status-error')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Save Barcode' })).toBeDisabled()

  // Corrupt saved 1D barcode on Display page clears SVG attributes and disables Download PNG
  await page.evaluate(() => {
    localStorage.setItem('barcode_items', JSON.stringify([
      { id: 'bad1', title: 'Broken', digits: 'INVALID', format: 'EAN13', createdAt: 1 },
    ]))
  })
  await page.goto('/display/bad1')
  const svgAttrs = await page.locator('.display-barcode svg').evaluate((svg) => ({
    width: svg.getAttribute('width'),
    height: svg.getAttribute('height'),
    viewBox: svg.getAttribute('viewBox'),
    children: svg.childElementCount,
  }))
  expect(svgAttrs).toEqual({ width: null, height: null, viewBox: null, children: 0 })
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled()
})

test('privacy page disclosure and 404 wildcard fallback render cleanly', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
  await expect(page.locator('article')).toContainText('100% locally in your browser')
  await expect(page.locator('article')).toContainText('Zero barcode digits')
  await expect(page.locator('article')).toContainText('older versions of Barcoder')
  await expect(page.locator('article')).toContainText('Analytics settings')

  await page.goto('/this-route-does-not-exist')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to Create' }).click()
  await expect(page.getByRole('heading', { name: 'Create Barcode' })).toBeVisible()
})

test('saves, renames, shows and deletes a code', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Digits').fill('96385074')
  await page.getByRole('button', { name: 'Save Barcode' }).click()
  await page.getByRole('button', { name: 'Saved', exact: true }).click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Edit title').fill('Milk')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: /Milk/ }).click()
  await expect(page.locator('.display-barcode svg rect').nth(5)).toBeAttached()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Milk' })).toBeVisible()
  await page.getByRole('button', { name: /Back/ }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No saved barcodes yet.')).toBeVisible()
})

test('a full device reports the failed save', async ({ page }) => {
  await page.goto('/?digits=96385074&format=EAN8')
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota') } })
  await page.getByRole('button', { name: 'Save Barcode' }).click()
  await expect(page.getByRole('alert')).toContainText('Could not save')
})

test('unreadable saved data is never overwritten', async ({ page }) => {
  await page.goto('/?digits=96385074&format=EAN8')
  await page.evaluate(() => localStorage.setItem('barcode_items', '{broken'))
  await page.getByRole('button', { name: 'Save Barcode' }).click()
  await expect(page.getByRole('alert')).toContainText('Could not save')
  await page.goto('/list')
  await expect(page.getByRole('alert')).toContainText('has not been replaced')
  expect(await page.evaluate(() => localStorage.getItem('barcode_items'))).toBe('{broken')
})

test('an old ?digits= link still opens, and is cleared from the address', async ({ page }) => {
  await page.goto('/?digits=DM-12345&format=QR&scannedFormat=Data+Matrix')
  await expect(page.getByLabel('Content')).toHaveValue('DM-12345')
  await expect(page.getByLabel('Format')).toHaveValue('QR')
  await expect(page.locator('.status-info')).toContainText('Data Matrix')
  await expect(page).toHaveURL(/\/$/)
  await page.reload()
  await expect(page.getByLabel('Content')).toHaveValue('DM-12345')
})

test('creating a missing sequence code keeps it out of the address', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('barcode_items', JSON.stringify(
    ['1001', '1002', '1004'].map((digits, i) => ({ id: `s${i}`, title: digits, digits, format: 'CODE128', createdAt: i }))
  )))
  await page.goto('/list')
  await page.locator('.gap-item').getByRole('button', { name: 'Create' }).first().click()
  await expect(page.getByLabel('Digits')).toHaveValue('1003')
  await expect(page).toHaveURL(/\/$/)
})
