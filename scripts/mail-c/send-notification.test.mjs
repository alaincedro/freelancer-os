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

test("builds a concise owner-only success notification", () => {
  const message = buildMailCMessage(event);
  assert.equal(message.from, "CRT Core <alain@crt.rw>");
  assert.equal(message.to, "alain@crt.rw");
  assert.match(message.subject, /SUCCESS/);
  assert.match(message.text, /#12/);
  assert.match(message.html, /Open GitHub Actions run/);
});

test("rejects unrelated or malformed workflow events", () => {
  assert.throws(() => buildMailCMessage({ workflow_run: { name: "Other workflow" } }), /only accepts/);
});

test("escapes untrusted event text before placing it in HTML", () => {
  const hostile = structuredClone(event);
  hostile.workflow_run.head_branch = '<img src=x onerror="alert(1)">';
  const message = buildMailCMessage(hostile);
  assert.doesNotMatch(message.html, /<img/);
  assert.match(message.html, /&lt;img/);
});

test("sends only to the fixed CRT address and uses a run idempotency key", async () => {
  let request;
  const result = await sendMailCNotification(event, {
    apiKey: "test-key",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: "email_test_123" }) };
    },
  });
  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.options.headers["Idempotency-Key"], "mail-c-big-c-run-987654");
  const body = JSON.parse(request.options.body);
  assert.deepEqual(body.to, ["alain@crt.rw"]);
  assert.equal(body.from, "CRT Core <alain@crt.rw>");
  assert.equal(result.id, "email_test_123");
});

test("does not permit changing sender or recipient", async () => {
  await assert.rejects(
    sendMailCNotification(event, { apiKey: "test-key", to: "other@example.com" }),
    /fixed to the CRT owner address/,
  );
});
