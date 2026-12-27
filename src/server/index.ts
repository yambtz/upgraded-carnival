import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app.ts'
import { loadVolumes } from './loadVolumes.ts'

// VOLUMES_FILE runs the app on another fixture, such as tests/fixtures/empty.json.
const app = createApp({
  volumes: loadVolumes(
    process.env.VOLUMES_FILE ?? new URL('../../volumes.json', import.meta.url),
  ),
})

if (process.argv.includes('--serve-client')) {
  app.use('*', serveStatic({ root: './dist' }))
}

serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 8787 }, ({ port }) => {
  console.log(`Volume Review server: http://127.0.0.1:${port}`)
})
