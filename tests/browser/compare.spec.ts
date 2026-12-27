import { expect, test } from './test.ts'
import { volumeReviewPageModel } from './volumeReviewPageModel.ts'

const ORDERS = 'vol-0a1b2c3d4e5f60718'
const ML_CACHE = 'vol-03f9d2a6c81b47e05'
const NO_SAMPLES = 'vol-0c47e8b15a2d9f630'
const REVIEWED = 'vol-05a9c1d7e3b48f260'

test('compares two volumes side by side', async ({ page }) => {
  const { volumes, compare, drawer } = volumeReviewPageModel(page)
  const { comparison } = drawer
  await page.goto('/')

  await volumes.row(ORDERS).compareCheckbox.check()
  await expect(compare.count).toHaveText('1 of 2 selected')
  await expect(compare.compareButton).toBeDisabled()

  // The second volume is picked under another filter, so the first one's row is gone.
  await volumes.viewFilter.selectOption('Pending Setup')
  await volumes.row(REVIEWED).compareCheckbox.check()
  await expect(compare.count).toHaveText('2 of 2 selected')
  await volumes.viewFilter.selectOption('All Volumes')
  await expect(volumes.row(ORDERS).compareCheckbox).toBeChecked()
  await expect(volumes.row(ML_CACHE).compareCheckbox).toBeDisabled()

  await compare.compareButton.click()
  await expect(drawer.title).toHaveText('Compare volumes')
  await expect(comparison.volumes).toContainText([ORDERS, REVIEWED])
  await expect(comparison.detail('Current Size')).toHaveText(['1,000 GiB', '800 GiB'])
  await expect(comparison.detail('IOPS')).toHaveText(['3,000', '6,400'])
  await expect(comparison.detail('Eligibility')).toHaveText(['Supported', 'Pending Setup'])
  await expect(comparison.detail('Review status')).toHaveText(['Needs review', 'Reviewed'])
  await expect(drawer.utilizationChart).toHaveAccessibleName(
    new RegExp(`${ORDERS}: latest value 12%.*${REVIEWED}: latest value 41%`),
  )

  // Reviewing, eligibility notes and tags belong to a single volume.
  await expect(drawer.reviewForm.note).toBeHidden()
  await expect(drawer.savedReview.note).toBeHidden()
  await expect(drawer.eligibilityNotesHeading).toBeHidden()
  await expect(drawer.tagsHeading).toBeHidden()

  await page.keyboard.press('Escape')
  await expect(drawer.title).toBeHidden()
  await expect(compare.compareButton).toBeFocused()
  await expect(compare.count).toHaveText('2 of 2 selected')
})

test('compares a volume that has no samples or name', async ({ page }) => {
  const { volumes, compare, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  await volumes.row(NO_SAMPLES).compareCheckbox.check()
  await volumes.row(ORDERS).compareCheckbox.check()
  await compare.compareButton.click()

  await expect(drawer.comparison.volumes).toContainText(['No Name tag', 'orders-db-data'])
  await expect(drawer.comparison.detail('Utilization')).toHaveText(['N/A', '12%'])
  await expect(drawer.utilizationChart).toHaveAccessibleName(
    new RegExp(`${NO_SAMPLES}: no data\\..*${ORDERS}: latest value 12%`),
  )
})

test('changing the selection closes the comparison', async ({ page }) => {
  const { volumes, compare, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  await volumes.row(ORDERS).compareCheckbox.check()
  await volumes.row(ML_CACHE).compareCheckbox.check()
  await compare.compareButton.click()
  await expect(drawer.title).toHaveText('Compare volumes')

  // From the comparison to one volume and back, with the selection kept.
  await volumes.row(ORDERS).idButton.click()
  await expect(drawer.title).toHaveText(ORDERS)
  await expect(drawer.reviewForm.note).toBeVisible()
  await compare.compareButton.click()
  await expect(drawer.title).toHaveText('Compare volumes')

  await volumes.row(ORDERS).compareCheckbox.uncheck()
  await expect(drawer.title).toBeHidden()
  await expect(volumes.row(ORDERS).compareCheckbox).toBeFocused()
  await expect(compare.count).toHaveText('1 of 2 selected')

  await compare.clearButton.click()
  await expect(compare.compareButton).toBeHidden()
  await expect(volumes.row(ML_CACHE).compareCheckbox).not.toBeChecked()
  await expect(volumes.card).toBeFocused()
})
