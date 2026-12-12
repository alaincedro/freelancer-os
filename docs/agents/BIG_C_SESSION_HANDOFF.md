# BIG C — Live Project Handoff

**Purpose:** Make Core work resumable across ChatGPT conversations, context limits and assistant/session changes. This file is a working-state snapshot, not a substitute for checking live systems.

## Current state
- **Project:** Core, general B2B SaaS platform.
- **Repository:** https://github.com/alaincedro/core
- **Production:** https://core.crt.rw
- **Default branch:** `main`
- **Continuation agent:** `docs/agents/PROJECT_CONTINUATION_AGENT.md`
- **Operating queue:** `docs/AGENT_WORK_QUEUE.md`
- **Last verified snapshot:** 12 December 2026, 13:58 UTC. Revalidate checks and production before relying on this snapshot.

## Resume protocol
1. Read this file and `docs/agents/PROJECT_CONTINUATION_AGENT.md`.
2. Fetch the current `main` SHA, open PRs, recent commits, CI runs and active deployment state. Verify every branch, commit, check and deployment recorded below.
3. Inspect the active PR and its latest workflow run; do not assume a previous check result still applies to the latest head SHA.
4. Read the roadmap and work queue, then continue the single highest-priority incomplete action. Do not restart completed work.
5. At each task boundary, update this handoff with exact evidence and the next action.
6. If the current conversation is near its context limit, update this file before doing anything else and give the next conversation the resume instruction below.

## Active engineering work at snapshot time

### PR #94 — Black session isolation hardening
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/94
- **Merge commit:** `abe6cc8f17ca82c4b7dc84bccaa1ffb4cdc5232e`.
- **Head commit:** `3b9f8baf9ae5f5e386e82a7d7f218639278d802b`.
- **CI:** run `48982308869` completed successfully; typecheck, Core tests, workspace package tests, production build and performance-budget enforcement all passed.
- **Fix made during continuation:** corrected an over-escaped regex in `app/tests/workspace-session-query.test.ts`; no application authentication logic changed in the fix.
- **Acceptance still open:** live negative API checks with separate customer and Black sessions; two-tab browser confirmation is recorded separately and does not replace the API tests.

### Main-branch release after PR #94
- **Main SHA:** `abe6cc8f17ca82c4b7dc84bccaa1ffb4cdc5232e`.
- **Core CI:** run `48982434209` completed successfully.
- **Cloudflare deploy:** run `48982434181` (run #115) deployed the Worker and passed the production-endpoint verification step. Its production Lighthouse measurement and final release-recording steps were still running at the last check; re-fetch the run before claiming the release workflow is complete.
- A direct HTTP/DNS probe from the execution environment could not resolve `core.crt.rw`; this is an environment limitation, not proof of an outage. Prefer the deployment workflow's endpoint verification and fresh production browser evidence.

### PR #95 — BIG C continuity
- **Status:** open; do not merge until its latest CI is green.
- **PR:** https://github.com/alaincedro/core/pull/95
- **Branch:** `docs/big-c-cross-session-continuity`.
- **Latest head at snapshot:** `a0fdd3d2879a8364f948a677f283c5115d1e3e98`.
- **CI:** run `48982556898` (run #316) completed successfully: typecheck, Core tests, workspace package tests, production build and performance-budget enforcement all passed.
- **Scope:** BIG C profile, cross-chat handoff, queue integration and `app/tests/continuation-agent-docs.test.ts` to guard the documented continuation rules.
- **Next action:** refresh this handoff after checking deployment #115, then re-check PR #95's head/checks and merge only if the current head still has green CI. After merge, verify the new main CI/deploy.

## Current known production/security boundaries
- Black and customer sessions use separate cookies: `core_black_session` and `fos_session`.
- Black is passwordless magic-link only; do not add password login.
- Black owner allowlist is configured in deployment settings; do not expose owner identity in public UI.
- Cloudflare Access perimeter for `/black` has not been configured as of the last recorded queue state.
- Black must never expose customer workspace records or files.
- Two-tab session independence was confirmed by the Founder on 12 December 2026; server/API negative tests remain open.
- Real two-account organization acceptance and rendered accessibility testing remain open.
- R2 durable storage is not provisioned; do not claim durable file attachments.
- Billing remains disabled pending merchant/legal readiness and authorized owner actions.
- Notifications are currently in-app; do not claim background delivery.

## Release and project guardrails
- Do not merge with failing or pending required checks.
- Do not claim deployment or production verification without checking the actual workflow and production behavior.
- Preserve organization/personal workspace isolation and server-side authorization.
- Do not ask for or store passwords, tokens, magic links, identity documents, bank details or secret values in this file.
- Human approval remains required for spending, legal/financial commitments, security weakening, destructive production changes and reserved strategic/ownership decisions.
- Use the locked approved brand identity.
- Customer-discovery evidence is still required before major product-direction, redesign or acquisition decisions.

## Authoritative project documents
- `docs/MASTER_EXECUTION_ROADMAP.md`
- `docs/AGENT_WORK_QUEUE.md`
- `docs/PRODUCT_DECISION_LOG.md`
- `docs/CORE_PLATFORM_GUIDE.md`
- `docs/agents/PROJECT_CONTINUATION_AGENT.md`

## New-session resume instruction
“Resume Core with BIG C. Read `docs/agents/BIG_C_SESSION_HANDOFF.md` and `docs/agents/PROJECT_CONTINUATION_AGENT.md` first. Verify all recorded GitHub and production state live, then continue the first incomplete next action. Do not restart completed work or ask me to repeat repository context. At each completed task boundary, reassess and execute the next safe, highest-value task.”
