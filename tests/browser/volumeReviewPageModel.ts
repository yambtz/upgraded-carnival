import type { Locator, Page } from '@playwright/test'

/**
 * Names for the parts of the Volume Review page, laid out as a user sees them.
 * Selectors belong here; what should be true of them belongs in the tests.
 */
export function volumeReviewPageModel(page: Page) {
  return {
    stats: statCards(page),
    failedSave: failedSave(page),
    fleetUtilization: fleetUtilization(page),
    volumes: volumes(page),
    compare: compare(page),
    drawer: drawer(page),
  }
}

/** A dropdown, with its menu of options. */
function dropdown(page: Page, control: Locator) {
  const options = page.getByRole('listbox').getByRole('option')
  return {
    control,
    options,
    /** Matches the start, as options such as "Supported (4)" end with a count. */
    async choose(name: string) {
      await control.click()
      await options.filter({ hasText: new RegExp(`^${name}`) }).click()
    },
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

/** The message about a review or plan that failed to save after the user had moved on. */
function failedSave(page: Page) {
  const message = page.getByRole('alert').filter({ hasText: "wasn't saved" })
  return {
    message,
    openButton: message.getByRole('button', { name: 'Open and retry' }),
    discardButton: message.getByRole('button', { name: 'Discard note' }),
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
    card: results,
    viewFilter: dropdown(page, page.getByRole('combobox', { name: 'Volume view' })),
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
        compareCheckbox: page.getByRole('checkbox', { name: `Select ${volumeId} to compare` }),
        eligibility: cells.nth(4),
        reviewStatus: cells.nth(6).getByText(/^(Reviewed|Needs review)$/),
        plan: cells.nth(6).getByText(/plan/i),
      }
    },
  }
}

/** The controls that appear next to the filter once a volume is selected. */
function compare(page: Page) {
  return {
    count: page.getByText(/^\d of 2 selected$/),
    compareButton: page.getByRole('button', { name: 'Compare' }),
    clearButton: page.getByRole('button', { name: 'Clear' }),
  }
}

function drawer(page: Page) {
  const dialog = page.getByRole('dialog')
  const comparison = dialog.getByRole('region', { name: 'Volume comparison' }).getByRole('table')
  const review = dialog.getByRole('region', { name: 'Review', exact: true })
  const reviewRecord = review.getByRole('table').getByRole('cell')

  return {
    title: dialog.getByRole('heading', { level: 2 }),
    eligibilityNotesHeading: dialog.getByRole('heading', { name: 'Eligibility notes' }),
    eligibilityNotes: dialog.getByRole('list'),
    tagsHeading: dialog.getByRole('heading', { name: 'Volume tags' }),
    utilizationChart: dialog.getByRole('img', { name: /^Utilization[:,]/ }),
    comparison: {
      /** The column headers, without the one above the detail names. */
      volumes: comparison.getByRole('columnheader').filter({ hasText: 'vol-' }),
      /** Both volumes' values for one detail. */
      detail: (name: string) =>
        comparison
          .getByRole('row')
          .filter({ has: page.getByRole('rowheader', { name, exact: true }) })
          .getByRole('cell'),
    },
    reviewForm: {
      note: review.getByLabel('Review note'),
      characterCount: review.getByText(/^\d+ \/ 500$/),
      error: review.getByRole('alert'),
      /** Reads "Save review", "Saving…" or "Retry". */
      submitButton: review.getByRole('button'),
    },
    savedReview: {
      panel: review,
      /** Shown when someone else's review was saved first. */
      conflict: review.getByRole('alert'),
      note: review
        .getByRole('heading', { name: 'Saved review' })
        .locator('xpath=following-sibling::p[1]'),
      type: reviewRecord.nth(0),
      reviewedBy: reviewRecord.nth(1),
    },
    plan: {
      action: dropdown(page, review.getByRole('combobox', { name: 'Planned action' })),
      error: review.getByRole('alert'),
    },
  }
}
