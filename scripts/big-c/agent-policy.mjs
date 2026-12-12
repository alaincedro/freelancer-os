const MAX_FILES = 6;
const MAX_FILE_BYTES = 40_000;
const MAX_TOTAL_BYTES = 140_000;

export function isAllowedAgentPath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > 240) return false;
  if (path.startsWith("/") || path.includes("\\") || path.split("/").some((part) => part === ".." || part === ".")) return false;
  if (path.startsWith("docs/")) {
    if (["docs/AGENT_WORK_QUEUE.md", "docs/MASTER_EXECUTION_ROADMAP.md", "docs/PRODUCT_DECISION_LOG.md"].includes(path)) return false;
    if (/^docs\/(agents|security|legal|finance|commercial|research)(\/|$)/i.test(path)) return false;
    return /^docs\/(product|design|experience|guides|quality|accessibility)(\/|$)/i.test(path);
  }
  if (path === "app/src/styles.css") return true;
  if (path.startsWith("app/src/components/")) return true;
  if (path.startsWith("app/tests/")) return !/(auth|black|billing|payment|session|security)/i.test(path);
  return false;
}

export function validateProposal(proposal, expectedTaskId) {
  const errors = [];
  if (!proposal || typeof proposal !== "object" || Array.isArray(proposal)) return ["proposal must be an object"];
  if (proposal.task_id !== expectedTaskId) errors.push("task ID does not match assigned task");
  if (typeof proposal.title !== "string" || proposal.title.trim().length < 8 || proposal.title.length > 120) errors.push("invalid PR title");
  if (typeof proposal.summary !== "string" || proposal.summary.trim().length < 20 || proposal.summary.length > 3000) errors.push("invalid summary");
  if (!Array.isArray(proposal.files) || proposal.files.length < 1 || proposal.files.length > MAX_FILES) {
    errors.push("proposal must contain between 1 and " + MAX_FILES + " files");
    return errors;
  }

  const seen = new Set();
  let totalBytes = 0;
  for (const file of proposal.files) {
    if (!file || typeof file !== "object" || typeof file.path !== "string" || typeof file.content !== "string") {
      errors.push("each file requires a path and string content");
      continue;
    }
    if (!isAllowedAgentPath(file.path)) errors.push("path is outside the autonomous allowlist: " + file.path);
    if (seen.has(file.path)) errors.push("duplicate file path: " + file.path);
    seen.add(file.path);
    const bytes = Buffer.byteLength(file.content, "utf8");
    totalBytes += bytes;
    if (bytes > MAX_FILE_BYTES) errors.push("file exceeds size limit: " + file.path);
  }
  if (totalBytes > MAX_TOTAL_BYTES) errors.push("proposal exceeds total content limit");
  return errors;
}

export function isHumanGatedTask(text) {
  return /human[- ]led|human action|required owner action|owner approval|owner action required|authorized owner|legal reviewer|merchant approval|payout verification|customer interview|customer validation|customer discovery|customer research|real customer|recruit|observed workflow|user testing|user test|five[- ]user|usability testing|human testing|manual acceptance|browser acceptance|visual review|design review|accessibility review|accessibility testing|screen reader testing|keyboard testing|identity verification|external credential|production access|security acceptance|two[- ]account acceptance|valid session acceptance|cloudflare access|r2 provisioning|live payment|real transaction|destructive migration|data deletion|publish legal|privacy policy approval/i.test(text);
}
