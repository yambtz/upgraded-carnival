# Volume Review for Fleet Manager

Build the supplied one-screen design for a storage analyst using Datafy Fleet Manager. The analyst should be able to **filter volumes by autoscaling eligibility, inspect a volume's details, and save a review note**. A review records human attention and leaves the volume's eligibility, AutoScale status, and details unchanged. Nothing in this app changes anything in AWS.

Use `design-spec.md` and `volumes.json` (12 fictional volumes). This brief defines the required functionality; navigation and unrelated header controls can be decorative.

Choose your stack, libraries, documentation, and coding agents. Generic starters and installed dependencies are allowed. Run the app locally and provide start instructions. Company accounts, VPN, Figma, and deployment are unnecessary.

## Follow-up tasks (after the core implementation)

  # Compare volumes

    Let an analyst select two volumes and compare them side by side. Choose which details are most useful to compare (for example Current Size, Utilization, IOPS, Throughput) and how the comparison should work on a small screen. Preserve each volume's original eligibility, AutoScale status, and details; do not introduce a new score or combine the volumes into a new category.

  # Record a planned action

    After reviewing a volume, let the analyst record what they plan to do: Keep as is, Enable AutoScale, Migrate to gp3, or Delete volume. Choose an appropriate interaction and show clearly when no plan has been recorded. A plan is a note of intent only: it must not mark the volume reviewed, change its eligibility, or imply that anything was changed in AWS. Consider how a destructive choice such as Delete volume should be presented.

  # Track changed utilization

    Show when a volume's utilization has changed since the analyst last reviewed it, for example when the average utilization over the last 24 hours rose from 12% to 70% after the review. Use fixture data that demonstrates this case. Choose how to draw attention to the change and what the analyst should see when opening the volume. Do not imply that changed utilization automatically changes the volume's eligibility.

## Required implementation

- **Frontend:** follow the design's layout and hierarchy. Show Volume (ID and Name tag), Instance ID, Current Size, Utilization, Eligibility, AutoScale status, and Review status in the table. Handle long text and missing values. Support keyboard use and label the note input.
- **Backend:** serve the fixtures and save reviews through an API. Reads, filtering, totals, validation, and writes must run on the server. Fullstack framework route handlers are fine; API style, routes, and error status codes are your choice.
- **Storage:** in-memory storage is enough. Reviews must survive a browser refresh while the backend runs; restarting it may reset the data.

## Required behavior

**Table and filter**

- The "Volume view" dropdown starts on All Volumes; support Supported, Pending Setup, and Unsupported. Filter on the backend and preserve fixture order.
- The stat cards show total volumes and volumes needing review, regardless of filter. The table's result count ("1 - 12 out of 12 volumes") follows the filter.
- Initial counts: 12 volumes, 10 needing review; 4 Supported, 3 Pending Setup, 5 Unsupported.

**Volume details**

- Start with the drawer closed. Open it from a Volume ID.
- Show Volume ID, Instance ID, Region, Volume Type, State, Last attached (UTC), Utilization, Used, Current Size, Original Size, IOPS, Throughput, Cluster, Node Group, Eligibility, AutoScale status, eligibility notes, Volume tags, the Utilization over time charts, review status, and any saved note with who saved it (By) and when (Start Time, UTC). Show missing values as "N/A", except a missing Name tag, which is shown as "No Name tag".
- Closing the drawer or opening another volume discards an unsaved note.

**Utilization over time (fleet)**

- Between the stat cards and the tab strip, show a fleet-wide "Utilization over time" section as Reports does: a time-range dropdown and two side-by-side panels, "Utilization" (average percent across volumes) and "Usage" (total GiB used across volumes). Like the stat cards, it ignores the Volume view filter.
- Compute it on the backend from the volumes' `utilizationHistory`, per timestamp: Utilization is the mean `utilizationPct` and Usage the sum of `usedGiB`, over the volumes that have a sample at that timestamp. Volumes without samples are left out, not counted as 0.
- The range dropdown offers "Last 3 hours" (default) and "Last 24 hours", independent of the drawer's, and is applied on the backend. If no volume has samples, both panels show "No Results". Beside the title, state how many volumes the charts cover (for example "9 of 12 volumes with utilization data").

**Utilization over time (volume)**

- In the drawer, below the details, show two chart panels as Fleet Manager does: "Utilization" (percent) and "Usage" (GiB used). Each volume has `utilizationHistory` samples every 30 minutes for the last 24 hours.
- A time-range dropdown offers "Last 3 hours" (default) and "Last 24 hours". Select the range on the backend (for example a query parameter) and return only the samples in that range.
- A volume with no samples (Utilization "N/A") shows "No Results" in each panel instead of an empty chart. Give the charts text alternatives (an accessible summary of the latest value and range).
- Opening another volume or changing the range must not leave stale data from the previous request on screen.

**Review**

- An unreviewed volume can be reviewed once, with a note. Trim the note and validate **1-500 characters on the backend**. Reject missing, non-string, blank, or overlong notes, unknown volume IDs, and repeat reviews. Show understandable errors.
- Save only `reviewed`, the trimmed `reviewNote`, and the review record: `reviewedBy` and `reviewedAt` (UTC, set by the server, not the client). There is no sign-in; use "Automation", the demo account shown in the top bar, as `reviewedBy`. Preserve eligibility, AutoScale status, and all details. Keep reviewed volumes visible; show their saved note without an edit or second-review action.
- On success, update the table, drawer, and "Needs review" count. Eligibility counts stay unchanged.

**Request states**

- Provide loading, empty, and error states, with retry for a failed load. The fleet charts share the page's states: skeleton while loading, "No Results" when empty, and the same retry on error.
- Prevent duplicate submissions while saving. A failed save must keep the entered note and unreviewed status, and allow retry.

## Verification and demonstration

Include at least one meaningful automated behavior check. Manually verify the main flow and a validation or failure case.

You may simulate empty data, failed requests, and delays using fixture variants, tests, or network tools. Extra product controls and test endpoints are unnecessary.

Be ready to demonstrate a successful review, a rejected invalid request, and your automated check. Explain a coding-agent decision you verified or changed, your tradeoffs, and any unfinished work.

## Scope and evaluation

Charts other than the fleet and drawer panels above, search, pagination, sorting controls, the Filters panel, extra pages, exports, external integrations, authentication, authorization, databases, and deployment are outside scope. We will discuss production security, tenant isolation, scale, and concurrent reviewers.

We evaluate correctness, QA, product understanding, design detail, technical choices, and ownership of agent-generated code.
