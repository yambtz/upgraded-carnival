/** Fleet averages have long fractions; everything else has at most one decimal. */
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

// en-US because British English shortens September to four letters.
const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })

export const MISSING = 'N/A'

/** Formats a value, or shows "N/A" when the API has none. */
export function orMissing<T extends string | number>(
  value: T | null,
  format: (value: T) => string = String,
) {
  return value === null ? MISSING : format(value)
}

export const formatNumber = (value: number) => number.format(value)
export const formatPercent = (value: number) => `${number.format(value)}%`
export const formatGiB = (value: number) => `${number.format(value)} GiB`

/** e.g. "12:00", in UTC. */
export const formatTime = (at: string | number) => time.format(new Date(at))

/** e.g. "11 Feb 2026", in UTC. */
export function formatDate(at: string | number) {
  const date = new Date(at)
  return `${date.getUTCDate()} ${month.format(date)} ${date.getUTCFullYear()}`
}

/** e.g. "11 Feb 2026, 12:00", in UTC. */
export const formatDateTime = (at: string | number) => `${formatDate(at)}, ${formatTime(at)}`
