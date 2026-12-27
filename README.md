# Volume Review

A one-screen app for a storage analyst: filter volumes by autoscaling eligibility, inspect one, and save a review note. A review never changes a volume's eligibility, AutoScale status or details, and nothing here touches AWS.

React and Vite in the browser, a Hono API on Node, and in-memory storage. The behavior comes from [candidate-brief.md](./candidate-brief.md) and the visuals from [design-spec.md](./design-spec.md). [PLAN.md](./PLAN.md) has the full list of decisions (D1 to D14).

## Start

You need Node 26. With fnm, `fnm use --install-if-missing` picks up the version from `.node-version`.

```sh
npm ci
npm start
```

Then open http://127.0.0.1:8787. For development, `npm run dev` reloads on changes and runs at http://localhost:5173.

Reviews last as long as the server runs. Restarting it resets the data, and so does editing a server file under `npm run dev`.

## Test

```sh
npm test                # API rules, 40 tests
npm run lint
npx playwright install --only-shell chromium   # once
npm run test:browser    # main flow, failed save, failed load
```

The browser tests start their own server on port 8788, so they don't touch your reviews.

## Try the other states

| State | How |
|---|---|
| Empty account | `VOLUMES_FILE=tests/fixtures/empty.json npm start` |
| Failed load or save | Set the browser's network tools to Offline, then change the filter or save a note |
| Loading or saving | Throttle the network in the browser's tools |
| Rejected request | The command below returns 400 and saves nothing |

```sh
curl -i http://127.0.0.1:8787/api/volumes/vol-0a1b2c3d4e5f60718/review \
  -H 'Content-Type: application/json' -d '{"note":"   "}'
```

## How it fits together

```text
src/shared/   API types, options, and the Zod schemas the types come from
src/server/   routes, in-memory store, utilization maths, fixture loading
src/client/   components, API queries, formatting
tests/        API tests, browser tests, extra fixtures
```

- The server does all filtering, totals, aggregation and validation. The browser shows the server's messages and doesn't repeat its rules.
- Each component fetches the data it needs. TanStack Query keys requests by volume and range, so a late reply can't show up in the wrong place.
- The store checks for an existing review and saves the new one in one synchronous step, so only one of two simultaneous reviews succeeds.

## Tradeoffs

- **Time ranges end at the newest sample**, not the real time, because the sample data stops at 11 Feb 2026 12:00 UTC. New reviews still get the real server time, so they're dated later than the samples.
- **The drawer doesn't block the page** on windows wider than 900 px. The spec calls it a modal, but the brief describes going straight from one volume to another. Narrower windows keep it modal.
- **The table scrolls inside its card.** At 1440 x 900 it shows about 2.5 rows below the charts. On shorter windows the page scrolls too.
- **Units are darker than the spec's gray**, which was hard to read. The spec's hover blue is also slightly below the usual contrast minimum (4.07:1 on buttons, where 4.5:1 is typical), and is unchanged.
- **Recharts makes up much of the JavaScript**, about 219 KB compressed in total. That's fine locally; a deployed version could load the charts separately.

## Working with a coding agent

An agent wrote the code in small slices, and each slice was reviewed before the next. Some of what was checked or changed:

- **One source for the volume type.** The agent wrote the type and the validation schema separately. The type now comes from the schema.
- **Queries moved into components.** The page first fetched everything and passed it down through props.
- **The drawer became non-blocking.** The first version was a strict modal, so switching volumes meant closing it first.
- **A separate review found real bugs.** The table collapsed to its minimum height in Safari's engine, and changing the filter while offline loaded forever. It also found that the API tests still passed when every row said "not reviewed".
- **The browser tests were tested.** Breaking the filter, Retry, the kept note and the update after a save each made one fail.

## Not done

- The follow-up tasks: comparing volumes, planned actions and changed utilization.
- There's no sign-in, so every review is recorded as "Automation".
- Nothing updates live. A second reviewer finds out about an existing review when they save, or when the page refetches.
- More than one server would need a database, with the "already reviewed" check inside the write itself.
- Automated browser tests run in Chromium only. WebKit was checked by hand-run scripts, Firefox only for the table layout, and no real screen reader was used.
