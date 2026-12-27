import { useQuery } from '@tanstack/react-query'
import { ELIGIBILITIES, type Eligibility } from '../../shared/constants.ts'
import { summaryQuery } from '../queries.ts'
import { Select } from './Select.tsx'

const ALL = 'All Volumes'

function option<T extends string>(name: T, count: number | undefined) {
  return { value: name, label: count === undefined ? name : `${name} (${count})` }
}

interface VolumeViewSelectProps {
  /** Null means all volumes. */
  value: Eligibility | null
  onChange: (value: Eligibility | null) => void
}

export function VolumeViewSelect({ value, onChange }: VolumeViewSelectProps) {
  const { data: summary } = useQuery(summaryQuery)
  return (
    <Select<Eligibility | typeof ALL>
      label="Volume view"
      value={value ?? ALL}
      options={[
        option(ALL, summary?.total),
        ...ELIGIBILITIES.map((name) => option(name, summary?.byEligibility[name])),
      ]}
      onChange={(selected) => onChange(selected === ALL ? null : selected)}
    />
  )
}
