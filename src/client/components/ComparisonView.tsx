import { useQueries } from '@tanstack/react-query'
import { volumeQuery } from '../queries.ts'
import styles from './ComparisonView.module.css'
import { DrawerBody, DrawerHeader } from './Drawer.tsx'
import { LineKey } from './UtilizationCharts.tsx'
import { VOLUME_DETAIL_ROWS } from './volumeDetailRows.tsx'
import { VolumeUtilization } from './VolumeUtilization.tsx'

// The Volume IDs are the column headers.
const ROWS = VOLUME_DETAIL_ROWS.filter((row) => row.label !== 'Volume ID')

/** The drawer's contents for two volumes side by side. */
export function ComparisonView({ volumeIds }: { volumeIds: string[] }) {
  const results = useQueries({ queries: volumeIds.map((id) => volumeQuery(id)) })
  const error = results.find((result) => result.isLoadingError)?.error ?? null

  return (
    <>
      <DrawerHeader title="Compare volumes" />
      <DrawerBody
        label="Volume comparison"
        isLoading={!error && results.some((result) => result.isPending)}
        error={error}
        errorTitle="Couldn't load these volumes"
      >
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <span className="visually-hidden">Detail</span>
              </th>
              {results.map(({ data: volume }, index) => (
                <th key={volumeIds[index]} scope="col">
                  <LineKey index={index} />
                  <div>{volumeIds[index]}</div>
                  <div className={styles.name} title={volume?.name ?? undefined}>
                    {volume && (volume.name ?? 'No Name tag')}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ label, render }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {results.map(({ data: volume }, index) => (
                  <td key={volumeIds[index]}>
                    {volume ? (
                      render(volume)
                    ) : (
                      <span className={`skeleton ${styles.placeholder}`} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <VolumeUtilization volumeIds={volumeIds} />
      </DrawerBody>
    </>
  )
}
