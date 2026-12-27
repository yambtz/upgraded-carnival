import { expect, test } from '@playwright/test'
import { VolumeReviewPageModel } from './volumeReviewPageModel.ts'

test('reviews a volume, from filter to saved note', async ({ page }) => {
  const volumeId = 'vol-0a1b2c3d4e5f60718'
  const { stats, volumes, drawer } = new VolumeReviewPageModel(page)
  const { reviewForm, savedReview } = drawer
  const row = volumes.row(volumeId)

  await page.goto('/')
  await expect(volumes.resultCount).toHaveText('1 - 12 out of 12 volumes')
  await expect(stats.needsReview).toHaveText('10')

  await volumes.viewFilter.selectOption('Supported')
  await expect(volumes.resultCount).toHaveText('1 - 4 out of 4 volumes')
  await expect(stats.needsReview).toHaveText('10')

  await row.idButton.click()
  await expect(drawer.title).toHaveText(volumeId)
  await expect(drawer.eligibilityNotes).toContainText('No rule matches this volume yet')
  await expect(drawer.utilizationChart).toHaveAccessibleName(/latest value 12%/)

  await reviewForm.note.fill('   ')
  await reviewForm.submitButton.click()
  await expect(reviewForm.error).toHaveText('Enter a review note.')
  await expect(stats.needsReview).toHaveText('10')

  await reviewForm.note.fill('  Safe to autoscale.  ')
  await reviewForm.submitButton.click()
  await expect(savedReview.note).toHaveText('Safe to autoscale.')
  await expect(savedReview.type).toHaveText('Review')
  await expect(savedReview.reviewedBy).toHaveText('Automation')
  await expect(reviewForm.note).toBeHidden()
  await expect(stats.needsReview).toHaveText('9')
  await expect(row.reviewStatus).toHaveText('Reviewed')
  await expect(row.eligibility).toHaveText('Supported')

  await page.keyboard.press('Escape')
  await expect(drawer.title).toBeHidden()
  await expect(row.idButton).toBeFocused()

  await page.reload()
  await expect(stats.needsReview).toHaveText('9')
  await row.idButton.click()
  await expect(savedReview.note).toHaveText('Safe to autoscale.')
})

test('keeps the note and unreviewed status when a save fails', async ({ page }) => {
  const { volumes, drawer } = new VolumeReviewPageModel(page)
  const { reviewForm } = drawer
  const row = volumes.row('vol-03f9d2a6c81b47e05')
  await page.route('**/review', (route) => route.abort())

  await page.goto('/')
  await row.idButton.click()
  await reviewForm.note.fill('Keep this text')
  await reviewForm.submitButton.click()

  await expect(reviewForm.error).toContainText("Can't reach the server.")
  await expect(reviewForm.submitButton).toHaveText('Retry')
  await expect(reviewForm.submitButton).toBeEnabled()
  await expect(reviewForm.note).toHaveValue('Keep this text')
  await expect(row.reviewStatus).toHaveText('Needs review')
})

test('recovers from a failed load with Retry', async ({ page }) => {
  const { stats, fleetUtilization, volumes } = new VolumeReviewPageModel(page)
  await page.route('**/api/**', (route) => route.abort())

  await page.goto('/')
  await expect(volumes.loadError.message).toContainText("Couldn't load volumes")
  await expect(stats.needsReview).toContainText('Not available')
  await expect(fleetUtilization.charts).toHaveCount(0)

  await page.unroute('**/api/**')
  await volumes.loadError.retryButton.click()
  await expect(volumes.resultCount).toHaveText('1 - 12 out of 12 volumes')
  await expect(volumes.loadError.message).toBeHidden()
  await expect(stats.needsReview).not.toContainText('Not available')
  await expect(fleetUtilization.coverage).toHaveText('9 of 12 volumes with utilization data')
  await expect(fleetUtilization.charts).toHaveCount(2)
})
