# Volume Review design specification

This document is the visual reference. The desktop frame is **1440 x 900 CSS pixels**; adapt it to your laptop while keeping the layout and content readable. Follow `candidate-brief.md` for functionality.

The screen is a page inside Datafy Fleet Manager and uses its vocabulary: volumes, Volume ID, Instance ID, Current Size, Original Size, Utilization, IOPS, Throughput, Cluster, Node Group, Volume tags, AutoScale status, and Autoscaling Eligibility.

## Layout

- **Shell:** 220 px sidebar (Datafy logo and wordmark on top, Help at the bottom), 60 px top bar with the page name "Fleet Manager" in Outfit and a pill-shaped account chip on the right. Navigation (Fleet Manager, Reports, Exploration with a "Beta" chip, Settings), unrelated controls, and the assessment date are decorative.
- **Content:** white panel, 24 px padding. Stat cards, the fleet "Utilization over time" section, a tab strip with one active tab ("Volume Review"), then the table.
- **Stat cards:** two cards in the style of Fleet Manager's summary cards: "Total volumes" (All volumes in account) and "Needs review" (Volumes without a saved review). Each shows a large value; both ignore the filter.
- **Fleet utilization:** a card-style section under the stat cards, as on Fleet Manager's Reports page. Title "Utilization over time" (Outfit 18 px) with the coverage note beneath ("9 of 12 volumes with utilization data", 12 px secondary) and the range dropdown ("Last 3 hours" / "Last 24 hours") on the right. Two panels side by side, "Utilization" (%) and "Usage" (GiB), each about 180 px tall with the chart panel style below. It ignores the Volume view filter.
- **Table:** a "Volume view" dropdown (All Volumes plus a count) and a decorative Filters button above; scrolling body, sticky column header, and a result line below ("1 - 12 out of 12 volumes"). Columns and widths: Volume 24% / Instance ID 15% / Current Size 11% / Utilization 10% / Eligibility 13% / AutoScale 15% / Review status 12%. Volume shows the Volume ID as a blue link-button with the Name tag beneath it. Wrap long values. Footer explains that reviews preserve eligibility and AutoScale status and change nothing in AWS.
- **Drawer:** 428 px wide, opening from the right as a modal. Details in label/value rows as on the Fleet Manager volume page, then a "Volume tags" section with a count chip, then a "Utilization over time" section: title in Outfit 18 px, a time-range dropdown ("Last 3 hours", "Last 24 hours") on the right, and two stacked chart panels ("Utilization" and "Usage"). A reviewed volume also shows a review record in the style of Fleet Manager's actions table: Type (Review), By, and Start Time (UTC). Scrollable content; the review action stays in the footer. Close button and Escape dismiss it and restore focus to the table.

## Style

Match the Datafy web app: a light UI. Use Inter for body text and Outfit for the wordmark, page and section titles, tabs and stat values; fall back to a system sans-serif if neither is installed. Equivalent local icons are fine; no remote assets are required.

| Element | Colors |
| --- | --- |
| Backgrounds | Sidebar and page frame `#f6f8fe`; top bar, content panel, table and drawer white |
| Text and borders | Main `#071031`; table text `#181d1f`; secondary `#5c6380`; muted units `#949eac`; shell borders `#dce5f3`; card borders `#d3dcfd`; row dividers `#f1f2f4`; control borders `#dbdde4` |
| Action and active navigation | Datafy blue `#2151f5` (hover `#4d74f7`); active nav is a solid `#2151f5` pill with white label and icon; links `#2151f5`; Instance ID chips `#1a41c4` on a light blue fill |
| Supported badge | Text `#0f7a47`; fill `#eafaf1` |
| Pending Setup badge | Text `#8a5a00`; fill `#fff1bd` |
| Unsupported badge | Text `#5c6380`; fill `#eef1f8` |
| Reviewed | `#0f7a47` with a check icon |
| Pagination or selected state | Navy `#0d2062` with white text |
| Charts | Panel card with `#d3dcfd` border, 12 px radius and the card shadow; line `#2151f5` for Utilization and navy `#0d2062` for Usage, 2 px stroke; gridlines `#f1f2f4`; axis labels 12 px `#5c6380`; empty panels show "No Results" centered in `#181d1f` 14 px |

- **Type:** drawer title 22 px (Outfit, weight 600); top bar title 18 px Outfit 500; stat values 18-24 px Outfit 600; table text 14 px Inter 500 with a white header row and regular-weight secondary text; drawer copy 13-14 px; captions 12 px.
- **Shape:** cards and table surface 12 px radius with a `0 4px 26px rgba(0,0,0,0.09)` shadow; inputs, buttons and nav items 8 px; badges and chips 4-6 px.
- **Chart panels:** about 160 px tall inside the 428 px drawer, full width, 12 px gap between panels.
- **Height:** rows at least 58 px, growing with content; buttons and the Volume view dropdown 36-40 px; primary action in the drawer at least 44 px.

Label eligibility with text and color. Keep review status separate. Use visible keyboard focus and labeled controls.

## Formatting

- Show UTC calendar dates, e.g. 11 Feb 2026. "N/A" means no timestamp was supplied; it does not prove the volume was never attached.
- Show sizes as a number followed by a muted unit with thousands separators, e.g. `2,048 GiB`. Show IOPS and Throughput as plain numbers (`3,000`, `125`), and Utilization as a percentage (`36%`).
- Show any missing value as `N/A`, as Fleet Manager does. A null Name tag renders as "No Name tag" in secondary text, with the Volume ID as the main label.
- An AutoScale status is plain text with an info icon: No AutoScaler, Boot Volume, Unattached, Unsupported Volume Size, or Instance Stopped.

## Reference states

| State | Appearance |
| --- | --- |
| table | 12 volumes, 10 needing review; fleet charts on "Last 3 hours"; drawer closed |
| review | orders-db-data (vol-0a1b2c3d4e5f60718), Supported; eligibility notes; both charts on "Last 3 hours"; empty note |
| chart-empty | vol-0c47e8b15a2d9f630 (no Name tag); both chart panels show "No Results" |
| validation | Blank-note error beside input |
| saving | Note retained; progress shown; submission disabled |
| save-error | Note retained; error and retry available |
| reviewed | Details retained; saved note with By and Start Time; 9 needing review |
| loading | Skeleton rows and chart panels; stat card values unknown |
| empty | Empty dataset; both stat cards zero; both fleet panels show "No Results" |
| load-error | Error and retry; stat card values unknown; fleet charts not drawn |

The empty state uses simulated empty data. An empty filtered result may still have nonzero stat card values.
