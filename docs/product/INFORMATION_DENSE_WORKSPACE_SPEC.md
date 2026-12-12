# CORE — Information-Dense Workspace and Data Views

**Status:** Product direction approved by Founder, 12 December 2026  
**Purpose:** Make large amounts of operational information easy to scan, organise, compare and act on from one coherent workspace.  
**Design references:** Salesforce-style record tables and established CRM/operations products. This is an original CORE interaction model, not a visual copy.

## Product outcome

CORE should support both at-a-glance management and detailed record work. Users should be able to move from a useful summary to a large, searchable, structured dataset without losing context or navigating through many disconnected pages.

The design combines:
- a concise overview of what matters now;
- high-density table/list views for record-heavy work;
- saved and shareable views where permissions allow;
- fast search, filters, sorting and column configuration;
- record details and actions without losing the current list context;
- clear navigation to the canonical source record.

A dashboard is not a wall of charts. Every summary, number and table must help a user understand a state, find an item or take a valid action.

## 1. Two complementary view modes

### Overview mode
Use compact KPI summaries, trends only where meaningful, priority queues and a few useful visualisations. Keep metrics traceable to the underlying records and show the period, currency, definition and data freshness where relevant.

### Data mode
Use spreadsheet-style tables for datasets such as leads, clients, projects, tasks, proposals, payments, expenses and orders. Tables are first-class work surfaces, not merely report exports.

Users should be able to switch between overview and data views when both are useful. Do not force every module into a table if a board, calendar, timeline or detail view better represents the work.

## 2. Standard table structure

Each record-heavy workspace should use a consistent pattern:

1. **Page header:** clear title, short purpose, record count and one primary action.
2. **View switcher:** available views such as All, My items, Recently updated, Needs attention, plus saved views.
3. **Search and filter bar:** global-in-section search, quick filters and an advanced filter builder.
4. **Table toolbar:** column visibility/order, density, sort, grouping, export and permitted bulk actions.
5. **Data grid:** readable headers, stable row height, status labels, key identity fields and predictable row actions.
6. **Record detail:** open a side panel or detail page while preserving list position, active filters and scroll context.
7. **Pagination or virtualised loading:** predictable navigation and clear total/loaded counts.

Use sticky table headers where helpful. Keep primary identity fields visible when horizontal table scrolling is necessary. Avoid page-wide horizontal scrolling; contain it within the table surface and provide a useful mobile alternative.

## 3. Column controls

Where appropriate, users can:
- show or hide optional columns;
- reorder columns;
- resize columns within sensible limits;
- pin key identity columns;
- sort one or more supported fields;
- choose compact, comfortable or expanded row density;
- restore the default column layout.

Persist personal preferences per user and workspace. Shared views must be explicitly saved and permission-controlled; a personal layout must not unexpectedly change for colleagues.

Do not expose sensitive fields merely because a column selector exists. Field visibility and data access remain server-authorised.

## 4. Filters and saved views

Support:
- quick filters for common tasks;
- advanced filters with clear AND/OR grouping;
- date ranges and status filters;
- owner/assignee filters where relevant;
- active-filter chips with one-click removal;
- clear empty-result and reset states;
- saved personal views;
- shared team views only when the user has permission.

A saved view stores its filter, sort, grouping and display preferences, not a duplicate set of records. Record changes should appear according to the saved criteria.

## 5. Spreadsheet-style interaction, with guardrails

Use spreadsheet familiarity for speed, not uncontrolled editing.

Potential interactions, enabled only where the underlying workflow supports them:
- select rows and perform authorised bulk actions;
- copy cell text and copy/export selected rows;
- edit simple, low-risk fields inline;
- use keyboard navigation and accessible focus;
- show clear save feedback and validation errors.

Higher-impact changes such as payment confirmation, proposal acceptance, deletion, permissions, external messages, financial values or irreversible workflow transitions must use explicit confirmation and the established approval path. Inline editing must never bypass server validation, tenant isolation, audit history or business rules.

Do not implement formula execution or arbitrary spreadsheet scripting in CORE tables.

## 6. Record detail without losing context

Selecting a row should open a contextual detail panel where it improves speed. The panel should show:
- key record identity and status;
- the most relevant fields;
- linked records and recent activity;
- valid next actions for the current user's role;
- a clear route to the full canonical record.

Closing the panel returns the user to the same view, filter, sort and scroll position. On narrow screens, use a dedicated detail screen with a clear back path rather than squeezing a desktop grid onto a phone.

## 7. Information hierarchy

Use progressive disclosure:
- show the fields needed to scan and distinguish records;
- keep secondary metadata available on demand;
- put detailed history and less-used fields in the record panel;
- put cross-record trends and summaries in overview/reporting views.

Avoid excessive KPI cards, duplicated metrics, tiny unreadable text, decorative charts, and displaying every possible field at once.

## 8. Data integrity, security and performance

- All rows and fields are scoped to the active workspace and authorised role on the server.
- Filters, sorting, pagination and exports must use validated allowlisted fields and safe query construction.
- Bulk actions must re-check permissions and record state at execution time.
- Inline edits must validate on the server and report conflicts rather than silently overwriting newer changes.
- Audit meaningful changes with actor, time and before/after values where appropriate.
- Use pagination or virtualisation for large datasets; do not load unbounded records into the browser.
- Keep table interactions responsive and preserve existing client performance budgets.
- Exports must follow the existing CSV formula-injection protections and data-access rules.
- Provide accessible table semantics, keyboard operation, screen-reader labels, visible focus and non-colour-only status cues.

## 9. Mobile behaviour

Desktop may use a full data grid. Mobile should prioritise:
- search and the most useful filters;
- compact record cards or a carefully selected column subset;
- clear status, owner and next action;
- fast access to record details;
- safe touch targets.

Do not make the entire page horizontally scroll. Do not simply shrink desktop columns until the data is unreadable.

## 10. Recommended rollout

1. Audit existing record-heavy pages and identify shared table primitives already in CORE.
2. Define one reusable, accessible data-view foundation and its server query contract.
3. Pilot on the highest-value record list (choose based on current usage and user evidence, not assumption).
4. Add saved views, column preferences and contextual detail.
5. Extend to other modules only after usability, accessibility, data isolation and performance checks.
6. Add bulk actions and inline editing selectively, each with explicit permission and audit tests.

## Acceptance criteria

- A user can scan, search, filter, sort and open records without losing list context.
- Column and density preferences persist per user/workspace and do not change shared layouts accidentally.
- Saved views persist criteria and never duplicate records.
- Sensitive fields and actions remain permission-protected on the server.
- Bulk and inline changes validate current record state and are audited as appropriate.
- Large datasets use bounded pagination or virtualisation and meet existing performance budgets.
- Mobile has a purpose-designed alternative to the desktop grid.
- Keyboard and screen-reader interaction is tested.
- Empty, loading, error, no-results and permission-denied states are designed.
- CI, typecheck, domain tests, production build and accessibility checks pass before release.
- No feature is called complete until production and human acceptance evidence are recorded separately.
