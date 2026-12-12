import test from "node:test";
import assert from "node:assert/strict";
import { buildMailCMessage, sendMailCNotification } from "./send-notification.mjs";

const event = {
  workflow_run: {
    name: "BIG C Autonomous Task Runner",
    conclusion: "success",
    run_number: 12,
    id: 987654,
    head_branch: "main",
    head_sha: "a".repeat(40),
    html_url: "https://github.com/alaincedro/core/actions/runs/987654",
  },
};

const progress = {
  plan: { tasks: [{ task_id: "BIGC-UX-001", title: "Lead pipeline", human_actions: ["Perform manual browser checks for task completion and empty states."] }], skipped_human_tasks: [] },
  published: [{ task_id: "BIGC-UX-001", title: "Lead pipeline", summary: "Improved the first-use lead capture experience.", pr_url: "https://github.com/alaincedro/core/pull/120", pr_number: 120 }],
};

test("reports platform progress by feature name, not internal task or code identifiers", () => {
  const message = buildMailCMessage(event, progress);
  assert.equal(message.from, "CRT Core <alain@crt.rw>");
  assert.equal(message.to, "alain@crt.rw");
  assert.match(message.subject, /1 feature/);
  assert.match(message.text, /Lead pipeline/);
  assert.match(message.text, /WHAT CHANGED/);
  assert.match(message.text, /NEXT ACTION/);
  assert.match(message.text, /REMAINING HUMAN ACTIONS/);
  assert.match(message.text, /manual browser checks for task completion/);
  assert.match(message.text, /Implemented; review pending/);
  assert.match(message.text, /not live yet/);
  assert.doesNotMatch(message.text, /BIGC-UX-001/);
  assert.doesNotMatch(message.text, /head_sha|commit/i);
  assert.match(message.html, /Review feature progress/);
});

test("rejects unrelated or malformed workflow events", () => {
  assert.throws(() => buildMailCMessage({ workflow_run: { name: "Other workflow" } }), /only accepts/);
});

test("does not expose untrusted branch metadata in owner-facing HTML", () => {
  const hostile = structuredClone(event);
  hostile.workflow_run.head_branch = '<img src=x onerror="alert(1)">';
  const message = buildMailCMessage(hostile);
  assert.doesNotMatch(message.html, /<img/);
  assert.doesNotMatch(message.text, /head_branch|<img/);
});

test("sends only to the fixed CRT address and uses a run idempotency key", async () => {
  let request;
  const result = await sendMailCNotification(event, { plan: null, published: [] }, {
    apiKey: "test-key",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: "email_test_123" }) };
    },
  });
  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.options.headers["Idempotency-Key"], "mail-c-event-987654");
  const body = JSON.parse(request.options.body);
  assert.deepEqual(body.to, ["alain@crt.rw"]);
  assert.equal(body.from, "CRT Core <alain@crt.rw>");
  assert.equal(result.id, "email_test_123");
});

test("does not permit changing sender or recipient", async () => {
  await assert.rejects(
    sendMailCNotification(event, { plan: null, published: [] }, { apiKey: "test-key", to: "other@example.com" }),
    /fixed to the CRT owner address/,
  );
});

test("reports no completed feature honestly when no eligible work was available", () => {
  const message = buildMailCMessage(event, {
    plan: { tasks: [], skipped_human_tasks: [{ queue_evidence: "Run 15–20 consent-based customer interviews.", reason: "Requires direct human-led customer outreach." }] },
    published: [],
  });
  assert.match(message.subject, /no feature completed/);
  assert.match(message.text, /No new platform feature was submitted/);
  assert.match(message.text, /customer interviews/i);
  assert.doesNotMatch(message.text, /BIGC-/);
});

test("sends a separate plain-language completion update when a reviewed feature is merged", () => {
  const mergedEvent = {
    action: "closed",
    pull_request: {
      number: 120,
      merged: true,
      title: "[BIG C] BIGC-UX-001: Lead pipeline",
      body: "## BIG C autonomous task proposal\n\n## Summary\nLead pipeline now guides the team through consistent follow-up.",
      head: { ref: "big-c/auto-lead-pipeline-120" },
      html_url: "https://github.com/alaincedro/core/pull/120",
      base: { ref: "main" },
    },
  };
  const message = buildMailCMessage(mergedEvent);
  assert.match(message.subject, /Progress update: Lead pipeline merged/);
  assert.match(message.text, /merged into the main platform after review/i);
  assert.match(message.text, /Production deployment and production acceptance are not confirmed/);
  assert.match(message.text, /WHAT CHANGED/);
  assert.match(message.text, /Lead pipeline now guides the team/);
  assert.match(message.text, /NEXT ACTION/);
  assert.match(message.html, /github.com\/alaincedro\/core\/pull\/120/);
  assert.doesNotMatch(message.text, /BIGC-UX-001/);
});


test("does not send a feature-completion report for unrelated merged pull requests", () => {
  const unrelated = { action: "closed", pull_request: { number: 121, merged: true, title: "docs: update internal notes", body: "Routine documentation update.", html_url: "https://github.com/alaincedro/core/pull/121", base: { ref: "main" }, head: { ref: "docs/notes" } } };
  assert.throws(() => buildMailCMessage(unrelated), /only accepts/);
});

test("reports why BIG C made no feature submission and gives a clear next action", () => {
  const message = buildMailCMessage(event, { plan: { tasks: [], planner_note: "No eligible repository-only task passed the evidence and scope checks.", skipped_human_tasks: [] }, published: [] });
  assert.match(message.text, /No new platform feature was submitted/);
  assert.match(message.text, /evidence and scope checks/);
  assert.match(message.text, /NEXT ACTION/);
  assert.match(message.text, /work queue/);
});
