import { expect, it } from 'vitest'
import { formatDate, formatDateTime } from '../src/client/format.ts'

it('formats UTC dates with three-letter months', () => {
  expect(formatDate('2026-02-11T10:05:00Z')).toBe('11 Feb 2026')
  expect(formatDate('2026-09-01T00:30:00Z')).toBe('1 Sep 2026')
  expect(formatDateTime('2025-12-31T23:45:00Z')).toBe('31 Dec 2025, 23:45')
})
