import { createFileRoute } from "@tanstack/react-router";
import { currentBlackUser, currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";

const STATUSES = new Set(["not_started", "in_progress", "completed", "blocked"]);
const EVENT_TYPES = new Set([
  "progress_saved",
  "step_completed",
  "assessment_completed",
  "recommendation_approved",
  "recommendation_rejected",
  "recommendation_deferred",
]);

function recordCount(data: Record<string, unknown>, key: string) {
  const value = data[key];
  return Array.isArray(value) ? value.length : 0;
}

function validObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function validProgressState(value: unknown): value is Record<string, unknown> {
  if (!validObject(value) || !validObject(value.answers) || !validObject(value.decisions)) return false;
  if (!Number.isInteger(value.step) || Number(value.step) < 0 || Number(value.step) > 10) return false;
  const answers = Object.entries(value.answers);
  const decisions = Object.entries(value.decisions);
  return answers.length <= 10 &&
    answers.every(([key, answer]) => /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(key) && typeof answer === "string" && answer.length <= 100) &&
    decisions.length <= 20 &&
    decisions.every(([key, decision]) => /^[a-zA-Z][a-zA-Z0-9_]{0,79}$/.test(key) && ["approved", "rejected", "deferred"].includes(String(decision))) &&
    Object.keys(value).every((key) => ["answers", "decisions", "step"].includes(key));
}

export const Route = createFileRoute("/api/guided-setup")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const params = new URL(request.url).searchParams;
          const scope = params.get("scope") === "platform" ? "platform" : "personal";
          const database = db();

          if (scope === "platform") {
            const user = await currentBlackUser(request);
            if (!user || user.email_verified !== 1) return json({ error: "Not found." }, 404);
            const row = await database
              .prepare("SELECT state_json AS state,status,version,updated_at AS updatedAt FROM platform_guided_setup WHERE owner_user_id=?")
              .bind(user.id)
              .first<{ state: string; status: string; version: number; updatedAt: string }>();
            const [accounts, organizations] = await Promise.all([
              database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{ count: number }>(),
              database.prepare("SELECT COUNT(*) AS count FROM organizations").first<{ count: number }>(),
            ]);
            const events = await database.prepare(
              "SELECT event_type AS eventType,recommendation_key AS recommendationKey,created_at AS createdAt FROM guided_setup_events WHERE scope='platform' AND actor_user_id=? ORDER BY created_at DESC,id DESC LIMIT 10",
            ).bind(user.id).all<{ eventType: string; recommendationKey: string | null; createdAt: string }>();
            return json({
              scope,
              progress: row ? { ...row, state: JSON.parse(row.state) } : null,
              assessment: {
                accounts: accounts?.count ?? 0,
                organizations: organizations?.count ?? 0,
              },
              events: events.results ?? [],
            });
          }

          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const organizationId = params.get("organizationId") || "";
          if (!organizationId || organizationId.length > 128) return json({ error: "Choose a workspace." }, 400);
          const membership = await database
            .prepare("SELECT 1 AS allowed FROM organization_memberships WHERE organization_id=? AND user_id=?")
            .bind(organizationId, user.id)
            .first<{ allowed: number }>();
          if (!membership) return json({ error: "You do not have access to this workspace." }, 403);
          const row = await database
            .prepare("SELECT state_json AS state,status,version,updated_at AS updatedAt FROM personal_guided_setup WHERE user_id=? AND organization_id=?")
            .bind(user.id, organizationId)
            .first<{ state: string; status: string; version: number; updatedAt: string }>();
          const workspace = await database
            .prepare("SELECT data_json FROM organization_workspaces WHERE organization_id=?")
            .bind(organizationId)
            .first<{ data_json: string }>();
          let workspaceData: Record<string, unknown> = {};
          if (workspace?.data_json) {
            const parsed: unknown = JSON.parse(workspace.data_json);
            if (validObject(parsed)) workspaceData = parsed;
          }
          const events = await database.prepare(
            "SELECT event_type AS eventType,recommendation_key AS recommendationKey,created_at AS createdAt FROM guided_setup_events WHERE scope='personal' AND actor_user_id=? AND organization_id=? ORDER BY created_at DESC,id DESC LIMIT 10",
          ).bind(user.id, organizationId).all<{ eventType: string; recommendationKey: string | null; createdAt: string }>();
          return json({
            scope,
            progress: row ? { ...row, state: JSON.parse(row.state) } : null,
            assessment: {
              clients: recordCount(workspaceData, "clients"),
              leads: recordCount(workspaceData, "leads"),
              projects: recordCount(workspaceData, "projects"),
              tasks: recordCount(workspaceData, "tasks"),
              proposals: recordCount(workspaceData, "savedProposals"),
              expenses: recordCount(workspaceData, "expenses"),
              products: recordCount(workspaceData, "digitalProducts"),
            },
            events: events.results ?? [],
          });
        } catch (error) {
          console.error("Guided Setup progress could not be read", error);
          return json({ error: "Guided Setup is temporarily unavailable." }, 503);
        }
      },

      PUT: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const body = await readJson(request, 30_000);
          if (!body || !validProgressState(body.state) || !STATUSES.has(String(body.status))) {
            return json({ error: "Invalid Guided Setup progress." }, 400);
          }
          const serialized = JSON.stringify(body.state);
          if (serialized.length > 20_000) return json({ error: "Guided Setup progress is too large." }, 413);
          if (!Object.prototype.hasOwnProperty.call(body, "expectedVersion")) {
            return json({ error: "Progress version is required. Reload and try again." }, 428);
          }
          const expectedVersion = body.expectedVersion;
          if (expectedVersion !== null && (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "Invalid progress version." }, 400);
          }
          if (typeof body.eventType !== "string" || !EVENT_TYPES.has(body.eventType)) {
            return json({ error: "A valid setup decision event is required." }, 400);
          }
          const eventType = body.eventType;
          const recommendationKey = typeof body.recommendationKey === "string"
            ? body.recommendationKey.trim().slice(0, 100)
            : null;
          const eventPayload = validObject(body.eventPayload) ? JSON.stringify(body.eventPayload) : "{}";
          if (eventPayload.length > 4_000) return json({ error: "Decision details are too large." }, 413);

          const scope = body.scope === "platform" ? "platform" : "personal";
          const database = db();
          let actorId = "";
          let organizationId: string | null = null;
          let saved: { version: number; updatedAt: string } | null = null;

          if (scope === "platform") {
            const user = await currentBlackUser(request);
            if (!user || user.email_verified !== 1) return json({ error: "Not found." }, 404);
            actorId = user.id;
            saved = expectedVersion === null
              ? await database.prepare(
                  "INSERT INTO platform_guided_setup (owner_user_id,state_json,status,version,updated_at) VALUES (?,?,?,1,datetime('now')) ON CONFLICT(owner_user_id) DO NOTHING RETURNING version,updated_at AS updatedAt",
                ).bind(actorId, serialized, body.status).first<{ version: number; updatedAt: string }>()
              : await database.prepare(
                  "UPDATE platform_guided_setup SET state_json=?,status=?,version=version+1,updated_at=datetime('now') WHERE owner_user_id=? AND version=? RETURNING version,updated_at AS updatedAt",
                ).bind(serialized, body.status, actorId, expectedVersion).first<{ version: number; updatedAt: string }>();
          } else {
            const user = await currentUser(request);
            if (!user) return json({ error: "Sign in required." }, 401);
            actorId = user.id;
            organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            if (!organizationId || organizationId.length > 128) return json({ error: "Choose a workspace." }, 400);
            const membership = await database
              .prepare("SELECT 1 AS allowed FROM organization_memberships WHERE organization_id=? AND user_id=?")
              .bind(organizationId, actorId)
              .first<{ allowed: number }>();
            if (!membership) return json({ error: "You do not have access to this workspace." }, 403);
            saved = expectedVersion === null
              ? await database.prepare(
                  "INSERT INTO personal_guided_setup (user_id,organization_id,state_json,status,version,updated_at) VALUES (?,?,?,?,1,datetime('now')) ON CONFLICT(user_id,organization_id) DO NOTHING RETURNING version,updated_at AS updatedAt",
                ).bind(actorId, organizationId, serialized, body.status).first<{ version: number; updatedAt: string }>()
              : await database.prepare(
                  "UPDATE personal_guided_setup SET state_json=?,status=?,version=version+1,updated_at=datetime('now') WHERE user_id=? AND organization_id=? AND version=? RETURNING version,updated_at AS updatedAt",
                ).bind(serialized, body.status, actorId, organizationId, expectedVersion).first<{ version: number; updatedAt: string }>();
          }

          if (!saved) return json({ error: "Guided Setup changed elsewhere. Reload the latest progress before saving." }, 409);

          {
            await database.prepare(
              "INSERT INTO guided_setup_events (id,scope,actor_user_id,organization_id,event_type,recommendation_key,payload_json) VALUES (?,?,?,?,?,?,?)",
            ).bind(crypto.randomUUID(), scope, actorId, organizationId, eventType, recommendationKey, eventPayload).run();
          }

          return json({ ok: true, scope, version: saved.version, updatedAt: saved.updatedAt });
        } catch (error) {
          console.error("Guided Setup progress could not be saved", error);
          return json({ error: "Guided Setup progress could not be saved." }, 503);
        }
      },
    },
  },
});
