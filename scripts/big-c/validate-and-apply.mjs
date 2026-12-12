import { readFile, writeFile, appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { validateProposal } from "./agent-policy.mjs";

const taskId = process.env.BIG_C_TASK_ID;
const proposal = JSON.parse(await readFile("proposal.json", "utf8"));
const errors = validateProposal(proposal, taskId);
if (errors.length) throw new Error("Proposal validation failed: " + errors.join("; "));

for (const file of proposal.files) {
  await mkdir(dirname(file.path), { recursive: true });
  await writeFile(file.path, file.content, "utf8");
}
const changed = proposal.files.map((file) => file.path);
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, "changed_files=" + JSON.stringify(changed) + "\n");
  await appendFile(process.env.GITHUB_OUTPUT, "has_app_changes=" + (changed.some((path) => path.startsWith("app/")) ? "true" : "false") + "\n");
}
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, "Validated task: " + taskId + "\n\nChanged files:\n" + changed.map((path) => "- " + path).join("\n") + "\n");
}
console.log("Proposal paths validated and written to the isolated test workspace:", changed.join(", "));
