import test from "node:test";
import assert from "node:assert/strict";
import { isAllowedAgentPath, isHumanGatedTask, validateProposal } from "./agent-policy.mjs";

const valid = {
  task_id: "BIGC-EXAMPLE-001",
  title: "Improve the empty state guidance",
  summary: "Clarifies the empty state so a new user can understand the next useful action.",
  files: [{ path: "docs/product/empty-state.md", content: "# Empty state\n\nA clear next step.\n" }],
};

test("allows only the narrow autonomous file paths", () => {
  assert.equal(isAllowedAgentPath("docs/product/guide.md"), true);
  assert.equal(isAllowedAgentPath("docs/AGENT_WORK_QUEUE.md"), false);
  assert.equal(isAllowedAgentPath("docs/agents/PROJECT_CONTINUATION_AGENT.md"), false);
  assert.equal(isAllowedAgentPath("docs/security/session-review.md"), false);
  assert.equal(isAllowedAgentPath("docs/legal/terms.md"), false);
  assert.equal(isAllowedAgentPath("app/src/components/empty-state.tsx"), true);
  assert.equal(isAllowedAgentPath("app/src/styles.css"), true);
  assert.equal(isAllowedAgentPath("app/src/lib/accounts.server.ts"), false);
  assert.equal(isAllowedAgentPath("app/src/routes/api/auth.login.ts"), false);
  assert.equal(isAllowedAgentPath("app/tests/black-auth.test.ts"), false);
  assert.equal(isAllowedAgentPath("../.github/workflows/deploy.yml"), false);
});

test("accepts a well-formed proposal for its assigned task", () => {
  assert.deepEqual(validateProposal(valid, valid.task_id), []);
});

test("rejects a task mismatch and unauthorized paths", () => {
  const proposal = { ...valid, files: [{ path: ".github/workflows/deploy.yml", content: "bad" }] };
  assert.ok(validateProposal(proposal, "BIGC-OTHER-001").some((error) => error.includes("task ID")));
  assert.ok(validateProposal(proposal, valid.task_id).some((error) => error.includes("allowlist")));
});

test("rejects oversized, duplicate and empty proposals", () => {
  assert.ok(validateProposal({ ...valid, files: [] }, valid.task_id).length > 0);
  assert.ok(validateProposal({ ...valid, files: [valid.files[0], valid.files[0]] }, valid.task_id).some((error) => error.includes("duplicate")));
  assert.ok(validateProposal({ ...valid, files: [{ path: "docs/a.md", content: "x".repeat(41000) }] }, valid.task_id).some((error) => error.includes("size limit")));
});

test("flags tasks that need human evidence or approval", () => {
  assert.equal(isHumanGatedTask("Complete 15 customer interviews"), true);
  assert.equal(isHumanGatedTask("Run five-user usability testing"), true);
  assert.equal(isHumanGatedTask("Complete customer validation"), true);
  assert.equal(isHumanGatedTask("Implement a reusable empty state component"), false);
});
