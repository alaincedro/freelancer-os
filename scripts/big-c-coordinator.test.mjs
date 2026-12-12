import test from "node:test";
import assert from "node:assert/strict";
import { parseCheckpoint, validateCheckpoint, validateQueueReference } from "./big-c-coordinator.mjs";

const handoff = [
  "- **Task ID:** `DESIGN-TOKENS-001`.",
  "- **Status:** `IN_PROGRESS` — implementation and PR CI are complete.",
  "- **Branch:** `big-c/semantic-design-token-foundation`.",
  "- **Implementation commit:** `5fd3f229e350e8234ac71c66545ba5e77ad54cfd`.",
  "- **PR:** https://github.com/alaincedro/core/pull/101.",
  "- **Next action:** inspect checks, review and merge when safe.",
].join("\n");

test("parses the active task checkpoint", () => {
  const checkpoint = parseCheckpoint(handoff);
  assert.equal(checkpoint.taskId, "DESIGN-TOKENS-001");
  assert.equal(checkpoint.status, "IN_PROGRESS");
  assert.equal(checkpoint.branch, "big-c/semantic-design-token-foundation");
  assert.equal(checkpoint.commit, "5fd3f229e350e8234ac71c66545ba5e77ad54cfd");
  assert.equal(checkpoint.pr, "https://github.com/alaincedro/core/pull/101");
  assert.equal(checkpoint.nextAction, "inspect checks, review and merge when safe.");
  assert.deepEqual(validateCheckpoint(checkpoint), []);
});

test("rejects incomplete checkpoints", () => {
  assert.deepEqual(validateCheckpoint(parseCheckpoint("- **Task ID:** `X`.")), [
    "status", "branch", "commit", "pr", "nextAction",
  ]);
});

test("rejects malformed commit identifiers", () => {
  const checkpoint = parseCheckpoint(handoff.replace("5fd3f229e350e8234ac71c66545ba5e77ad54cfd", "bad-sha"));
  assert.deepEqual(validateCheckpoint(checkpoint), ["40-character commit SHA"]);
});

test("requires the active PR to appear in the work queue", () => {
  const checkpoint = parseCheckpoint(handoff);
  assert.equal(validateQueueReference(checkpoint, "P1 — Design tokens — PR #101"), true);
  assert.equal(validateQueueReference(checkpoint, "P1 — Design tokens — PR #100"), false);
});
