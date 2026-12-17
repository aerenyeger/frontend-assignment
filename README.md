# All work — Studio Workspace

A priority-first redesign of the original production studio work tracker. Built with React, Vite, Lucide icons and CSS, using the two unchanged source JSON files.

## Design note — What do I do first?

| 10 AM question | Answer in the interface |
| --- | --- |
| **What needs my immediate attention?** | The overdue and blocked cards show distinct signals; the first work group combines these into one deduplicated queue. |
| **What must be finished today?** | The due-today card shows all unfinished jobs due on the snapshot date, including blocked jobs. Clicking it isolates those jobs. |
| **Which clients are at risk?** | The client overview ranks clients by the number of distinct overdue or blocked jobs, shows their share of each client's workload, and filters the queue when clicked. On phones, a compact summary surfaces the most affected client near the top. |

### What changed and why

- **Removed:** Repetitive column headers, disconnected placeholder navigation and nonessential metadata from the scan view. The details drawer retains ID, work type, brand, owner names/roles, status, priority and exact deadline. No source fields were discarded.
- **Grouped:** Work into attention, today, upcoming and completed. An item belongs to just one group, with completed work collapsed by default. Within each group, blocked jobs come first, then earliest deadlines, then priority. This prevents late and blocked jobs getting lost in a 50-row list.
- **Moved:** Counts and urgency signals to the top; risky clients beside the queue on laptops and into a visible summary on phones. Filters are near the work list, with progressive disclosure (show more) to keep large datasets manageable.
- **Visual hierarchy:** Text labels, colored edges, icons and deadline age identify urgency without relying on color alone. The summary is global; the queue count reflects the currently combined filters. Metric cards reset other filters to isolate that answer. Client selection combines with the current filters.

The target is understanding these answers in five seconds, not a measured claim; no timed user research was conducted.

### Data decisions

The supplied `today` value (2026-11-20) is the sole clock. Completed jobs never count as late or due today. Overdue means unfinished and due before that date. Blocked means the explicit source status. At risk = overdue **or** blocked. In normal mode there are 50 jobs, 10 overdue, 4 blocked, 5 due today, 13 distinct at-risk jobs and 9 completed. Categories overlap, so don't add their counts. The empty mode contains zero jobs; overloaded mode creates five copies of each source job, with unique derived IDs, unchanged business fields and dates. No blocked reasons are invented.

### AI usage

ChatGPT inspected the starter repository, proposed the three questions and hierarchy, implemented the React/CSS redesign, wrote the data logic and tests, and assisted with debugging and documentation. The implementation and Git commits were generated with AI assistance. The original sample data was retained. A human reviewer should review the design and code before submission.

## Run locally

Requires Node.js 20+ (22 recommended) and npm.

```bash
npm ci
npm run dev
```

Open the address shown in your terminal (usually http://localhost:5173).

```bash
npm test           # unit tests against actual JSON data
npm run build      # production assets in dist/
npm run preview    # preview the production build
```

The original static-server flow is replaced by Vite because the project now uses React JSX. The source data and original screenshot remain under `data/` and `docs/`.

## Test the interface

- Use the dataset selector at the bottom of the sidebar (open the menu on phones) to switch between 50, 0 and 250 jobs.
- Click the overdue, blocked and due-today cards. Select a client, status, priority or owner; combine with search; clear filters.
- Open a job using its title or arrow and close via the close button or Escape.
- Expand/collapse groups (including completed) and use Show more for long lists.
- Switch light/dark theme; the choice is remembered on refresh.
- Try a search with no matches; clear it to recover.
- Resize to a phone-sized viewport and verify the navigation drawer and the client-risk shortcut.

## Deployment — Vercel

Use your own GitHub repository (not the original template). Import it into Vercel. Vite is configured via `vercel.json`: install `npm ci`, build `npm run build`, output `dist`. No environment variables, backend, API keys or database are required.

Alternative: Netlify with build command `npm run build` and publish directory `dist`.

Submit your own GitHub repository URL and public deployment URL after deployment.
