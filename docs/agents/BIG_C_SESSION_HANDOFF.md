# BIG C — Live Project Handoff

**Purpose:** Make Core work resumable across ChatGPT conversations, context limits and assistant/session changes. This file is a working-state snapshot, not a substitute for checking live systems.

## Current state
- **Project:** Core, general B2B SaaS platform.
- **Repository:** https://github.com/alaincedro/core
- **Production:** https://core.crt.rw
- **Default branch:** `main`
- **Continuation agent:** `docs/agents/PROJECT_CONTINUATION_AGENT.md`
- **Operating queue:** `docs/AGENT_WORK_QUEUE.md`
- **Last verified snapshot:** 12 December 2026, 13:54 UTC. Revalidate checks and production before relying on this snapshot.

## Resume protocol
1. Read this file and `docs/agents/PROJECT_CONTINUATION_AGENT.md`.
2. Fetch the current `main` SHA, open PRs, recent commits, CI runs and active deployment state. Verify every branch, commit, check and deployment recorded below.
3. Inspect the active PR and its latest workflow run; do not assume a previous check result still applies to the latest head SHA.
4. Read the roadmap and work queue, then continue the single highest-priority incomplete action. Do not restart completed work.
5. At each task boundary, update this handoff with exact evidence and the next action.
6. If the current conversation is near its context limit, update this file before doing anything else and give the next conversation the resume instruction below.

## Active engineering work at snapshot time
- **PR #94:** Black session isolation regression hardening.
- **PR:** https://github.com/alaincedro/core/pull/94
- **Branch:** `security/black-session-isolation-tests`
- **Verified branch head after test correction:** `3b9f8baf9ae5f5e386e82a7d7f218639278d802b` (`test: fix session cookie parser assertion`).
- **Previous workflow run:** `48979504519` failed on the prior head because `app/tests/workspace-session-query.test.ts` over-escaped the parentheses in its regex. Corrected in commit `3b9f8baf9ae5f5e386e82a7d7f218639278d802b`. As of 13:54 UTC, GitHub's commit-workflow lookup and combined status returned no run/status for the correction commit yet; re-check the PR's latest checks before proceeding.
- **Verified failure and fix:** the test expected a literal backslash before parentheses, while `accounts.server.ts` correctly contains `return readSessionCookie(request);`. The assertion now uses `/return readSessionCookie\(request\)/`. No application auth logic was changed.
- **Next action:** verify CI for head `3b9f8baf9ae5f5e386e82a7d7f218639278d802b`; resolve any remaining demonstrated failures, require typecheck/core tests/package tests/production build to pass, then merge only with required checks green. After merge, complete the live two-account negative API acceptance before calling security accepted.
- **Production check limitation:** this session's production HTTP/DNS probe for `https://core.crt.rw` failed with a name-resolution error in the execution environment; this is not evidence that production is down. Production status remains unverified here.
- **Do not claim production security acceptance:** unit/structural tests do not replace live negative API tests with two separate accounts.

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
