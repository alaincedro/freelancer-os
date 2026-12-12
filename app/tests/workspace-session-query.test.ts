import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workspaceRoute = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
const accounts = readFileSync(new URL("../src/lib/accounts.server.ts", import.meta.url), "utf8");

const getHandler = workspaceRoute.slice(
  workspaceRoute.indexOf("GET: async"),
  workspaceRoute.indexOf("PUT: async"),
);

test("workspace GET joins verified session and personal workspace in one D1 query", () => {
  assert.match(getHandler, /JOIN users u ON u\.id=s\.user_id/);
  assert.match(getHandler, /LEFT JOIN workspaces w ON w\.user_id=u\.id/);
  assert.match(getHandler, /u\.email_verified=1/);
  assert.match(getHandler, /s\.expires_at>\?/);
  assert.doesNotMatch(getHandler, /currentUser\(/);
});

test("team workspace GET joins session, membership and workspace in one D1 query", () => {
  assert.match(getHandler, /LEFT JOIN organization_memberships m/);
  assert.match(getHandler, /LEFT JOIN organization_workspaces w ON w\.organization_id=m\.organization_id/);
  assert.match(getHandler, /member_user_id/);
  assert.match(getHandler, /You do not have access to this organization/);
});

test("workspace GET preserves the existing session cookie parser", () => {
  assert.match(accounts, /export function sessionToken\(request: Request\)/);
  assert.match(accounts, /return readSessionCookie\\(request\\)/);
});
