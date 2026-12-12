export function isEligibleQueueEvidence(evidence, queue) {
  if (typeof evidence !== "string" || evidence.length < 12 || typeof queue !== "string" || !queue.includes(evidence)) return false;
  const row = queue.split(/\r?\n/).find((line) => line.includes(evidence));
  if (!row || !/\b(open|not started|not yet started|in progress|pending)\b/i.test(row)) return false;
  if (/\bPR\s*#?\d+\b/i.test(row)) return false;
  return true;
}
