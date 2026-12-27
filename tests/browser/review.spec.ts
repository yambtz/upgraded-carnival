import { expect, test, type Page } from '@playwright/test'

const VOLUME = 'vol-0a1b2c3d4e5f60718'

/** The value on the "Needs review" stat card. */
const needsReview = (page: Page) =>
  page
    .getByRole('main')
    .getByText('Needs review', { exact: true })
    .first()
    .locator('xpath=following-sibling::p[1]')

const row = (page: Page, id: string) => page.getByRole('row').filter({ hasText: id })

test('reviews a volume, from filter to saved note', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('1 - 12 out of 12 volumes')
  await expect(needsReview(page)).toHaveText('10')

  await page.getByLabel('Volume view').selectOption('Supported')
  await expect(page.getByRole('status')).toHaveText('1 - 4 out of 4 volumes')
  await expect(needsReview(page)).toHaveText('10')

  await page.getByRole('button', { name: VOLUME }).click()
  const drawer = page.getByRole('dialog', { name: VOLUME })
  const note = drawer.getByLabel('Review note')
  await expect(drawer.getByText('No rule matches this volume yet')).toBeVisible()
  await expect(drawer.getByRole('img', { name: /^Utilization: latest value 12%/ })).toBeVisible()

  await note.fill('   ')
  await drawer.getByRole('button', { name: 'Save review' }).click()
  await expect(drawer.getByRole('alert')).toHaveText('Enter a review note.')
  await expect(needsReview(page)).toHaveText('10')

  await note.fill('  Safe to autoscale.  ')
  await drawer.getByRole('button', { name: 'Save review' }).click()
  await expect(drawer.getByText('Safe to autoscale.', { exact: true })).toBeVisible()
  await expect(drawer.getByRole('row', { name: /^Review Automation/ })).toBeVisible()
  await expect(note).toHaveCount(0)
  await expect(needsReview(page)).toHaveText('9')
  await expect(row(page, VOLUME)).toContainText('Reviewed')
  await expect(row(page, VOLUME)).toContainText('Supported')

  await page.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
  await expect(page.getByRole('button', { name: VOLUME })).toBeFocused()

  await page.reload()
  await expect(needsReview(page)).toHaveText('9')
  await page.getByRole('button', { name: VOLUME }).click()
  await expect(drawer.getByText('Safe to autoscale.', { exact: true })).toBeVisible()
})

test('keeps the note and unreviewed status when a save fails', async ({ page }) => {
  const id = 'vol-03f9d2a6c81b47e05'
  await page.route('**/review', (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: id }).click()
  const drawer = page.getByRole('dialog', { name: id })
  await drawer.getByLabel('Review note').fill('Keep this text')
  await drawer.getByRole('button', { name: 'Save review' }).click()

  await expect(drawer.getByRole('alert')).toContainText("Can't reach the server.")
  await expect(drawer.getByRole('button', { name: 'Retry' })).toBeEnabled()
  await expect(drawer.getByLabel('Review note')).toHaveValue('Keep this text')
  await expect(row(page, id)).toContainText('Needs review')
})

test('recovers from a failed load with Retry', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText("Couldn't load volumes")
  await expect(needsReview(page)).toContainText('Not available')
  await expect(page.getByRole('figure')).toHaveCount(0)

  await page.unroute('**/api/**')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('status')).toHaveText('1 - 12 out of 12 volumes')
  await expect(page.getByText('9 of 12 volumes with utilization data')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
