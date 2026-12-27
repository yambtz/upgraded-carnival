/** Fleet averages have long fractions; everything else has at most one decimal. */
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export const formatNumber = (value: number) => number.format(value)
export const formatPercent = (value: number) => `${number.format(value)}%`
export const formatGiB = (value: number) => `${number.format(value)} GiB`

/** e.g. "12:00", in UTC. */
export const formatTime = (at: string | number) => time.format(new Date(at))

/** e.g. "11 Feb 2026, 12:00 UTC". Browsers join a combined date and time differently. */
export const formatDateTime = (at: string | number) =>
  `${date.format(new Date(at))}, ${formatTime(at)} UTC`
