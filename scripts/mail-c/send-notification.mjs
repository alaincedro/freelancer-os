import { readFile, readdir, appendFile } from "node:fs/promises";
import path from "node:path";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "CRT Core <alain@crt.rw>";
const DEFAULT_TO = "alain@crt.rw";

function safeText(value, max = 700) {
  return typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";
}
function safeRunUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.hostname === "github.com" && /^\\/[^/]+\\/[^/]+\\/actions\\/runs\\/\\d+$/.test(url.pathname)) return url.toString();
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
export function buildMailCMessage(event, progress = { plan: null, published: [] }, { from = DEFAULT_FROM, to = DEFAULT_TO } = {}) {
  const run = event?.workflow_run;
  if (!run || run.name !== "BIG C Autonomous Task Runner") throw new TypeError("MAIL C only accepts completed BIG C Autonomous Task Runner events.");
  const conclusion = safeText(run.conclusion, 40) || "unknown";
  const runNumber = Number.isInteger(run.run_number) ? run.run_number : "unknown";
  const url = safeRunUrl(run.html_url);
  const published = Array.isArray(progress.published) ? progress.published : [];
  const planned = Array.isArray(progress.plan?.tasks) ? progress.plan.tasks : [];
  const skipped = Array.isArray(progress.plan?.skipped_human_tasks) ? progress.plan.skipped_human_tasks : [];
  const publishedIds = new Set(published.map((item) => item.task_id));
  const submitted = published.length;
  const pending = planned.filter((item) => !publishedIds.has(item.task_id));
  const subject = submitted
    ? "[Core] Platform progress: " + submitted + (submitted === 1 ? " feature" : " features") + " submitted for review"
    : "[Core] Platform work update: " + (conclusion === "success" ? "no feature completed in this run" : "execution needs attention");

  const lines = ["CORE PLATFORM — WORK UPDATE", ""];
  if (submitted) {
    lines.push("Progress made: " + submitted + (submitted === 1 ? " feature was" : " features were") + " implemented and submitted for review.");
    lines.push("These changes are not live yet. They still need review, passing Core CI and approval to merge.");
    for (const item of published) {
      lines.push("", item.title, "Status: Implemented; review pending.");
      if (item.summary) lines.push("Progress: " + safeText(item.summary, 1000));
      lines.push("Review: " + safeRunUrl(item.pr_url));
    }
  } else if (pending.length) {
    lines.push("No feature was submitted for review in this run.");
    for (const item of pending) lines.push("", safeText(item.title, 160) || "Platform improvement", "Status: Work was selected but no review-ready change was published.");
  } else if (conclusion === "success") {
    lines.push("No platform feature was completed or submitted for review in this run.");
    lines.push("BIG C checked the available work and did not find a task it could safely complete without human input or an approval.");
  } else {
    lines.push("No completed feature is confirmed for this run. The automated execution did not finish successfully.");
  }
  if (skipped.length) {
    lines.push("", "HUMAN ACTIONS STILL NEEDED");
    for (const item of skipped.slice(0, 8)) {
      const task = safeText(item.queue_evidence, 240);
      const reason = safeText(item.reason, 300);
      if (task) lines.push("- " + task + (reason ? " — " + reason : ""));
    }
  }
  lines.push("", "Execution result: " + conclusion.toUpperCase(), "Run details: " + url);
  lines.push("", "This report describes feature progress, not code changes. A feature is only complete after its review is approved, merged and its acceptance checks are verified.");
  const text = lines.join("\n");
  const html = "<h2>Core platform — work update</h2>" + lines.slice(2).map((line) => {
    if (!line) return "";
    if (line === "HUMAN ACTIONS STILL NEEDED") return "<h3>Human actions still needed</h3>";
    if (line.startsWith("Review: ")) { const link = safeRunUrl(line.slice(8)); return "<p><a href=\"" + escapeHtml(link) + "\">Review feature progress</a></p>"; }
    if (line.startsWith("Run details: ")) { const link = safeRunUrl(line.slice(13)); return "<p><a href=\"" + escapeHtml(link) + "\">Open execution details</a></p>"; }
    return "<p>" + escapeHtml(line) + "</p>";
  }).join("");
  return { from, to, subject, text, html, runId: Number.isInteger(run.id) ? run.id : "unknown" };
}
export async function sendMailCNotification(event, progress, { apiKey, from = DEFAULT_FROM, to = DEFAULT_TO, fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey || typeof apiKey !== "string") throw new TypeError("MAIL_C_RESEND_API_KEY is required.");
  if (from !== DEFAULT_FROM || to !== DEFAULT_TO) throw new TypeError("MAIL C sender and recipient are fixed to the CRT owner address.");
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  const message = buildMailCMessage(event, progress, { from, to });
  const response = await fetchImpl(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": "mail-c-big-c-run-" + message.runId },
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
    const note = "MAIL C skipped sending: MAIL_C_RESEND_API_KEY is not configured. No email was sent.\\n";
    console.warn(note.trim());
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
    return { sent: false, reason: "missing_secret" };
  }
  const event = JSON.parse(await readFile(eventPath, "utf8"));
  const progress = await readProgress(process.env.MAIL_C_ARTIFACTS_DIR);
  const result = await sendMailCNotification(event, progress, { apiKey: process.env.MAIL_C_RESEND_API_KEY });
  const note = "MAIL C sent the feature progress report to alain@crt.rw (Resend message ID: " + (result.id ?? "not returned") + ").\\n";
  console.log(note.trim());
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
  return { sent: true, ...result };
}
