import * as RadixSelect from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { useId, type KeyboardEvent } from 'react'
import { RANGES, type Range } from '../../shared/constants.ts'
import styles from './Select.module.css'

interface SelectProps<T extends string> {
  label: string
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean
  /** IDs of the elements that explain this field. */
  describedBy?: string
  value: T
  options: { value: T; label: string; isDestructive?: boolean }[]
  onChange: (value: T) => void
}

/** Radix changes the value when a letter is typed on a closed menu, which is easy to do by accident. */
function ignoreTyping(event: KeyboardEvent) {
  const isShortcut = event.ctrlKey || event.metaKey || event.altKey
  if (event.key.length === 1 && event.key !== ' ' && !isShortcut) event.preventDefault()
}

export function Select<T extends string>(props: SelectProps<T>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={props.hideLabel ? 'visually-hidden' : styles.label}>
        {props.label}
      </label>
      <RadixSelect.Root value={props.value} onValueChange={(value) => props.onChange(value as T)}>
        <RadixSelect.Trigger
          id={id}
          className={styles.trigger}
          aria-describedby={props.describedBy}
          onKeyDown={ignoreTyping}
        >
          <RadixSelect.Value>
            {props.options.find((option) => option.value === props.value)?.label}
          </RadixSelect.Value>
          <ChevronDown size={16} aria-hidden />
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content className={styles.menu} position="popper" sideOffset={4}>
            <RadixSelect.Viewport>
              {props.options.map((option) => (
                <RadixSelect.Item
                  key={option.value}
                  value={option.value}
                  className={`${styles.option} ${option.isDestructive ? styles.destructive : ''}`}
                >
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                  <RadixSelect.ItemIndicator>
                    <Check size={16} aria-hidden />
                  </RadixSelect.ItemIndicator>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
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
