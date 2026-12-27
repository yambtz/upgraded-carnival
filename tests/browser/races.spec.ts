import type { Page } from '@playwright/test'
import { expect, test } from './test.ts'
import { volumeReviewPageModel } from './volumeReviewPageModel.ts'

const FIRST = 'vol-0a1b2c3d4e5f60718'
const SECOND = 'vol-03f9d2a6c81b47e05'

/** Holds matching requests until the returned function is called. */
async function holdRequests(page: Page, url: string, finish: 'continue' | 'abort' = 'continue') {
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  const requests: string[] = []
  await page.route(url, async (route) => {
    requests.push(route.request().url())
    await released
    await route[finish]()
  })
  return { release, requests }
}

test('switching volumes discards the draft', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  // Load both first: switching between cached volumes shows no loading state in between.
  for (const id of [FIRST, SECOND, FIRST]) {
    await volumes.row(id).idButton.click()
    await expect(drawer.title).toHaveText(id)
    await expect(drawer.reviewForm.note).toHaveValue('')
  }
  await drawer.reviewForm.note.fill('About the first volume')

  await volumes.row(SECOND).idButton.click()
  await expect(drawer.title).toHaveText(SECOND)
  await expect(drawer.reviewForm.note).toHaveValue('')

  await volumes.row(FIRST).idButton.click()
  await expect(drawer.title).toHaveText(FIRST)
  await expect(drawer.reviewForm.note).toHaveValue('')
})

test('a save that fails after switching volumes is reported and can be retried', async ({ page }) => {
  const { stats, failedSave, volumes, drawer } = volumeReviewPageModel(page)
  const { reviewForm, savedReview } = drawer
  await page.goto('/')
  const save = await holdRequests(page, '**/review', 'abort')
  await volumes.row(FIRST).idButton.click()
  await reviewForm.note.fill('Do not lose this')
  await reviewForm.submitButton.click()
  await volumes.row(SECOND).idButton.click()
  await reviewForm.note.fill('Second note')
  await expect(failedSave.message).toBeHidden()

  save.release()
  await expect(failedSave.message).toContainText(`Your review of ${FIRST} wasn't saved.`)
  await expect(drawer.title).toHaveText(SECOND)
  await expect(reviewForm.note).toHaveValue('Second note')
  await expect(reviewForm.error).toBeHidden()

  await page.unroute('**/review')
  await failedSave.openButton.click()
  await expect(drawer.title).toHaveText(FIRST)
  await expect(reviewForm.note).toHaveValue('Do not lose this')
  await expect(reviewForm.note).toBeFocused()
  await expect(reviewForm.error).toContainText("Can't reach the server.")
  await expect(failedSave.message).toBeHidden()

  await reviewForm.submitButton.click()
  await expect(savedReview.note).toHaveText('Do not lose this')
  await expect(stats.needsReview).toHaveText('9')
})

test('a list requested before a save cannot undo it in the table', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  await volumes.row(FIRST).idButton.click()
  await drawer.reviewForm.note.fill('Looks fine')

  // The first filtered list is read before the save but arrives after it.
  let deliverOldList = () => {}
  const delivered = new Promise<void>((resolve) => (deliverOldList = resolve))
  let oldListRead = () => {}
  const read = new Promise<void>((resolve) => (oldListRead = resolve))
  await page.route('**/api/volumes?eligibility=Supported', async (route) => {
    const response = await route.fetch()
    oldListRead()
    await delivered
    await route.fulfill({ response }).catch(() => {})
  }, { times: 1 })
  await volumes.viewFilter.selectOption('Supported')
  await read

  await drawer.reviewForm.submitButton.click()
  await expect(drawer.savedReview.note).toHaveText('Looks fine')
  deliverOldList()
  await expect(volumes.resultCount).toHaveText('1 - 4 out of 4 volumes')
  await expect(volumes.row(FIRST).reviewStatus).toHaveText('Reviewed')
})

test('repeated clicks while saving send one request', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  const save = await holdRequests(page, '**/review')
  await volumes.row(FIRST).idButton.click()
  await drawer.reviewForm.note.fill('Only once')
  await drawer.reviewForm.submitButton.click()
  await expect(drawer.reviewForm.submitButton).toHaveText('Saving…')
  await drawer.reviewForm.submitButton.click({ force: true })
  await drawer.reviewForm.submitButton.press('Enter')

  save.release()
  await expect(drawer.savedReview.note).toHaveText('Only once')
  expect(save.requests).toHaveLength(1)
})

test('shows the saved review when someone else was first', async ({ page, request }) => {
  const { stats, volumes, drawer } = volumeReviewPageModel(page)
  const { reviewForm, savedReview } = drawer
  await page.goto('/')
  await volumes.row(FIRST).idButton.click()
  await reviewForm.note.fill('My note')
  await request.post(`/api/volumes/${FIRST}/review`, { data: { note: 'Their note' } })
  await reviewForm.submitButton.click()

  await expect(savedReview.note).toHaveText('Their note')
  await expect(savedReview.conflict).toContainText('Your note: “My note”')
  await expect(savedReview.panel).toBeFocused()
  await expect(volumes.row(FIRST).reviewStatus).toHaveText('Reviewed')
  await expect(stats.needsReview).toHaveText('9')
})

test('closing returns focus to the table after the filter changed', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  const row = volumes.row(FIRST)

  await row.idButton.click()
  await volumes.viewFilter.selectOption('Supported')
  await expect(volumes.resultCount).toHaveText('1 - 4 out of 4 volumes')
  await page.keyboard.press('Escape')
  await expect(drawer.title).toBeHidden()
  await expect(row.idButton).toBeFocused()

  await row.idButton.click()
  await volumes.viewFilter.selectOption('Unsupported')
  await expect(volumes.resultCount).toHaveText('1 - 5 out of 5 volumes')
  await page.keyboard.press('Escape')
  await expect(drawer.title).toBeHidden()
  await expect(volumes.card).toBeFocused()
})

test('counts an emoji as one character, as the server does', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  await page.goto('/')
  await volumes.row(FIRST).idButton.click()
  await drawer.reviewForm.note.fill('🙂'.repeat(500))
  await expect(drawer.reviewForm.characterCount).toHaveText('500 / 500')
  await drawer.reviewForm.submitButton.click()
  await expect(drawer.savedReview.reviewedBy).toHaveText('Automation')
})
