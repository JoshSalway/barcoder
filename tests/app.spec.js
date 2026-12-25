import { test, expect } from '@playwright/test'

test('QR stays selected while typing', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Format').selectOption('QR')
  await page.getByLabel('Content').pressSequentially('4006381333931')
  await expect(page.getByLabel('Format')).toHaveValue('QR')
})

test('auto-detect still follows the digits', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Digits').fill('4006381333931')
  await expect(page.getByLabel('Format')).toHaveValue('EAN13')
  await page.getByLabel('Digits').fill('4006381333932')
  await expect(page.locator('.status-error')).toHaveText('EAN-13: invalid check digit')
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
