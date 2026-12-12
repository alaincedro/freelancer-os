# MAIL C — Core platform progress notifications

MAIL C is the email-notification agent for Core. It reports useful platform progress to the owner; it is not a development agent. BIG C and its restricted workers plan and implement eligible repository tasks.

## Delivery

- Provider: Resend API.
- Sender: `CRT Core <alain@crt.rw>`.
- Recipient: `alain@crt.rw`.
- Secret: GitHub Actions repository secret `MAIL_C_RESEND_API_KEY`.
- Sender-domain requirement: `crt.rw` must be verified in the Resend account used by this API key.

## What the owner receives

- When a feature implementation is submitted for review, MAIL C names the feature using the exact product-facing capability or roadmap wording in the Black Admin dashboard, explains the user-visible progress, and links the review.
- It clearly distinguishes implementation submitted for review from a feature that is merged or available in production.
- When a reviewed Core pull request is merged into `main`, MAIL C sends a separate feature-merged notification using the human-readable feature name.
- A merge notification does not claim production deployment or production acceptance unless those are separately verified.
- If no eligible feature is delivered, MAIL C says so plainly and reports the human action or approval still needed.
- Owner-facing messages do not include internal task IDs, branch names, commit SHAs, file paths or source-code details.

BIG C uploads a task-plan artifact and a small feature-progress artifact for each published task. MAIL C downloads these artifacts from the completed workflow run and turns them into a plain-language progress report. The planner checks the Black Admin dashboard's capability and roadmap wording so email titles match the names already used in the platform.

## Setup

1. In the Resend account, verify the `crt.rw` sending domain and confirm `alain@crt.rw` is an allowed sender.
2. Create or use an API key scoped to sending email.
3. Add the key to the GitHub repository as Actions secret `MAIL_C_RESEND_API_KEY`. Never put the key in source code or chat.
4. Keep the MAIL C workflow enabled on `main`.

If the secret is missing, MAIL C records a clear skipped status and sends nothing. If Resend rejects the sender or key, the notification job fails visibly; it does not fall back to another sender.

## Safety and delivery semantics

- Accepts completed BIG C workflow events and successfully merged Core pull-request events on `main`.
- Messages always go from and to `alain@crt.rw`.
- Event-scoped Resend idempotency keys prevent duplicate delivery on retries.
- Opening a PR is reported as progress submitted for review, not completion.
- A merge is reported as implementation merged; production deployment and acceptance remain separate checks.
- No merge, deployment, account change or other write action is performed by MAIL C.
