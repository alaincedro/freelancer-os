import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const profile = readFileSync(new URL("../../docs/agents/PROJECT_CONTINUATION_AGENT.md", import.meta.url), "utf8");
const handoff = readFileSync(new URL("../../docs/agents/BIG_C_SESSION_HANDOFF.md", import.meta.url), "utf8");

test("BIG C profile defines a truthful task-boundary continuation loop", () => {
  assert.match(profile, /After every completed work item/);
  assert.match(profile, /verify completion/i);
  assert.match(profile, /select the next action/i);
  assert.match(profile, /does not create or transfer ChatGPT conversations/i);
  assert.match(profile, /independent GitHub Actions runtime/i);
  assert.match(profile, /must explicitly perform the invocation at each task boundary/i);
});

test("BIG C handoff identifies the Core repository and resume protocol", () => {
  assert.match(handoff, /https:\/\/github\.com\/alaincedro\/core/);
  assert.match(handoff, /docs\/agents\/PROJECT_CONTINUATION_AGENT\.md/);
  assert.match(handoff, /Do not merge with failing or pending required checks/);
});
