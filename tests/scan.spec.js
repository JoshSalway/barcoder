import { test, expect } from '@playwright/test'

// Fixtures were made with bwip-js, not this app's own renderer, so a shared encoding bug cannot hide.
// UPC-E and DataBar Expanded are absent: @zxing/library 0.21.3 cannot decode them.
// [file, digits shown on Create, format selected on Create]
const FIXTURES = [
  ['ean13', '4006381333931', 'EAN13'],
  ['ean8', '96385074', 'EAN8'],
  ['upca', '036000291452', 'UPC'],
  ['code128', 'BOX-1234', 'CODE128'],
  ['code39', 'SHELF-42', 'CODE39'],
  ['code93', 'LOT93', 'CODE93'],
  ['itf14', '10012345000017', 'ITF'],
  ['codabar', 'A40156B', 'codabar'],
  ['qr', 'https://example.com/a?b=1&c=2', 'QR'],
  ['datamatrix', 'DM-12345', 'QR'],
  ['aztec', 'AZTEC-123', 'QR'],
  ['pdf417', 'PDF417-TEST', 'CODE128'],
  ['databar', '9521234543213', 'EAN13'],
]

async function scanPhoto(page, file) {
  await page.goto('/scan')
  await page.locator('input[type=file]').setInputFiles(file)
}

async function expectCreated(page, digits, format) {
  await expect(page.getByLabel(/^(Digits|Content)$/)).toHaveValue(digits)
  await expect(page.getByLabel('Format')).toHaveValue(format)
  await expect(page.locator('.status-error')).toHaveCount(0)
  if (format === 'QR') await expect(page.locator('.barcode-render canvas')).toBeVisible()
  else await expect(page.locator('.barcode-render svg rect').nth(5)).toBeAttached()
}

for (const [name, digits, format] of FIXTURES) {
  test(`photo scan reads ${name}`, async ({ page }) => {
    await scanPhoto(page, `tests/fixtures/${name}.png`)
    await expectCreated(page, digits, format)
  })
}

// What the app draws must scan: create, download the PNG, then read it back.
// UPC-E, EAN-5, EAN-2, MSI and Pharmacode are absent because the scanner cannot read them.
const ROUND_TRIP = [
  ['EAN13', '400638133393', '4006381333931', 'EAN13'],
  ['EAN8', '9638507', '96385074', 'EAN8'],
  ['UPC', '03600029145', '036000291452', 'UPC'],
  ['CODE128', 'BOX-1234', 'BOX-1234', 'CODE128'],
  ['CODE128A', 'BOX-1234', 'BOX-1234', 'CODE128'],
  ['CODE128B', 'Box-1234', 'Box-1234', 'CODE128'],
  ['CODE128C', '123456', '123456', 'CODE128'],
  ['CODE39', 'SHELF-42', 'SHELF-42', 'CODE39'],
  ['CODE93', 'LOT93', 'LOT93', 'CODE93'],
  ['ITF14', '10012345000017', '10012345000017', 'ITF'],
  ['ITF', '123456', '123456', 'ITF'],
  ['codabar', '40156', 'A40156A', 'codabar'],
  ['QR', 'https://example.com/a?b=1&c=2', 'https://example.com/a?b=1&c=2', 'QR'],
]

for (const [format, typed, digits, scannedFormat] of ROUND_TRIP) {
  test(`downloaded ${format} PNG scans back`, async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Format').selectOption(format)
    await page.getByLabel(/^(Digits|Content)$/).fill(typed)
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download PNG' }).click()
    const file = test.info().outputPath('code.png')
    await (await download).saveAs(file)
    await scanPhoto(page, file)
    await expectCreated(page, digits, scannedFormat)
  })
}
