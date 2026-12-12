# Guided Setup — Product and Engineering Specification

**Status:** Founder-approved specification; implementation not started  
**Priority:** P0  
**Audience:** Black Admin and all authorised CORE users  
**Purpose:** Understand needs and recommend the most appropriate CORE features and settings.

## Product outcome

Guided Setup helps CORE become configured and useful without forcing every user through the same questionnaire. It assesses the current environment, asks only relevant questions, and presents explainable recommendations. It is a continuing capability, not only a first-login welcome screen.

Guided Setup is a recommendation and guidance system. It must not silently apply configuration changes.

## Two experiences

### Platform Setup — Black Admin

Available only to the verified, authorised Black Admin. It assesses platform-level readiness, modules, organisation-wide configuration and dependencies. It recommends platform settings and explains their effects, including impacts on other users. Only authorised administrators may approve platform changes.

The experience must use the existing Black authentication and permission boundaries. It must not expose Black APIs or privileged controls to ordinary users.

### Personal Onboarding — workspace users

Available to each signed-in user within the scope of their permissions and active organisation. It asks about their role and work goals, then recommends relevant features and explains how to use them. It must not expose platform-wide controls or imply that a user can change settings they cannot access.

Personal onboarding progress and answers must be isolated per user and organisation. Do not store personal onboarding answers in a shared organisation workspace document where another member could read or overwrite them.

## Adaptive question experience

- Start with a short set of essential questions.
- Determine subsequent questions from prior answers, the user's role, available modules and known configuration.
- Skip irrelevant questions and do not ask for information already reliably available to CORE.
- Ask follow-ups only when needed to make a useful recommendation.
- Stop when sufficient information exists; do not force users through unrelated modules.
- Explain why a question is being asked when its purpose may not be obvious.
- Support accessible keyboard navigation, clear labels, responsive layouts and plain language.

## Assessment and recommendations

Before recommending changes, inspect existing configuration and capability state. Do not recommend enabling something that is already configured and working.

Every recommendation must show:
1. What CORE recommends.
2. Why it is relevant to the user's stated needs.
3. What setting, feature or workflow would change.
4. Who or what else may be affected.
5. Dependencies, limitations and any human action required.

The user may approve or reject a recommendation. Optional recommendations may be deferred. Essential requirements cannot be bypassed by ordinary skip controls. Approval is not evidence that a change was applied: show application status separately.

No destructive or security-sensitive change may be performed without explicit, informed approval and the existing authorisation controls. Guided Setup must never bypass role checks, tenant isolation, account verification, or Black authentication.

## Progress and persistence

Use a step-by-step experience with a clear current step and progress indicator. Show completed, remaining, pending and blocked states. Essential steps cannot be skipped; optional steps can be deferred and resumed.

Save progress so a user can leave and return without losing answers or decisions. Guided Setup remains available after initial onboarding so authorised users can reassess when needs change.

Keep platform-level setup state under the authorised platform administrator's control. Keep personal onboarding state isolated per user and organisation. Use an appropriate server-side persistence model; do not rely only on browser state for authoritative completion or approvals.

## Honest statuses

Keep these states distinct:
- **Completed:** Required questions and assessment are finished.
- **Approved:** The authorised user accepted a recommendation.
- **Applied:** The approved change was actually implemented and verified.
- **Pending:** An action remains outstanding.
- **Blocked:** A dependency, permission, provider or human action prevents progress.
- **Deferred:** An optional step or recommendation was postponed.

Never label a recommendation as applied merely because it was approved. Never mark the whole platform ready solely because the questionnaire ended.

## Decision history and administration

Record the recommendation, relevant version, user decision, actor, timestamp and resulting application status. Black Admin should see platform setup readiness and outstanding actions. Ordinary users should see only their own onboarding status and information they are authorised to access.

Where a recommendation changes shared settings, identify the scope and affected users before approval. Reassessment must preserve history and clearly distinguish old decisions from current recommendations.

## Suggested journey

1. **Understand:** identify role, objectives and essential requirements.
2. **Assess:** inspect current configuration and available capabilities.
3. **Recommend:** explain relevant settings, features and dependencies.
4. **Review:** approve, reject or defer each recommendation.
5. **Complete:** guide implementation, verify outcomes and report remaining human actions.

The question sequence and number of steps are adaptive; this five-part outline describes the lifecycle, not a fixed questionnaire.

## Benchmark-informed experience principles

The cross-category product benchmark is documented in `docs/product/COMPETITIVE_PRODUCT_BENCHMARK.md`. Guided Setup should adapt these proven patterns without copying competitor interfaces or creating unnecessary complexity:

- **Task-led activation:** help the user reach one meaningful outcome quickly; do not make feature discovery the goal.
- **Actionable checklist:** every step has a clear purpose, completion condition and direct route to the relevant CORE screen.
- **Progressive rollout:** recommend a small, useful starting workflow first; present advanced modules only when the user's answers justify them.
- **Reusable workflow starters:** where a validated CORE workflow template exists, recommend it with a preview of what it creates or changes. Do not create duplicate customers, projects or other canonical records.
- **Contextual learning:** explain a feature at the point where it becomes relevant, with concise help and an optional deeper guide.
- **Role-relevant workspace:** recommendations and onboarding tasks must reflect the user's actual role, organisation and permissions.
- **No feature-count optimisation:** do not recommend a module simply because a competitor offers it. Recommendations must map to a stated user need or a verified operational gap.

A guided exercise may use clearly identified sample data only when it is isolated, reversible and cannot be mistaken for real customer or financial records.

## Acceptance criteria

- Black Admin and ordinary users receive distinct experiences with server-enforced access boundaries.
- Questions branch based on role, answers and existing configuration.
- Existing working settings are not recommended for redundant reconfiguration.
- Every recommendation explains its reason, impact, dependencies and required authority.
- No setting is changed before explicit approval; approval and application are shown as separate states.
- Essential steps cannot be skipped; optional steps can be deferred and resumed.
- Progress and decisions persist across reloads and sessions.
- Personal onboarding data is isolated per user and organisation.
- Platform-level readiness is visible to Black Admin without exposing privileged information to ordinary users.
- Decision history records actor, time, recommendation and outcome.
- Reassessment updates current recommendations without erasing historical decisions.
- Automated tests cover role boundaries, tenant isolation, branching, persistence, skip rules, approval, status transitions and malformed data.
- CI, production build, accessibility checks and responsive checks pass. Human browser acceptance is reported separately and is never fabricated.

## Release and human gates

Code changes must pass repository CI and review. Database changes, security-sensitive APIs, authentication or permission changes, production configuration, and any destructive migration require the appropriate engineering/security review. Human-only acceptance must be listed explicitly rather than reported as completed by an autonomous agent.

## Non-goals

- Automatically enabling every CORE module.
- Applying recommendations without user approval.
- Replacing existing access-control or account-management systems.
- Forcing every user through a universal fixed questionnaire.
- Treating setup completion as proof of customer value or product-market fit.
