import test from "node:test";
import assert from "node:assert/strict";
import { isEligibleQueueEvidence } from "./queue-evidence.mjs";

test("accepts an exact task phrase when its queue row is marked open", () => {
  const queue = "| P0 | Product Strategy | Run product-direction challenge | Evidence memo | Open — new mandate |";
  assert.equal(isEligibleQueueEvidence("Run product-direction challenge", queue), true);
});

test("accepts a task phrase when its row is marked in progress", () => {
  const queue = "| P1 | Design | Complete first-use journey | Prototype and usability evidence | In progress |";
  assert.equal(isEligibleQueueEvidence("Complete first-use journey", queue), true);
});

test("rejects closed or completed queue rows", () => {
  const queue = "| P1 | Design | Complete first-use journey | Evidence | Done |";
  assert.equal(isEligibleQueueEvidence("Complete first-use journey", queue), false);
});

test("rejects work already represented by a pull request", () => {
  const queue = "| P1 | Design | Semantic design tokens | PR #101 remains open | Paused — resume after review |";
  assert.equal(isEligibleQueueEvidence("Semantic design tokens", queue), false);
});
