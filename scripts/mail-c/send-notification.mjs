import { readFile, readdir, appendFile } from "node:fs/promises";
import path from "node:path";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "CRT Core <alain@crt.rw>";
const DEFAULT_TO = "alain@crt.rw";

function safeText(value, max = 700) {
  return typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";
}
function safeGithubUrl(value) {
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    const isRun = parts.length === 5 && parts[2] === "actions" && parts[3] === "runs" && /^\d+$/.test(parts[4]);
    const isPullRequest = parts.length === 4 && parts[2] === "pull" && /^\d+$/.test(parts[3]);
    if (url.protocol === "https:" && url.hostname === "github.com" && parts[0] === "alaincedro" && parts[1] === "core" && (isRun || isPullRequest)) return url.toString();
  } catch { /* use the fixed repository Actions page */ }
  return "https://github.com/alaincedro/core/actions";
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
async function readProgress(dir) {
  const result = { plan: null, published: [] };
  if (!dir) return result;
  let names = [];
  try { names = await readdir(dir); } catch { return result; }
  for (const name of names.filter((item) => item.endsWith(".json"))) {
    try {
      const data = JSON.parse(await readFile(path.join(dir, name), "utf8"));
      if (name === "big-c-task-plan.json") result.plan = data;
      else if (data && typeof data.title === "string" && typeof data.pr_url === "string") result.published.push(data);
    } catch { /* ignore malformed or absent optional progress artifacts */ }
  }
  return result;
}
function buildRunMessage(run, progress, { from, to }) {
  const conclusion = safeText(run.conclusion, 40) || "unknown";
  const runNumber = Number.isInteger(run.run_number) ? run.run_number : "unknown";
  const url = safeGithubUrl(run.html_url);
  const published = Array.isArray(progress.published) ? progress.published : [];
  const planned = Array.isArray(progress.plan?.tasks) ? progress.plan.tasks : [];
  const skipped = Array.isArray(progress.plan?.skipped_human_tasks) ? progress.plan.skipped_human_tasks : [];
  const humanActions = planned.flatMap((item) => Array.isArray(item.human_actions) ? item.human_actions : []);
  const publishedIds = new Set(published.map((item) => item.task_id));
  const pending = planned.filter((item) => !publishedIds.has(item.task_id));
  const subject = published.length
    ? "[Core] Platform progress: " + published.length + (published.length === 1 ? " feature" : " features") + " submitted for review"
    : "[Core] Platform work update: " + (conclusion === "success" ? "no feature completed in this run" : "execution needs attention");
  const lines = ["CORE PLATFORM — PROGRESS UPDATE", "", "Here is the latest verified update on Core.", "", "OVERALL STATUS"];
  if (published.length) {
    lines.push(published.length + (published.length === 1 ? " feature has" : " features have") + " been implemented and submitted for review. They are not live yet.", "", "WHAT CHANGED");
    lines.push("These changes are not live yet. They still need review, passing Core CI and approval to merge.");
    for (const item of published) {
      lines.push("", safeText(item.title, 160), "Status: Implemented; review pending.");
      if (item.summary) lines.push("Progress: " + safeText(item.summary, 1000));
      lines.push("Review: " + safeGithubUrl(item.pr_url));
    }
  } else if (pending.length) {
    lines.push("No new platform feature was submitted for review in this run.");
    const plannerNote = safeText(progress.plan?.planner_note, 700);
    if (plannerNote) lines.push("What happened: " + plannerNote);
    for (const item of pending) lines.push("", safeText(item.title, 160) || "Platform improvement", "Status: Work was selected but no review-ready change was published.");
  } else if (conclusion === "success") {
    lines.push("No new platform feature was submitted for review in this run.");
    const plannerNote = safeText(progress.plan?.planner_note, 700);
    lines.push("What happened: " + (plannerNote || "BIG C checked the available work but did not identify a repository-only task it could safely complete in this run."));
  } else {
    lines.push("No completed feature is confirmed for this run. The automated execution did not finish successfully.");
  }
  if (humanActions.length) {
    lines.push("", "REMAINING HUMAN ACTIONS");
    for (const action of humanActions.slice(0, 8)) lines.push("- " + safeText(action, 300));
  }
  if (skipped.length) {
    lines.push("", "BLOCKED — HUMAN ACTION NEEDED");
    for (const item of skipped.slice(0, 8)) {
      const task = safeText(item.queue_evidence, 240);
      const reason = safeText(item.reason, 300);
      if (task) lines.push("- " + task + (reason ? " — " + reason : ""));
    }
  }
  lines.push("", "NEXT ACTION");
  lines.push(published.length ? "Review the submitted changes. Merge only after review and passing Core CI; deployment and production acceptance must then be verified separately." : "Keep human-only work on hold. Make the next safe, repository-only deliverable explicit in the work queue so BIG C can continue without bypassing approvals.");
  lines.push("", "Execution result: " + conclusion.toUpperCase(), "Execution details: " + url);
  lines.push("", "A feature is only complete after its review is approved, merged and its acceptance checks are verified.");
  const text = lines.join("\n");
  const html = "<h2>Core platform — work update</h2>" + lines.slice(2).map((line) => {
    if (!line) return "";
    if (["OVERALL STATUS", "WHAT CHANGED", "REMAINING HUMAN ACTIONS", "BLOCKED — HUMAN ACTION NEEDED", "NEXT ACTION"].includes(line)) return "<h3>" + escapeHtml(line) + "</h3>";
    if (line.startsWith("Review: ")) return "<p><a href=\"" + escapeHtml(safeGithubUrl(line.slice(8))) + "\">Review feature progress</a></p>";
    if (line.startsWith("Execution details: ")) return "<p><a href=\"" + escapeHtml(safeGithubUrl(line.slice(19))) + "\">Open execution details</a></p>";
    return "<p>" + escapeHtml(line) + "</p>";
  }).join("");
  return { from, to, subject, text, html, runId: Number.isInteger(run.id) ? run.id : "unknown" };
}
export function buildMailCMessage(event, progress = { plan: null, published: [] }, { from = DEFAULT_FROM, to = DEFAULT_TO } = {}) {
  const run = event?.workflow_run;
  if (run?.name === "BIG C Autonomous Task Runner") return buildRunMessage(run, progress, { from, to });
  const pull = event?.pull_request;
  if (event?.action === "closed" && pull?.merged === true && pull.base?.ref === "main" && pull.head?.ref?.startsWith("big-c/auto-") && pull.title?.startsWith("[BIG C]") && pull.body?.includes("BIG C autonomous task proposal")) {
    const title = safeText(pull.title, 240).replace(/^\[BIG C\]\s*/i, "").replace(/^BIGC-[A-Z0-9-]+:\s*/i, "") || "Platform improvement";
    const url = safeGithubUrl(pull.html_url);
    const summarySection = pull.body.match(/## Summary\s*([\s\S]*?)(?=\n## |$)/i)?.[1] || "";
    const summary = safeText(summarySection.replace(/^\s*[-*]\s*/gm, "").replace(/BIGC-[A-Z0-9-]+/g, ""), 900);
    const text = [
      "CORE PLATFORM — PROGRESS UPDATE", "",
      "OVERALL STATUS",
      title + " has been merged into the main platform after review and passing Core CI.",
      "", "WHAT CHANGED", summary || "The reviewed feature implementation is now part of the main platform.",
      "", "RELEASE STATUS",
      "Production deployment and production acceptance are not confirmed by this email. The feature should not yet be described as live.",
      "", "NEXT ACTION",
      "Verify the production deployment and the feature's acceptance checks. Only then mark the feature complete.",
      "", "Review: " + url,
    ].join("\n");
    const html = "<h2>Core platform — progress update</h2>" +
      "<h3>Overall status</h3><p>" + escapeHtml(title) + " has been merged into the main platform after review and passing Core CI.</p>" +
      "<h3>What changed</h3><p>" + escapeHtml(summary || "The reviewed feature implementation is now part of the main platform.") + "</p>" +
      "<h3>Release status</h3><p>Production deployment and acceptance are not confirmed. The feature should not yet be described as live.</p>" +
      "<h3>Next action</h3><p>Verify the production deployment and feature acceptance checks before marking it complete.</p>" +
      "<p><a href=\"" + escapeHtml(url) + "\">Open the feature review</a></p>";
    return { from, to, subject: "[Core] Progress update: " + title + " merged", text, html, runId: "pr-" + pull.number };
  }
  throw new TypeError("MAIL C only accepts BIG C completion or merged Core pull-request events.");
}
export async function sendMailCNotification(event, progress, { apiKey, from = DEFAULT_FROM, to = DEFAULT_TO, fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey || typeof apiKey !== "string") throw new TypeError("MAIL_C_RESEND_API_KEY is required.");
  if (from !== DEFAULT_FROM || to !== DEFAULT_TO) throw new TypeError("MAIL C sender and recipient are fixed to the CRT owner address.");
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  const message = buildMailCMessage(event, progress, { from, to });
  const response = await fetchImpl(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": "mail-c-event-" + message.runId },
    body: JSON.stringify({ from: message.from, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
    signal: AbortSignal.timeout(20_000),
  });
  let payload = {};
  try { payload = await response.json(); } catch { /* response details are intentionally not logged */ }
  if (!response.ok) throw new Error("Resend rejected MAIL C notification (HTTP " + response.status + "). Check sender-domain verification and API-key permissions.");
  return { id: typeof payload.id === "string" ? payload.id : null, runId: message.runId };
}
export async function runMailC() {
  const eventPath = process.env.MAIL_C_EVENT_PATH;
  if (!eventPath) throw new Error("MAIL_C_EVENT_PATH is missing.");
  if (!process.env.MAIL_C_RESEND_API_KEY) {
    const note = "MAIL C skipped sending: MAIL_C_RESEND_API_KEY is not configured. No email was sent.\n";
    console.warn(note.trim());
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
    return { sent: false, reason: "missing_secret" };
  }
  const event = JSON.parse(await readFile(eventPath, "utf8"));
  const progress = await readProgress(process.env.MAIL_C_ARTIFACTS_DIR);
  const result = await sendMailCNotification(event, progress, { apiKey: process.env.MAIL_C_RESEND_API_KEY });
  const note = "MAIL C sent the feature progress report to alain@crt.rw (Resend message ID: " + (result.id ?? "not returned") + ").\n";
  console.log(note.trim());
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
  return { sent: true, ...result };
}
