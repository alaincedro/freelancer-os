# Core — Internal Agent Work Queue

**Named continuation agent:** BIG C. Its operating profile is `docs/agents/PROJECT_CONTINUATION_AGENT.md`; its cross-chat state protocol is `docs/agents/BIG_C_SESSION_HANDOFF.md`. The scheduled GitHub Actions runner in `docs/agents/BIG_C_AUTONOMOUS_RUNNER.md` is intended to execute eligible repository-only tasks independently of ChatGPT conversations. A new ChatGPT chat is optional for routine execution; if used, it must resume the handoff checkpoint. Human-led and approval-gated tasks remain explicitly blocked until the authorized person completes them.

**Purpose:** Single operational queue for the 14-position AI-assisted leadership model. These are delegated role responsibilities, not claims of separate human employees.

## Automatic continuation agent

The mandatory task-boundary operating profile is `docs/agents/PROJECT_CONTINUATION_AGENT.md`. After every completed work item, the coordinating assistant must verify completion, reassess the roadmap and open risks, select the highest-value next task, define acceptance criteria, and begin the next safe action without waiting for another "keep going" instruction. This is an assistant-invoked workflow unless a separately configured and tested runtime event trigger exists; do not claim background automation otherwise.


## One-task-per-chat recovery

- Every active task has a stable ID, acceptance criteria and one of four statuses: `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `DONE`.
- A new conversation resumes the exact active task if it is not `DONE`; conversation boundaries never imply task completion.
- A task is `DONE` only after its acceptance evidence is verified. Opening a PR or starting CI is not completion.
- Keep branch, PR, commit, test/CI run, deployment state, blockers and next action in `docs/agents/BIG_C_SESSION_HANDOFF.md`.
- The Founder manually starts the next ChatGPT conversation and pastes the resume instruction. Do not claim automatic inactivity detection, chat creation or cross-chat transfer.

## Operating rule

The COO coordinates this queue, roadmap, deadlines and dependencies. Specialist leads own their deliverables and professional judgment. The Founder does not receive routine priority reports. Escalate only reserved decisions, material risk, legal/financial approval, identity verification, external credentials or actions that an authorized human must complete. Never bypass provider checks or invent approvals.

## Completed and verified

| Workstream | Accountable role | Result | Evidence / release state |
|---|---|---|---|
| Niche strategy and pivot authority | Product Strategy | Initial creative/digital freelancer segment is a hypothesis and may be changed on evidence | Product team charter; no customer validation yet |
| Market and competitor desk research | Market Research | Category saturation, competitor set and product priorities assessed | 10 Dec 2026 desk research; not primary customer research |
| Profit-first pricing | Product Management + Engineering | Loaded hourly cost, contingency and target margin calculations | 23 core regression tests passed in prior release |
| Time tracking and project economics | Engineering + Finance | Persistent sessions, historical rate snapshots, direct costs and estimated contribution | Production browser acceptance passed in prior release |
| Scope control | Product + Customer Discovery | Change requests, approval evidence references, fees and added time feed project value and budget | Production browser acceptance passed in prior release |
| Data integrity and recovery | CTO + QA/Security | Shared validator for local import and cloud writes; malformed local data is not silently overwritten | Regression suite and restore/export acceptance passed in prior release |
| International currency display | Finance + Engineering | 34 supported display currencies; one currency per workspace; no unsupported FX aggregation | Runtime currency test passed in prior release |
| Subscription checkout foundation | CTO + Engineering + QA/Security | Paddle transaction endpoint, `/pay`, token/environment checks, redirect allowlist, bounded HMAC webhook, queued event processing and portal/status routes | Build/signature/redirect tests passed; no provider checkout tested; billing disabled |
| Legal publication preparation | COO coordination + authorized owner | Privacy, terms and refund-policy drafting pack with data-flow map and owner placeholders | Draft only; not approved or published |
| Management dashboard | Product + Engineering | Organization overview with sales pipeline, delivery health, team workload and recorded financial snapshot | PR #19 merged; production CI and deployment succeeded |
| In-app notification centre | Product + Engineering | Actionable notifications, unread state, category preferences and record navigation | PR #20 merged; production CI and deployment succeeded |
| Client proposal workflow | Product + Engineering | Secure expiring/revocable links, client responses, project conversion and optional email delivery | PR #21 merged; production CI and deployment succeeded |
| Customer profiles | Product + Engineering | Client contact details, notes, related records, activity history and safe duplicate merge | PR #22 merged; production CI and deployment succeeded |
| Project delivery controls | Product + Engineering | Milestones, priorities, task dependencies, recurring tasks, progress and project templates | PR #23 merged; CI and production deployment succeeded |
| Global workspace search | Product + Engineering | Search across clients, leads, projects, tasks, proposals and financial records | PR #25 merged; CI and production deployment succeeded |
| CSV report exports | Product + Engineering | Export leads, clients, projects, tasks, proposals, payments and expenses with formula-injection protection | PR #26 merged; CI and production deployment succeeded |
| Account registration policy | CTO + QA/Security | Enforce D-010: public signup closed server-side; account UI and status endpoint agree | PR #30 merged; CI and production deployment #48788996230 succeeded; PR #31 adds and passes an explicit production status assertion |
| Leadership integration | COO | 14-position role charter, decision rights, hand-offs and operating cadence | `PRODUCT_TEAM_AND_MARKET_RESEARCH.md` v2.0 and `MASTER_EXECUTION_ROADMAP.md` |
| Black/customer session isolation | CTO + QA/Security | Dedicated `core_black_session` and `fos_session` cookies, separate magic-link/verification/logout endpoints, and Black APIs requiring the dedicated owner session | PR #74 merged; production deployment #48962695843 succeeded; browser-level two-account acceptance remains open |
| Black entry-page identity minimization | Security + Product | Removed hard-coded owner email from the public Black entry page; owner identity remains enforced by server-side configuration | PR #75 merged; production deployment #48962941804 succeeded; URL perimeter restriction remains a separate open control |

## Design review findings

**Immediate correction completed:** all low-opacity white text and placeholder classes below 50% opacity in app routes/components were raised to 50%. On the original workspace base (#0b0e10), this yields approximately 5.31:1 contrast. This is an interim improvement, not a substitute for the complete semantic token system and per-surface accessibility audit.


The 10 December audit found that feature completeness was prioritized over coherent product experience. The council charter, audit and working experience blueprint are saved in `DESIGN_COUNCIL_CHARTER.md`, `DESIGN_FAILURE_AUDIT.md` and `EXPERIENCE_BLUEPRINT.md`. The workspace has nine equal navigation destinations, an un-guided zero-state, generic positioning, 17 unique hard-coded color literals in the main workspace route and a 2,213-line route component combining application logic and presentation. White/30, white/35 and white/40 text opacity classes calculate to 2.63:1, 3.16:1 and 3.79:1 against the main workspace background, below the 4.5:1 small-text target. The strongest project-scope/time/cost/profit workflow is not the primary product story. Full details and evidence are in `DESIGN_FAILURE_AUDIT.md`.

## Active queue

| Priority | Accountable role | Next action | Acceptance evidence | Status |
| P1 | Product + Design + Engineering | Apply the cross-category benchmark in `docs/product/COMPETITIVE_PRODUCT_BENCHMARK.md` to the CORE experience roadmap | Curated workflow starters; role-relevant views; stronger first-value journey; safe automation foundations; retain canonical records, permissions and trust boundaries; validate with users before expansion | Open — benchmark documented; implementation sequenced after Guided Setup foundations |
| P1 | Product Design + Frontend + Backend + QA | Build reusable information-dense workspace views (`docs/product/INFORMATION_DENSE_WORKSPACE_SPEC.md`) | Overview + data modes; searchable/filterable/sortable tables; personal/shared saved views; column and density preferences; contextual record panel; server-enforced access; bounded large-data loading; accessible mobile alternative; audited guarded bulk/inline actions | Open — Founder-approved direction; design and architecture documented; implementation not started |
| P0 | Product + Engineering | Build Guided Setup for Platform Setup and Personal Onboarding (`docs/product/GUIDED_SETUP_SPEC.md`) | Adaptive role-aware questions; assess existing configuration; explain recommendations and impacts; require explicit approval; enforce essential steps; save progress; isolate personal onboarding per user/organisation; record decisions; show application and human-action status; respect permissions | Open — Founder-approved specification; implementation not started |
|---|---|---|---|---|
| P0 | Platform Engineering + COO | Complete BIG C's scheduled autonomous task runner and operate the remaining repository-only backlog in parallel | Free-tier model inference; max two parallel task workers; strict file allowlist; isolated validation; separate PR publisher; CI evidence; no model write token; human gates | Phases 1–3 complete — PRs #102, #103 and #104 merged; scheduled parallel executor is active; live AI execution blocked until dedicated Workers AI secrets are configured |
| P0 | COO | Maintain one roadmap, dependencies, task owners and decision register | Every major task has one owner, due date/timebox, dependency, acceptance test and status | Active — initial integration complete |
| P0 | Design Director + Product Strategy | Run product-direction challenge; compare current product with at least four alternatives, including a new category | Evidence-graded decision memo; current idea can be rejected | Open — new mandate |
| P0 | Design Director + Product Design Council | Prototype two materially different experiences for the strongest customer job | Responsive prototypes, design critique record and five-user task test | Open — depends on segment/problem evidence |
| P1 | Google-inspired Design Systems Agent + Design Director | Define semantic design tokens, type, color, spacing, iconography and component rules | Reusable system; measured contrast; no arbitrary one-off styles in new work | Paused — PR #101 remains open; resume after BIGC-RUNNER-001 |
| P1 | Apple-inspired Craft Agent + Linear-inspired Workflow Agent | Redesign the first-use journey and workspace information architecture | User can reach the first valuable outcome without coaching; navigation validated | Open |
| P1 | Meta-inspired Growth Agent | Define activation and repeat-value hypotheses, plus ethical distribution experiments | Measurable activation/retention events; no dark patterns or vanity-only metrics | Open |
| P1 | Stripe-inspired Trust Agent | Audit pricing, invoice, payment, refund and financial-status language | Every money state is unambiguous and consistent with actual capability | Open |
| P1 | NN/g-inspired Usability Auditor + QA/Security | Run task-based usability, accessibility and responsive review | No critical task blockers; WCAG AA contrast and keyboard coverage documented | Open |
| P0 | Product Strategy | Use `MARKET_SEGMENT_SCORECARD.md` to compare current creative/digital segment with at least two alternatives; recommend continue/narrow/pivot/stop | Same scoring criteria; evidence grades; no invented market size | Ready for discovery |
| P0 | Customer Discovery | Use `CUSTOMER_DISCOVERY_KIT.md` to run 15–20 consent-based interviews and 5 observed workflows | Behaviour, current workaround, existing spend, urgency and neutral notes | Ready for human-led outreach |
| P0 | Finance, Commercial Strategy & BI | Extend `REVENUE_SCENARIOS.md` into base/upside/downside cases after customer evidence | Customer count, price, conversion, acquisition, collection timing, fees, refunds, margins and cash needs | Arithmetic stress test complete; evidence model open |
| P0 | Product Management | Define a minimal paid pilot offer after segment evidence | One job, one target buyer, transparent price/terms, success metric and kill criteria | Open — depends on validation and legal/payment gates |
| P0 | CTO + QA/Security | Select and test account creation/recovery that respects closed email signup | Threat model, safe recovery, no silent account creation, tested flows | Open |
| P1 | CBO | Audit current name/positioning and create original identity from scratch | Strategy, logo variations, symbol, favicon, palette, type, voice and guidelines applied consistently | Open |
| P1 | CMO + Sales | Build a low-cost organic acquisition experiment for the selected segment | Qualified leads, conversion, activation and source tracking | Open — depends on segment decision |
| P0 | Finance + authorized adult business owner | Confirm Paddle seller eligibility and actual payout route | Provider decision, legal entity acceptance and receiving-bank feasibility | Owner action required |
| P0 | Authorized adult business owner + legal reviewer | Complete operator details and approve policies | Final accurate policies and support contact; no placeholders | Owner/legal action required |
| P0 after owner approval | CTO + Engineering + QA/Security | Configure sandbox and test payment lifecycle, then controlled live payment | Checkout, signed webhook, entitlement, cancellation, refund and payout reconciliation | Blocked by merchant approval and credentials |

## Human escalation boundary

The AI-assisted team cannot complete a merchant identity check, submit personal identity documents, provide tax or payout information, accept legal/provider terms, or make financial commitments on behalf of the business owner. An authorized adult business owner must handle those actions using accurate legal and business information. Do not ask for passwords, identity documents, bank details or secret keys in chat.

## Session-isolation release note — 12 December 2026

PR #74 separated Black and customer session cookies and authentication endpoints. PR #75 removed the configured owner email from the public Black entry page. Both changes are merged and their production deployment workflows succeeded. The Founder confirmed the two-tab production sign-in/session behaviour works on 12 December 2026. Server/API negative tests remain in the security hardening queue. `/black` is still reachable by URL; a Cloudflare Access perimeter is not configured and must not be described as complete.

## Black security verification update — 12 December 2026

- PR #99 merged the owner-scoped Black verification-token consumption fix. The Black verification endpoint now only consumes tokens belonging to the configured, non-demo Black owner.
- PR #100 merged the refreshed BIG C handoff and release evidence.
- Production deployment #118 completed successfully for main SHA `71de2fa97d8e166577a4db2ef6145b6c01809dbf`; its workflow run is https://github.com/alaincedro/core/actions/runs/48984391146.
- Main CI run #327 passed for merge commit `c0d2a0e5f31ce89f7ee5991d597aa446119f4cf9`: https://github.com/alaincedro/core/actions/runs/48986932372.
- The next security acceptance remains human-controlled: verify valid customer-only, Black-owner-only and combined sessions, including independent logout, using `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md`. Do not claim complete isolation until this passes.
- The latest handoff refresh is being checked by main CI run #328: https://github.com/alaincedro/core/actions/runs/48987187144.

## Queue hygiene

- Mark a task complete only when the stated evidence exists.
- Record blockers as blockers, not as completed work.
- Keep a single accountable owner; list contributors separately.
- Do not add features without a customer outcome and a reason to build now.
- If evidence invalidates the current niche or product, Product Strategy records the pivot decision and COO re-sequences the roadmap.

## Product-direction research update — 10 December 2026

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Product Strategy + Market Research | Expand the comparison to include a concrete unrelated category; preserve common scoring weights and evidence grades | `MARKET_SEGMENT_SCORECARD.md` and `PRODUCT_DIRECTION_CHALLENGE.md` include five comparable directions and explicit limitations | Complete — desk research only |
| P0 | Customer Discovery + Sales | Recruit and interview recent users of fixed-fee creative projects, niche quote-to-cash and rental-property inspections; include current segment as a control | 15–20 interviews total, five observed workflows, evidence grades A–D, actual workarounds/spend and consent records | Human-led action required — not started |
| P0 | Product Strategy | Make continue/narrow/pivot/stop decision only after discovery threshold | Decision memo cites observed behaviour, buyer access, existing spend, pilot intent and kill criteria | Blocked on human discovery |
| P1 | Design Director + Product Design Council | Prototype two distinct solutions only after a repeated urgent job is evidenced | Five target users complete the key task without coaching; accessibility and usability review passed | On hold — do not prototype prematurely |

## Customer experience and sustainable growth standard — 10 December 2026

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Design Director + Product Strategy | Apply `CUSTOMER_EXPERIENCE_AND_GROWTH_STANDARD.md` to product direction and all future experience decisions | Standard adopted; product promise, core task, trust boundaries and release gates documented | Complete — policy established |
| P0 | Google-inspired Design Systems + NN/g Usability Auditor | Turn accessibility and responsive rules into a measurable audit checklist for the selected product | Contrast, keyboard, screen-reader, zoom/reflow, touch targets, responsive and plain-language checks | Required before prototype approval |
| P0 | Apple-inspired Craft + Linear-inspired Workflow | Define and test the shortest safe path to the first meaningful customer outcome after discovery | Five representative target users complete the task without coaching; friction and errors recorded | Blocked on validated customer job |
| P0 | Meta-inspired Growth + CMO + Sales/Customer Success | Define acquisition-to-retention funnel, activation event, cohorts, growth loop and experiment protocol | Event dictionary, baseline, primary/guardrail metrics, channel attribution and decision rules | Blocked on selected product direction |
| P0 | CTO + QA/Security | Define critical-flow reliability indicators, performance budgets, monitoring and rollback | SLI/SLO proposal, error monitoring and tested rollback plan | Required before broad launch |
| P0 | Finance + Growth + Sales | Establish CAC, conversion, retention, refund and gross-margin reporting definitions | Metrics use actual attributed costs and collected cash; no unvalidated LTV or scale claims | Definitions ready; baseline unavailable |
| P0 | Product Strategy + Customer Discovery | Complete the human-led customer validation before major redesign or acquisition scaling | 15–20 interviews, five observed workflows, pilot intent and evidence-graded decision memo | Human action required — not started |


## Strategic direction and first implementation — 10 December 2026

The active direction is now documented in `PRODUCT_STRATEGY_CLIENT_REVENUE_DELIVERY_OS.md`: Core is being developed as a Client Revenue & Delivery OS for independent creative service professionals. My Day is the daily command center. The brand remains locked. This is a product hypothesis; primary customer discovery and willingness-to-pay validation remain open.

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Product + Engineering | Build the My Day queue from existing workspace records | Due/overdue tasks, proposed scope changes, approaching project deadlines and unpaid balances appear with clear reasons and links; no fabricated data | Implemented, regression-tested, CI and production deployment passed; five-user workflow validation remains open |
| P0 | QA/Security | Verify date boundaries, task completion persistence, empty states, data validation and responsive/keyboard access | Regression tests plus browser checks; no destructive data migration | Pending validation |
| P0 | Customer Discovery | Test My Day with at least five target users and observe real weekly workflows | Unassisted task completion, repeat-use intent, actual workaround and pilot evidence | Human-led action required |
| P1 | Product Management + Engineering | Design prospect and follow-up records that connect to client/proposal/project records | Schema and migration plan; duplicate prevention; export/restore compatibility | Not started; gated by discovery |
| P1 | Product Design | Improve the rest of the client-to-collection journey within the locked brand | Task-based usability, accessibility and responsive checks | Iterative; do not redesign brand |


## Competitive learning and usability/accessibility gate — 10 December 2026

| Priority | Owner | Work | Acceptance | Status |
| --- | --- | --- | --- | --- |
| P0 | Product Strategy + Market Research | Benchmark HoneyBook, Dubsado, Bonsai, Moxie and Plutio around the full lead-to-payment journey | Public-source matrix plus hands-on task comparison; distinguish verified capability from marketing claims | Public-source pass documented; hands-on comparison open |
| P0 | Design Director + Google-inspired Design Systems | Apply semantic typography and shared form/interaction rules | Consistent type roles, persistent labels, readable metadata and shared component states | Initial scale and targeted form fixes implemented |
| P0 | NN/g-inspired Usability Auditor + QA/Security | Complete workflow-level usability and WCAG 2.2 AA review | Playwright + axe-core + Lighthouse + keyboard/screen-reader/zoom tests; no critical blockers | Source-level audit documented; rendered and human testing open |
| P1 | Engineering + Product Analytics | Add privacy-safe product analytics and session replay after consent/data minimization review | Funnels for activation and core workflows; sensitive fields masked; spend/usage limits set | Recommended; not yet integrated |
| P1 | Engineering | Keep platform architecture lean and extend existing Cloudflare services | D1/Workers remain primary; Resend email configured; R2/Queues added only when validated | Stack plan documented |

| P0 | CTO + QA/Security | Enforce Decision D-022 across every customer session lookup | Public signup remains open; registration creates an unverified account pending email link; password and magic-link sign-in require verification; existing customer sessions are rejected if verification is absent; status and UI explain the same policy | In implementation — session lookup now requires `email_verified=1`; CI and production verification pending |
| P1 | Engineering + Cloudflare owner | Provision and bind R2 before implementing durable file attachments | Bucket exists, least-privilege token access, production binding, upload/download authorization and retention tests | Blocked — R2 is disabled and not provisioned |
| P0 | CTO + QA/Security | Complete Black/customer session isolation acceptance in two browser profiles and a combined profile | Customer and Black sessions survive refresh independently; each session rejects the other's API; signing out one leaves the other active | Partial — Founder confirmed browser independence; PR #94 and PR #96 merged; deployment #117 passed anonymous and invalid-customer-cookie Black API checks (overview/audit/releases = 404) plus cross-origin mutation checks (403). Valid-session two-profile/combined-profile acceptance remains human-required. See `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md` |
| P0 | Security + Cloudflare owner | Decide and, if approved, configure a company-only perimeter for `/black` and required Black APIs | Access policy and identity provider configured, owner can sign in, customer routes unaffected, and direct API requests remain protected | Open — requires Cloudflare Zero Trust configuration and authorized owner setup |
| P0 | QA/Security | Complete real two-account organization acceptance | Invitation, role enforcement, workspace isolation, concurrent edits, member removal and recovery verified in browser | Open — not yet performed |
| P1 | QA/Security + Product Design | Complete rendered accessibility and responsive testing | Keyboard, focus, screen reader, zoom, mobile layouts and WCAG 2.2 AA checks documented | Open — source/CI checks are not rendered acceptance |
| P1 | Product + Engineering | Add durable scheduled reminders only after delivery architecture is approved | Idempotent scheduling, timezone handling, consent/preferences, retries and email delivery evidence | Open — current notifications are in-app and evaluated while workspace is open |
| P0 | Authorized adult business owner + Finance | Complete merchant and legal readiness for paid subscriptions | Provider approval, accurate legal policies, payout verification, live credentials and controlled transaction/refund test | Blocked — external approval and owner actions required |
