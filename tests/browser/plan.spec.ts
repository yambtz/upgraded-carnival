import { expect, test } from './test.ts'
import { volumeReviewPageModel } from './volumeReviewPageModel.ts'

const UNREVIEWED = 'vol-0a1b2c3d4e5f60718'
const REVIEWED_IO2 = 'vol-05a9c1d7e3b48f260'
const REVIEWED_GP3 = 'vol-02d8f5b3a1e7c6940'

test('plans, changes and clears an action', async ({ page }) => {
  const { stats, volumes, drawer } = volumeReviewPageModel(page)
  const { action } = drawer.plan
  const row = volumes.row(REVIEWED_IO2)
  await page.goto('/')
  await expect(row.plan).toHaveText('No plan recorded')

  await row.idButton.click()
  await expect(action.control).toHaveText('No plan recorded')
  await action.choose('Delete volume')
  await expect(row.plan).toHaveText('Plan: Delete volume')
  await expect(action.control).toHaveText('Delete volume')
  await expect(action.control).toHaveAccessibleDescription(/hasn't been deleted/)
  await expect(row.reviewStatus).toHaveText('Reviewed')
  await expect(row.eligibility).toHaveText('Pending Setup')
  await expect(stats.needsReview).toHaveText('10')

  await page.reload()
  await expect(row.plan).toHaveText('Plan: Delete volume')
  await row.idButton.click()
  await action.choose('No plan recorded')
  await expect(row.plan).toHaveText('No plan recorded')
})

test('offers a plan only after a review, and only actions that apply', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  const { reviewForm, plan } = drawer
  await page.goto('/')

  await volumes.row(UNREVIEWED).idButton.click()
  await expect(reviewForm.note).toBeVisible()
  await expect(plan.action.control).toBeHidden()
  await expect(volumes.row(UNREVIEWED).plan).toBeHidden()
  await reviewForm.note.fill('Looks fine')
  await reviewForm.submitButton.click()
  await expect(plan.action.control).toHaveText('No plan recorded')

  await volumes.row(REVIEWED_GP3).idButton.click()
  await expect(drawer.title).toHaveText(REVIEWED_GP3)
  await plan.action.control.click()
  await expect(plan.action.options).toHaveText([
    'No plan recorded',
    'Keep as is',
    'Enable AutoScale',
    'Delete volume',
  ])

  // Escape closes the menu first, and the drawer only after that.
  await page.keyboard.press('Escape')
  await expect(plan.action.options).toHaveCount(0)
  await expect(drawer.title).toBeVisible()
  await expect(plan.action.control).toBeFocused()
})

test('saves a plan from the keyboard only when an option is chosen', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  const { action } = drawer.plan
  const saves: unknown[] = []
  page.on('request', (request) => {
    if (request.method() === 'PUT') saves.push(request.postDataJSON())
  })
  await page.goto('/')
  await volumes.row(REVIEWED_IO2).idButton.click()

  await action.control.focus()
  await page.keyboard.press('d')
  await expect(action.control).toHaveText('No plan recorded')
  await page.keyboard.press('Enter')
  await expect(action.options.nth(0)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(action.options.nth(1)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(action.options.nth(2)).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(volumes.row(REVIEWED_IO2).plan).toHaveText('Plan: Enable AutoScale')
  expect(saves).toEqual([{ action: 'Enable AutoScale' }])
})

test('a failed plan goes back to what is saved, and can be chosen again', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  const { action, error } = drawer.plan
  const row = volumes.row(REVIEWED_IO2)
  await page.route('**/plan', (route) => route.abort())
  await page.goto('/')
  await row.idButton.click()

  await action.choose('Keep as is')
  await expect(error).toHaveText("Couldn't save “Keep as is”. Can't reach the server.")
  await expect(action.control).toHaveText('No plan recorded')
  await expect(row.plan).toHaveText('No plan recorded')

  await page.unroute('**/plan')
  await action.choose('Keep as is')
  await expect(row.plan).toHaveText('Plan: Keep as is')
  await expect(error).toBeHidden()
})

test('two quick choices are saved in order', async ({ page }) => {
  const { volumes, drawer } = volumeReviewPageModel(page)
  const { action } = drawer.plan
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  const saves: string[] = []
  await page.route('**/plan', async (route) => {
    saves.push(route.request().postDataJSON().action)
    // Only the first is slow, so sending both at once would save them in the wrong order.
    if (saves.length === 1) await released
    await route.continue()
  })
  await page.goto('/')
  await volumes.row(REVIEWED_IO2).idButton.click()

  await action.choose('Delete volume')
  await action.choose('Keep as is')
  await expect(action.control).toHaveText('Keep as is')
  expect(saves).toEqual(['Delete volume'])

  release()
  await expect(volumes.row(REVIEWED_IO2).plan).toHaveText('Plan: Keep as is')
  expect(saves).toEqual(['Delete volume', 'Keep as is'])
})

test('a plan that fails after leaving the volume is reported', async ({ page }) => {
  const { failedSave, volumes, drawer } = volumeReviewPageModel(page)
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/plan', async (route) => {
    await released
    await route.abort()
  })
  await page.goto('/')
  await volumes.row(REVIEWED_IO2).idButton.click()
  await drawer.plan.action.choose('Keep as is')
  await volumes.row(UNREVIEWED).idButton.click()
  await expect(drawer.title).toHaveText(UNREVIEWED)

  release()
  await expect(failedSave.message).toContainText(`Your plan for ${REVIEWED_IO2} wasn't saved.`)
  await failedSave.openButton.click()
  await expect(drawer.plan.error).toContainText("Couldn't save “Keep as is”.")
})
