import type { Page } from '@playwright/test'

/**
 * Names for the parts of the Volume Review page, laid out as a user sees them.
 * Selectors belong here; what should be true of them belongs in the tests.
 */
export class VolumeReviewPageModel {
  readonly stats
  readonly fleetUtilization
  readonly volumes
  readonly drawer

  constructor(page: Page) {
    this.stats = statCards(page)
    this.fleetUtilization = fleetUtilization(page)
    this.volumes = volumes(page)
    this.drawer = drawer(page)
  }
}

function statCards(page: Page) {
  const valueUnder = (label: string) =>
    page
      .getByRole('main')
      .getByText(label, { exact: true })
      .first()
      .locator('xpath=following-sibling::p[1]')

  return {
    total: valueUnder('Total volumes'),
    needsReview: valueUnder('Needs review'),
  }
}

function fleetUtilization(page: Page) {
  const section = page.getByRole('region', { name: 'Utilization over time', exact: true })
  return {
    coverage: section.getByText(/volumes with utilization data$/),
    charts: section.getByRole('img', { name: /latest value/ }),
  }
}

function volumes(page: Page) {
  const results = page.getByRole('region', { name: 'Volume results' })
  const loadError = results.getByRole('alert')

  return {
    viewFilter: page.getByLabel('Volume view'),
    resultCount: results.getByRole('status'),
    loadError: {
      message: loadError,
      retryButton: loadError.getByRole('button', { name: 'Retry' }),
    },
    row(volumeId: string) {
      const idButton = page.getByRole('button', { name: volumeId })
      const cells = results.getByRole('row').filter({ has: idButton }).getByRole('cell')
      return {
        idButton,
        eligibility: cells.nth(4),
        reviewStatus: cells.nth(6),
      }
    },
  }
}

function drawer(page: Page) {
  const dialog = page.getByRole('dialog')
  const review = dialog.getByRole('region', { name: 'Review', exact: true })
  const reviewRecord = review.getByRole('table').getByRole('cell')

  return {
    title: dialog.getByRole('heading', { level: 2 }),
    eligibilityNotes: dialog.getByRole('list'),
    utilizationChart: dialog.getByRole('img', { name: /^Utilization:/ }),
    reviewForm: {
      note: review.getByLabel('Review note'),
      error: review.getByRole('alert'),
      /** Reads "Save review", "Saving…" or "Retry". */
      submitButton: review.getByRole('button'),
    },
    savedReview: {
      note: review
        .getByRole('heading', { name: 'Saved review' })
        .locator('xpath=following-sibling::p[1]'),
      type: reviewRecord.nth(0),
      reviewedBy: reviewRecord.nth(1),
    },
  }
}
