import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { RANGES, type Range } from '../../shared/constants.ts'
import styles from './Select.module.css'

interface SelectProps<T extends string> {
  label: string
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

export function Select<T extends string>(props: SelectProps<T>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={props.hideLabel ? 'visually-hidden' : styles.label}>
        {props.label}
      </label>
      <span className={styles.control}>
        <select
          id={id}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value as T)}
        >
          {props.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden />
      </span>
    </div>
  )
}

const RANGE_LABELS: Record<Range, string> = {
  '3h': 'Last 3 hours',
  '24h': 'Last 24 hours',
}

const RANGE_OPTIONS = RANGES.map((range) => ({ value: range, label: RANGE_LABELS[range] }))

export function RangeSelect(props: {
  label: string
  value: Range
  onChange: (value: Range) => void
}) {
  return <Select {...props} hideLabel options={RANGE_OPTIONS} />
}
