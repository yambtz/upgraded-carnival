import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Shell } from './components/Shell.tsx'
import { VolumeReviewPage } from './VolumeReviewPage.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // The page has its own Retry, so report a failure after one quiet attempt.
      retry: 1,
      // Without this, requests made offline wait forever instead of failing.
      networkMode: 'always',
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Shell>
        <VolumeReviewPage />
      </Shell>
    </QueryClientProvider>
  )
}

export default App
