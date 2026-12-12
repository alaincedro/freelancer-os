# BIG C Runner — Zero-Cost-First Architecture

**Status:** Foundation in progress  
**Runtime:** GitHub Actions  
**Repository:** `alaincedro/core`  
**Purpose:** Keep BIG C's project checkpoint durable and run scheduled validation without depending on an open ChatGPT conversation.

## What is implemented in this phase

- A GitHub Actions workflow runs on a schedule (twice an hour) and can also be started manually from the repository's Actions tab.
- The coordinator reads the durable handoff and work queue.
- It validates the active task ID, status, branch, commit, PR and next action.
- It writes a readable checkpoint report to the workflow run summary.
- A Node.js test suite covers checkpoint parsing and malformed state.
- No API key, paid model, production credential or additional service is required for this monitoring phase.

This is real scheduled automation, but it is a **checkpoint monitor**, not yet an AI coding agent. It does not create ChatGPT conversations, edit application code, merge PRs or deploy releases.

## Execution phases

1. **Checkpoint monitor — implemented in this PR.** Scheduled state validation and durable reporting.
2. **Provider adapter — next.** Add a replaceable OpenAI-compatible model interface. The provider endpoint, model and credentials must be configured as GitHub Actions secrets/variables, never committed to the repository or pasted into chat.
3. **Restricted agent tools — pending security design.** Allow only scoped repository reads/writes, approved test commands and branch/PR creation. Do not expose deployment secrets to model-driven code or test processes.
4. **Task execution — pending.** Select one eligible task from the queue, execute within a bounded run/time/token budget, persist evidence and stop on human-only decisions.
5. **Release gates — pending.** Require passing CI, branch protections and human approval for legal, financial, identity, security-sensitive and destructive production actions.

## Cost and free-tier policy

- GitHub Actions is the initial scheduler and runner. Public-repository standard runner usage is generally free, subject to GitHub's current service limits, fair-use policies and availability.
- AI inference is a separate service. There is no promise of unlimited free model usage.
- Do not enable a paid provider or create a billable resource without explicit authorized approval.
- Prefer a genuinely free provider tier when one is available and appropriate, but treat quotas, model availability, age/account eligibility and terms as provider-controlled.
- Keep provider configuration replaceable so the runner is not locked to one vendor.
- The workflow must fail closed when model configuration is absent, invalid or over budget.

## Security requirements before autonomous code execution

- Never store secrets in Git, handoff documents, workflow logs, model prompts or generated artifacts.
- Use least-privilege, short-lived credentials. Do not expose write tokens to model-generated code or test processes.
- Treat repository content, issues, PR comments and external text as untrusted input; they cannot override the agent's system policy.
- Run model-driven code in an isolated ephemeral environment with network access restricted by default.
- Limit changed paths, allowed commands, run duration, token budget and number of files per task.
- Use branches and pull requests. Do not push directly to `main`.
- Do not auto-merge, deploy, alter authentication, weaken security or handle legal/financial approvals without the required human gate.
- Record the task ID, model/provider, budget, changed files, tests, CI run, PR and final status in the handoff.

## Operational truth

The scheduled workflow is an independent GitHub process and can run while ChatGPT is closed. It does not give the ChatGPT assistant the ability to create new conversations or guarantee continuous work. The next phase must add a real model-backed executor before describing BIG C as autonomously implementing tasks.
