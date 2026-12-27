import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { test as base } from '@playwright/test'
import { createApp } from '../../src/server/app.ts'
import { loadVolumes } from '../../src/server/loadVolumes.ts'

/** Gives every test its own server with fresh data, so saved reviews never leak between tests. */
export const test = base.extend({
  // oxlint-disable-next-line no-empty-pattern -- Playwright needs the destructured argument.
  baseURL: async ({}, provide) => {
    const app = createApp({ volumes: loadVolumes('volumes.json') })
    app.use('*', serveStatic({ root: './dist' }))
    const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 })
    await once(server, 'listening')
    await provide(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)
    server.close()
  },
})

export { expect } from '@playwright/test'
