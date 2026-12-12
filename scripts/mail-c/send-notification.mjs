import { readFile, appendFile } from "node:fs/promises";
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "CRT Core <alain@crt.rw>";
const DEFAULT_TO = "alain@crt.rw";
function safeText(value, max = 500) {
  return typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";
}
function safeRunUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.hostname === "github.com" && /^\/[^/]+\/[^/]+\/actions\/runs\/\d+$/.test(url.pathname)) return url.toString();
  } catch { /* use the fixed repository Actions page */ }
  return "https://github.com/alaincedro/core/actions";
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
export function buildMailCMessage(event, { from = DEFAULT_FROM, to = DEFAULT_TO } = {}) {
  const run = event?.workflow_run;
  if (!run || run.name !== "BIG C Autonomous Task Runner") throw new TypeError("MAIL C only accepts completed BIG C Autonomous Task Runner events.");
  const conclusion = safeText(run.conclusion, 40) || "unknown";
  const runNumber = Number.isInteger(run.run_number) ? run.run_number : "unknown";
  const runId = Number.isInteger(run.id) ? run.id : "unknown";
  const branch = safeText(run.head_branch, 120) || "unknown";
  const sha = safeText(run.head_sha, 40);
  const url = safeRunUrl(run.html_url);
  const subject = "[Core] BIG C run #" + runNumber + " — " + conclusion.toUpperCase();
  const lines = ["BIG C execution completed.", "", "Result: " + conclusion.toUpperCase(), "Run: #" + runNumber + " (ID " + runId + ")", "Branch: " + branch, ...(sha ? ["Commit: " + sha] : []), "Details: " + url, "", "This is an automated status notification from MAIL C. Review the run before treating proposed work as approved or deployed."];
  const text = lines.join("\n");
  const html = "<h2>BIG C execution completed</h2><p><strong>Result:</strong> " + escapeHtml(conclusion.toUpperCase()) +
    "</p><ul><li><strong>Run:</strong> #" + runNumber + " (ID " + runId + ")</li><li><strong>Branch:</strong> " +
    escapeHtml(branch) + "</li>" + (sha ? "<li><strong>Commit:</strong> " + escapeHtml(sha) + "</li>" : "") +
    "</ul><p><a href=\"" + escapeHtml(url) + "\">Open GitHub Actions run</a></p><p>This is an automated status notification. Review proposed work before treating it as approved or deployed.</p>";
  return { from, to, subject, text, html, runId };
}
export async function sendMailCNotification(event, { apiKey, from = DEFAULT_FROM, to = DEFAULT_TO, fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey || typeof apiKey !== "string") throw new TypeError("MAIL_C_RESEND_API_KEY is required.");
  if (from !== DEFAULT_FROM || to !== DEFAULT_TO) throw new TypeError("MAIL C sender and recipient are fixed to the CRT owner address.");
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  const message = buildMailCMessage(event, { from, to });
  const response = await fetchImpl(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": "mail-c-big-c-run-" + message.runId },
    body: JSON.stringify({ from: message.from, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
    signal: AbortSignal.timeout(20_000),
  });
  let payload = {};
  try { payload = await response.json(); } catch { /* response details are intentionally not logged */ }
  if (!response.ok) throw new Error("Resend rejected MAIL C notification (HTTP " + response.status + "). Check the sender-domain verification and API-key permissions.");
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
  const result = await sendMailCNotification(event, { apiKey: process.env.MAIL_C_RESEND_API_KEY });
  const note = "MAIL C sent the BIG C run notification to alain@crt.rw (Resend message ID: " + (result.id ?? "not returned") + ").\n";
  console.log(note.trim());
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
  return { sent: true, ...result };
}
