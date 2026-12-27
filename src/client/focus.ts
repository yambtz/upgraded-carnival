export const RESULTS_ID = 'volume-results'
export const COMPARE_BUTTON_ID = 'compare-volumes'

export const volumeButtonId = (volumeId: string) => `open-${volumeId}`

export function focusResults() {
  document.getElementById(RESULTS_ID)?.focus()
}

/** Does nothing while the button is disabled or gone, so focus stays where the user put it. */
export function focusCompareButton() {
  document.getElementById(COMPARE_BUTTON_ID)?.focus()
}

/**
 * Focuses a volume's button in the table, or the table's card if the volume isn't
 * listed. Looked up by ID because changing the filter replaces the table's rows.
 */
export function focusVolume(volumeId: string) {
  const button = document.getElementById(volumeButtonId(volumeId))
  if (button) button.focus()
  else focusResults()
}
