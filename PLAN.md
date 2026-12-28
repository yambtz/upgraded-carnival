# Volume Review: delivery plan

**Plan:** `volume-review` · **Revision:** 1 (approved) · **Date:** 27 Dec 2026

Sources: [candidate-brief.md](./candidate-brief.md) for behavior, [design-spec.md](./design-spec.md) for visuals, [volumes.json](./volumes.json) for data. If this plan disagrees with the brief, the brief wins.

## Goal

A storage analyst filters volumes by eligibility, inspects one, and saves a review note once. A review never changes eligibility, AutoScale status or details, and nothing here touches AWS.

## How we work

- Work happens on `main`, with no branches or PRs. I build one slice at a time and stop for your review.
- After you accept a slice, it becomes one local commit. Nothing is pushed unless you ask.
- `volumes.json` stays unmodified. Other scenarios get their own fixture files.

## Stack

| Concern | Choice | Why |
|---|---|---|
| Language | TypeScript 7, one npm package | API types shared by client and server without workspace setup |
| Frontend | React 19, Vite 8, scaffolded with `create-vite` (`react-ts`) | Plain SPA with an explicit HTTP boundary |
| Table | Semantic HTML table | 12 rows and fixed columns, with no client-side sorting or paging |
| API | Hono 5 on `@hono/node-server` | Small, and testable with `app.request()` without opening a port |
| Validation | Zod 4 | Rejects bad input at the API boundary |
| Server state | TanStack Query 5 | Keys requests by volume and range, which prevents stale data; also covers retry and save state |
| Styling | CSS Modules and CSS variables | Spec colors, radii and shadows become tokens |
| Drawer | Radix Dialog | Focus trap, Escape, focus return |
| Charts | Recharts 3 | Axes and resizing |
| Fonts | Fontsource Inter and Outfit | Bundled locally |
| Tests | Vitest for the API, Playwright for the browser | Rules tested at the API, main flow tested end to end |

Local tools: Node 26, pinned in `.node-version` for fnm. In development, Vite proxies `/api` to Hono. `npm start` builds the app and serves both from one port.

## Architecture

```text
src/shared/   API types, eligibility and range constants
src/server/   fixture loading, in-memory store, utilization maths, routes
src/client/   api client and queries, components, tokens, formatting
tests/        API tests, browser tests, extra fixtures
```

The server creates the app from injected inputs: `createApp({ volumes, now })`. Tests can then supply their own data and clock.

### API

| Request | Returns | Errors |
|---|---|---|
| `GET /api/summary` | Total, needs-review count, count per eligibility | |
| `GET /api/volumes?eligibility=` | Matching rows in fixture order, without history | 400 unknown value |
| `GET /api/volumes/:id` | Full details and review, without history | 404 |
| `GET /api/volumes/:id/utilization?range=3h\|24h` | Samples in range | 400, 404 |
| `GET /api/fleet/utilization?range=3h\|24h` | Points, volumes covered, total volumes | 400 |
| `POST /api/volumes/:id/review` with `{ note }` | Updated volume and summary | 400 invalid note or JSON, 404, 409 already reviewed |
| `PUT /api/volumes/:id/plan` with `{ action }`, or `null` for no plan | Updated volume | 400 unknown action or one that doesn't apply, 404, 409 not reviewed yet |

Errors share one shape: `{ error: { code, message } }`. Client-supplied `reviewedBy` and `reviewedAt` are ignored.

## Decisions

| ID | Decision | Reason |
|---|---|---|
| D1 | Time ranges end at the newest sample in the dataset, not at the real time | Samples end at 11 Feb 2026 12:00 UTC, so real time would always give empty charts |
| D2 | A range excludes its start and includes its end: 3h is 6 samples, 24h is 48 | Matches the 48 samples per volume in the fixture |
| D3 | `reviewedAt` uses the real server clock | It records when the review happened. New reviews will therefore be dated later than the sample data |
| D4 | The summary is a separate request from the table | Changing the filter can't blank or change the stat cards |
| D5 | Show `usedGiB` and `utilizationPct` as supplied, not derived from history | They differ slightly in the fixture, for example 737 and 737.3 GiB |
| D6 | Fleet averages show one decimal; volume percentages show as supplied | The latest average is 36.1%, and rounding would hide small movements |
| D7 | Last attached shows the date; review Start Time shows date and time, both UTC | The spec only asks for dates, but a column called Start Time needs a time |
| D8 | If a save returns 409, reload and show the saved review. If its note differs from the one typed, show the typed note above it | The first attempt may have succeeded with its reply lost, or someone else reviewed first, and then the typed note shouldn't just vanish |
| D9 | The table scrolls inside its card, which takes the rest of the screen: at least about 235 px, at most the height of its rows | The spec sets no height. With the charts in place, this is what just fits at 1440 x 900 without a page-level scrollbar |
| D10 | Units such as GiB use the secondary text color, not the spec's muted gray | The muted gray has a contrast of 2.71:1; 4.5:1 is the usual minimum |
| D11 | Each component fetches its own data and shows its own error; any Retry reloads everything that failed. If the summary failed too, as when the server is down, the charts are left out so there's only one error | A failed range change shouldn't hide a table that loaded |
| D12 | Chart value axes start at 0 | Small movements would otherwise look dramatic. The trade-off is a flatter line |
| D13 | The saved review sits in the drawer's fixed footer, where the review form goes for other volumes | It stays visible without scrolling past the charts, and saving replaces the form in place |
| D14 | On windows wider than 900 px the drawer doesn't block the page: clicking another Volume ID swaps its contents, and only Close or Escape dismisses it. Narrower windows keep it modal | A usability choice that departs from the spec's "as a modal": reviewing several volumes in a row is faster without closing the drawer each time. The brief allows either reading |
| D15 | The supplied logo image replaces an Outfit wordmark | It's Datafy's real logo, with its own lettering |
| D16 | A save that fails after the user has moved on shows a page message naming the volume. "Open and retry" brings back the note, and leaving that volume again discards it | The form that would show the error is gone, and D14 encourages moving on while a save is running |
| D17 | Comparing reuses the drawer at 600px, with no eligibility notes, tags or review form. In its charts a line's color and dash mean the volume, not the metric. Changing the selection closes it | Two columns don't fit the spec's 428px. The brief asks for a side-by-side view, and reviewing stays a one-volume task |
| D18 | A plan is a dropdown that saves on choice. "No plan recorded" is an option, so a wrong choice can be undone. Delete volume is last and red, with "This is only a plan. The volume hasn't been deleted." and no confirmation dialog | Nothing is destroyed, and a dialog would suggest otherwise |
| D19 | "Migrate to gp3" is hidden for volumes that are already gp3, and the server rejects it for them | It could never be a real plan. 8 of the 12 volumes are gp3 |
| D20 | Only the action is stored, not who or when. The last save wins | The user is always "Automation", and a time beside "Delete volume" could read as when it ran. Unlike a review, a plan can be changed |
| D21 | All dropdowns use Radix Select, from the same family as the drawer | They match and can be styled. With save-on-choice, arrow keys only move the highlight, and typing on a closed menu does nothing |

## Core slices

Each slice ends with something you can run.

### S1. Project and read API

Scaffold, fixture loading, store, and all five read endpoints.

- **A1** Summary: 12 total, 10 needing review; 4 Supported, 3 Pending Setup, 5 Unsupported.
- **A2** Filters return the right volumes in fixture order. Unknown filters and ranges return 400, unknown IDs 404.
- **A3** Fleet data covers 9 of 12 volumes. The 12:00 UTC point is 36.1% and 2,510.8 GiB. Ranges return 6 and 48 points.
- **A4** Volumes without samples are excluded from the average. If no volume has samples, the result is empty.
- **Check:** API tests, plus `curl`.

### S2. Page, table and filter

Shell, stat cards, tab strip, table, Volume view dropdown, page states.

- **A5** Matches the spec's layout, column widths and tokens at 1440 x 900.
- **A6** The result count follows the filter; stat cards don't.
- **A7** The 100-character name wraps. Missing values show "N/A", and a missing name shows "No Name tag".
- **A8** Loading, empty, empty-filter and error states work. Retry reloads whatever failed, and counts are unknown until loaded.
- **Check:** browser comparison with the spec; simulated empty, slow and failed responses.

### S3. Fleet charts

A reusable chart panel, then the fleet section.

- **A9** Shows the coverage note and defaults to 3 hours. The range is independent of the filter and the drawer.
- **A10** Shows a skeleton while loading, "No Results" when empty, and nothing on error except the page's shared retry.
- **A11** Each chart has a text summary of its latest value and range.
- **Check:** displayed values match A3.

### S4. Volume drawer

Details, eligibility notes, tags, volume charts, saved review.

- **A12** Shows every field in the brief, with missing values handled.
- **A13** The Volume ID opens it by keyboard. Close and Escape return focus to that ID, or to the table card if a filter has removed it.
- **A14** `vol-0c47e8b15a2d9f630` shows "No Results" in both panels.
- **A15** Switching volume or range during a slow request never shows the previous data.
- **Check:** keyboard-only pass; delayed responses.

### S5. Save a review

Review endpoint, form, and updates across the page.

- **A16** Trims the note and accepts 1 to 500 characters, counting an emoji such as 🙂 as one. Missing, non-string, blank, invisible-only and 501-character notes return 400.
- **A17** Repeat reviews return 409 and keep the original note. Of two simultaneous reviews, only one succeeds.
- **A18** Only the review fields change; every other field stays identical.
- **A19** After a save, the table, drawer and count update: 10 becomes 9. Refreshing the browser keeps the review.
- **A20** Submission is disabled while saving. A failed save keeps the note and allows retry, even if the user has moved to another volume. A save with no reply fails after 15 seconds.
- **A21** Closing the drawer or clicking straight to another volume discards the draft. A save that finishes late never affects another volume's drawer.
- **Check:** API tests, plus a browser pass through each reference state.
- **From review:** return 400 for malformed JSON, which currently falls through to a 500. Update the table from the save response, because a failed background refresh is silent. Set `networkMode: 'always'` for saves too.

### S6. Core verification

- **A22** A Playwright test covers filter, open, blank-note rejection, successful save, and refresh, plus a failed load with Retry.
- **A23** All ten reference states in the spec are checked, along with a narrow laptop width, keyboard focus and labels.
- **A24** The README covers starting, testing, tradeoffs, unfinished work, and the agent decisions we checked or changed.

**Core gate:** all of A1 to A24 pass before any follow-up starts.

## Follow-up slices

They are independent in behavior but share the table and drawer, so we do them in order.

| Slice | Outcome | Main checks |
|---|---|---|
| S7. Compare volumes | Select two volumes and see them side by side | Selection stops at two; missing values show "N/A"; readable on a small screen; no score or winner |
| S8. Planned action | Record intent: Keep as is, Enable AutoScale, Migrate to gp3, Delete volume | "No plan recorded" is explicit; review status and eligibility don't change; Delete says that nothing is deleted in AWS |
| S9. Changed utilization | Flag volumes whose 24-hour average has moved since their review | A separate fixture shows 12% to 70%; the drawer shows both values and the review time; eligibility doesn't change |

### Open questions, to settle when we reach each slice

| ID | Question | Recommendation |
|---|---|---|
| O1 | S7: does the selection survive a filter change? | Settled in S7: yes, with a visible "2 of 2 selected" count and a Clear action |
| O2 | S8: can a plan be recorded before review, or changed later? | Settled in S8: only after review, as the brief describes. It can be changed or cleared |
| O3 | S9: how much movement counts as a change? | 10 percentage points in either direction, to ignore normal variation |
| O4 | S9: where does the "before" value come from? | Store the 24-hour average with the review. Existing history is too short to recalculate it later |

O4 adds a stored value beyond the core's "save only" list, so it stays out until S9.

## Known limits

- Restarting the backend clears reviews. In development, editing a server file also restarts it.
- There is no sign-in, so every review is recorded as "Automation".
- Out of scope: search, sorting, pagination, a working Filters panel, authentication, databases, deployment.

## Status

| Slice | State |
|---|---|
| S1 | Done |
| S2 | Done |
| S3 | Done |
| S4 | Done |
| S5 | Done |
| S6 | Done, core reviewed and fixed |
| S7 | Done |
| S8 | Done |
| S9 | Not started |
