export const RESULTS_ID = 'volume-results'

export const volumeButtonId = (volumeId: string) => `open-${volumeId}`

/**
 * Focuses a volume's button in the table, or the table's card if the volume isn't
 * listed. Looked up by ID because changing the filter replaces the table's rows.
 */
export function focusVolume(volumeId: string) {
  const button = document.getElementById(volumeButtonId(volumeId))
  const target = button ?? document.getElementById(RESULTS_ID)
  target?.focus()
}
