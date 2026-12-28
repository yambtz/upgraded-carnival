# Volume Review

A one-screen app for a storage analyst: filter volumes by autoscaling eligibility, inspect one, and save a review note. A review never changes a volume's eligibility, AutoScale status or details, and nothing here touches AWS.

React and Vite in the browser, a Hono API on Node, and in-memory storage. The behavior comes from [candidate-brief.md](./candidate-brief.md) and the visuals from [design-spec.md](./design-spec.md). [PLAN.md](./PLAN.md) has the full list of decisions (D1 to D21).

## Start

You need Node 26. With fnm, `fnm use --install-if-missing` picks up the version from `.node-version`.

```sh
npm install
npm start
```

Then open http://127.0.0.1:8787. For development, `npm run dev` reloads on changes and runs at http://localhost:5173.

Reviews last as long as the server runs. Restarting it resets the data, and so does editing a server file under `npm run dev`.

## Test

```sh
npm test                # API rules and date formatting
npm run lint
npx playwright install --only-shell chromium   # once
npm run test:browser    # main flow, failures, and saves that overlap
```

Each browser test starts its own server with fresh data, so your reviews aren't touched.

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

- The server does all filtering, totals, aggregation and validation. The browser shows the server's messages. The one rule it repeats is the 500-character limit, for the counter.
- Each component fetches the data it needs. TanStack Query keys requests by volume and range, so a late reply can't show up in the wrong place.
- The store checks for an existing review and saves the new one in one synchronous step, so only one of two simultaneous reviews succeeds.

## Tradeoffs

- **Time ranges end at the newest sample**, not the real time, because the sample data stops at 11 Feb 2026 12:00 UTC. New reviews still get the real server time, so they're dated later than the samples.
- **The drawer doesn't block the page** on windows wider than 900 px, although the spec says "as a modal". This is a usability choice: an analyst reviewing several volumes can click from one to the next without closing the drawer each time. The width is checked when the drawer opens; at 900 px or less it's modal, because it covers most of the page.
- **A failed save is never silent.** If it fails after you've moved to another volume, a message names the volume and keeps the note for a retry.
- **A planned action saves as soon as it's chosen**, with no confirmation, even for Delete volume. It's only a note and can be changed or cleared, and the page says that nothing was deleted. If two people plan the same volume, the last choice wins.
- **The logo is the supplied image**, so its wordmark uses Datafy's own lettering instead of Outfit.
- **The table scrolls inside its card.** At 1440 x 900 it shows just over two rows below the charts. On shorter windows the page scrolls too.
- **Units are darker than the spec's gray**, which was hard to read. The spec's hover blue is also slightly below the usual contrast minimum (4.07:1 on buttons, where 4.5:1 is typical), and is unchanged.
- **Recharts makes up much of the JavaScript**, about 240 KB compressed in total. That's fine locally; a deployed version could load the charts separately.

## Working with a coding agent

An agent wrote the code in small slices, and each slice was reviewed before the next. Some of what was checked or changed:

- **One source for the volume type.** The agent wrote the type and the validation schema separately. The type now comes from the schema.
- **Queries moved into components.** The page first fetched everything and passed it down through props.
- **The drawer became non-blocking.** The first version was a strict modal, so switching volumes meant closing it first.
- **A separate review found real bugs.** The table collapsed to its minimum height in Safari's engine, and changing the filter while offline loaded forever. It also found that the API tests still passed when every row said "not reviewed".
- **A second review checked every line of the brief and spec.** It found that a slow table request could undo a saved review on screen, that a save failing after you'd switched volumes was silent, and that the character counter disagreed with the server about emoji.
- **The tests were tested.** Undoing each of those fixes, and breaking the filter and Retry, made a test fail. One new test didn't catch its bug at first and was corrected.

## Not done

- One of the follow-up tasks: changed utilization. Comparing volumes and planned actions are built.
- There's no sign-in, so every review is recorded as "Automation".
- Nothing updates live. A second reviewer finds out about an existing review when they save, or when the page refetches.
- More than one server would need a database, with the "already reviewed" check inside the write itself.
- Automated browser tests run in Chromium only. WebKit was checked by hand-run scripts, Firefox only for the table layout, and no real screen reader was used.
