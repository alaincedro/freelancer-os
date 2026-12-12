import { readFile, appendFile } from "node:fs/promises";

const HANDOFF_PATH = "docs/agents/BIG_C_SESSION_HANDOFF.md";
const QUEUE_PATH = "docs/AGENT_WORK_QUEUE.md";
const VALID_STATUSES = new Set(["NOT_STARTED", "IN_PROGRESS", "BLOCKED", "DONE"]);

function capture(markdown, label) {
  const match = markdown.match(new RegExp("^[-*] \\*\\*" + label + ":\\*\\*\\s*(.*)$", "m"));
  return match?.[1]?.trim() ?? "";
}

function uncode(value) {
  return value.replace(/^`|`[.,;]?$/g, "").trim();
}

export function parseCheckpoint(markdown) {
  const taskId = uncode(capture(markdown, "Task ID"));
  const status = uncode(capture(markdown, "Status")).match(/^(NOT_STARTED|IN_PROGRESS|BLOCKED|DONE)\b/)?.[1] ?? "";
  const branch = uncode(capture(markdown, "Branch"));
  const commit = uncode(capture(markdown, "Implementation commit"));
  const pr = capture(markdown, "PR").match(/https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+/)?.[0] ?? "";
  const nextAction = capture(markdown, "Next action").replace(/`/g, "").trim();
  return { taskId, status, branch, commit, pr, nextAction };
}

export function validateQueueReference(checkpoint, queue) {
  const prNumber = checkpoint.pr.match(/\/pull\/(\d+)$/)?.[1];
  return Boolean(prNumber && new RegExp("\\bPR\\s*#?" + prNumber + "\\b").test(queue));
}

export function validateCheckpoint(checkpoint) {
  const missing = [];
  for (const key of ["taskId", "status", "branch", "commit", "pr", "nextAction"]) {
    if (!checkpoint[key]) missing.push(key);
  }
  if (checkpoint.status && !VALID_STATUSES.has(checkpoint.status)) missing.push("valid status");
  if (checkpoint.commit && !/^[0-9a-f]{40}$/i.test(checkpoint.commit)) missing.push("40-character commit SHA");
  return missing;
}

export async function runCoordinator() {
  const [handoff, queue] = await Promise.all([
    readFile(HANDOFF_PATH, "utf8"),
    readFile(QUEUE_PATH, "utf8"),
  ]);
  const checkpoint = parseCheckpoint(handoff);
  const missing = validateCheckpoint(checkpoint);
  const queueMentionsPr = validateQueueReference(checkpoint, queue);
  if (!queueMentionsPr) missing.push("active PR referenced in work queue");
  const lines = [
    "# BIG C runtime checkpoint",
    "",
    "- Runtime: GitHub Actions checkpoint coordinator",
    "- Mode: monitoring only; no model calls, code changes, merges or deployments",
    "- Active task: " + (checkpoint.taskId || "MISSING"),
    "- Status: " + (checkpoint.status || "MISSING"),
    "- Branch: " + (checkpoint.branch || "MISSING"),
    "- Commit: " + (checkpoint.commit || "MISSING"),
    "- PR: " + (checkpoint.pr || "MISSING"),
    "- Queue references active PR: " + (queueMentionsPr ? "yes" : "no"),
    "- Next action: " + (checkpoint.nextAction || "MISSING"),
    "",
    missing.length ? "## Checkpoint validation failed\n\nMissing or invalid fields: " + missing.join(", ") : "## Checkpoint validation passed",
    "",
    "This workflow proves that scheduled GitHub execution is active. It does not provide an AI model or autonomous coding. AI execution remains disabled until a compatible provider and a separately reviewed execution adapter are configured.",
  ];
  const report = lines.join("\n");
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report + "\n");
  if (missing.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("big-c-coordinator.mjs")) {
  runCoordinator().catch((error) => {
    console.error("BIG C coordinator failed:", error);
    process.exitCode = 1;
  });
}
