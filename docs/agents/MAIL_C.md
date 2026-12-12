# MAIL C — Project notification agent

MAIL C is the email-notification companion to BIG C. It runs when a BIG C Autonomous Task Runner workflow run completes on `main`.

## Delivery

- Provider: Resend API.
- Sender: `CRT Core <alain@crt.rw>`.
- Recipient: `alain@crt.rw`.
- Secret: GitHub Actions repository secret `MAIL_C_RESEND_API_KEY`.
- Sender-domain requirement: `crt.rw` must be verified in the Resend account used by this API key.

MAIL C sends a short execution result, run number, branch, commit SHA and a direct GitHub Actions link. It does not send source code, secrets, customer data or arbitrary user-supplied messages. Sender and recipient are fixed in the script.

## Setup

1. In the Resend account, verify the `crt.rw` sending domain and confirm `alain@crt.rw` is an allowed sender.
2. Create or use an API key scoped to sending email.
3. Add the key to the GitHub repository as Actions secret `MAIL_C_RESEND_API_KEY`. Never put the key in source code or chat.
4. Merge the MAIL C workflow to `main`. It will then receive completion events from BIG C.

If the secret is missing, MAIL C records a clear skipped status and sends nothing. If Resend rejects the sender or key, the notification job fails visibly; it does not fall back to another sender.

## Safety and delivery semantics

- Only BIG C workflow completion events on `main` are accepted.
- Messages always go from and to `alain@crt.rw`.
- A Resend idempotency key based on the BIG C run ID prevents duplicate delivery on retries.
- MAIL C reports workflow outcome; it does not imply a PR was merged or production was deployed.
- No merge, deployment, account change or other write action is performed.
