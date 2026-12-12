# BIG C Autonomous Runner

**Status:** Continuous event-driven execution implementation proposed; activation and first live inference pending PR merge and successful workflow run.
**Repository:** `alaincedro/core`
**Provider:** Cloudflare Workers AI, `@cf/zai-org/glm-4.7-flash`

## What the runner does

- Starts when the runner configuration/queue/roadmap is updated on `main`, or by manual workflow dispatch. No cron schedule is used.\n- After a successful batch is published, a dedicated continuation job dispatches the next batch. The chain stops when no eligible tasks remain or a validation/provider step fails.
- Plans up to two independent, repository-only tasks per batch. Batches continue automatically until the eligible queue is exhausted. Two workers run in parallel to control free-tier usage.
- Runs up to two task workers in parallel.
- Gives the model only two tools: read an allowlisted repository file and submit a structured change proposal.
- Does not give the model shell access, network access, GitHub write credentials, deployment credentials or production access.
- Validates proposed paths and file sizes, applies changes only in a separate ephemeral validation job, and runs trusted tests/build commands.
- A separate publishing job receives the validated proposal as data and creates a branch and PR. It does not execute generated code.
- Never merges or deploys a generated PR automatically.

## File-scope policy

Autonomous writes are restricted to:
- `docs/product/**`, `docs/design/**`, `docs/experience/**`, `docs/guides/**`, `docs/quality/**` and `docs/accessibility/**` only; agent, queue, roadmap, security, legal, finance, commercial and research records are protected
- `app/src/components/**`
- `app/src/styles.css`
- `app/tests/**`, excluding authentication, Black, billing, payment, session and security tests

The agent cannot edit API routes, server libraries, authentication, authorization, session isolation, billing, payment, migrations, production deployment, GitHub workflows, package manifests, secrets or production data. These restrictions are intentionally conservative.

## Parallelism and workload

- The planner selects at most two independent tasks per batch; the continuation chain repeats until no eligible tasks remain.
- Workers execute in parallel with a maximum of two concurrent tasks.
- There is no arbitrary four-open-PR ceiling. Existing BIG C PRs are checked to prevent duplicate task work; every proposal remains a separate review PR.
- It decomposes mixed tasks: completes the safe repository-only portion and records the remaining human actions. Tasks that are wholly dependent on customer interviews, consent, owner approval, external credentials, legal/financial decisions, security acceptance or production access are skipped and reported.
- Dependencies are not parallelized. The planner must not select a task whose acceptance depends on another unfinished task.
- Every proposed change is a separate PR. CI and human review remain required.

## Cost and provider

Cloudflare Workers AI documents 10,000 Neurons per day at no charge on Workers Free. GLM-4.7-Flash is listed as available on Workers Free and supports function calling. The free allocation is limited; usage beyond the free allowance is not available on Workers Free. No paid upgrade or prepaid credits may be enabled without explicit approval.

Official references:
- [Workers AI pricing and daily free allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [GLM-4.7-Flash model capabilities](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/)
- [Cloudflare function calling](https://developers.cloudflare.com/workers-ai/features/function-calling/)

The workflow deliberately does **not** reuse the production deployment token. It requires separate GitHub Actions repository secrets named `BIG_C_CLOUDFLARE_ACCOUNT_ID` and `BIG_C_CLOUDFLARE_API_TOKEN`. Use the account-scoped `Workers AI Read` permission only; Cloudflare documents this permission as accepted for model inference. Do not grant Workers Scripts, D1, R2, billing or account-administration permissions. These secrets are available only to trusted planning/implementation steps and are never included in model messages, generated files, artifacts or logs. Until those dedicated secrets exist, the workflow safely reports that BIG C is paused.

## Security model

1. The model runs in a job with read-only repository permissions and no GitHub write token.
2. Model tool calls are handled by fixed trusted code; no arbitrary shell or dynamic code execution exists.
3. Model output is treated as untrusted structured data.
4. The validation job re-checks every path and file-size limit, applies changes in an ephemeral workspace, and runs only fixed repository test commands.
5. The publishing job receives only the validated JSON artifact. It revalidates paths and uses the GitHub API to create a branch and PR; it does not run the artifact.
6. The PR must pass normal Core CI and receive review. No automatic merge, production deployment, legal publication or destructive action occurs.

## Operational limits

- The runner cannot create ChatGPT conversations or become the ChatGPT assistant. It is an independent repository automation.
- It cannot perform human research, customer interviews, consent, owner identity verification, legal approval, merchant onboarding or production acceptance that requires a person.
- It cannot claim a task is complete merely because a PR was opened. Completion requires merge and the task's acceptance evidence.
- If the Cloudflare token lacks AI inference scope, the authorized account owner must add a narrowly scoped Workers AI permission or supply a separate token via GitHub Actions secrets. Never paste secrets into a chat or commit them.
