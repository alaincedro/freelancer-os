import { createFileRoute } from "@tanstack/react-router";
import { currentBlackUser, currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";

const EVENT_TYPES = new Set([
  "progress_saved",
  "step_completed",
  "recommendation_approved",
  "recommendation_rejected",
  "recommendation_deferred",
]);

const QUESTION_OPTIONS: Record<string, Record<string, string[]>> = {
  personal: {
    role: ["owner", "operations", "sales", "delivery", "finance", "team"],
    goal: ["customers", "delivery", "profit", "team", "commerce"],
    startingPoint: ["new", "existing", "moving"],
    customerFocus: ["followup", "qualification", "history", "skipped"],
    deliveryFocus: ["planning", "ownership", "progress", "skipped"],
    profitFocus: ["pricing", "costs", "time", "skipped"],
    teamFocus: ["assignments", "access", "visibility", "skipped"],
    commerceFocus: ["catalogue", "orders", "fulfilment", "skipped"],
    migrationScale: ["small", "medium", "large", "skipped"],
  },
  platform: {
    focus: ["organizations", "activation", "workflows", "readiness"],
    rollout: ["pilot", "staged", "broad"],
    priority: ["trust", "simplicity", "speed", "consistency"],
    organizationModel: ["single", "multiple", "external", "skipped"],
    activationAudience: ["new", "existing", "both", "skipped"],
    workflowFocus: ["customer", "delivery", "commerce", "skipped"],
    readinessArea: ["access", "data", "operations", "skipped"],
  },
};

const OPTIONAL_QUESTIONS: Record<string, Set<string>> = {
  personal: new Set(["customerFocus", "deliveryFocus", "profitFocus", "teamFocus", "commerceFocus", "migrationScale"]),
  platform: new Set(["organizationModel", "activationAudience", "workflowFocus", "readinessArea"]),
};

function questionIdsFor(scope: "personal" | "platform", answers: Record<string, string>) {
  const ids = scope === "platform" ? ["focus", "rollout", "priority"] : ["role", "goal", "startingPoint"];
  if (scope === "platform") {
    const followUp: Record<string, string> = {
      organizations: "organizationModel",
      activation: "activationAudience",
      workflows: "workflowFocus",
      readiness: "readinessArea",
    };
    if (followUp[answers.focus]) ids.push(followUp[answers.focus]);
  } else {
    const followUp: Record<string, string> = {
      customers: "customerFocus",
      delivery: "deliveryFocus",
      profit: "profitFocus",
      team: "teamFocus",
      commerce: "commerceFocus",
    };
    if (followUp[answers.goal]) ids.push(followUp[answers.goal]);
    if (answers.startingPoint === "moving") ids.push("migrationScale");
  }
  return ids;
}

const PERSONAL_RECOMMENDATIONS = new Set([
  "customer_workflow", "delivery_workflow", "project_economics",
  "team_workspace", "commerce_workflow", "migration_review", "workspace_basics",
]);
const PLATFORM_RECOMMENDATIONS = new Set([
  "role_boundaries", "guided_rollout", "workflow_readiness",
]);

function validObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function recommendationKeys(scope: "personal" | "platform", answers: Record<string, string>) {
  if (scope === "platform") return [...PLATFORM_RECOMMENDATIONS];
  const keys: string[] = [];
  if (answers.goal === "customers" || answers.role === "sales" || answers.role === "owner" || answers.role === "operations") keys.push("customer_workflow");
  if (answers.goal === "delivery" || answers.role === "delivery" || answers.role === "operations") keys.push("delivery_workflow");
  if (answers.goal === "profit" || answers.role === "finance" || answers.role === "owner") keys.push("project_economics");
  if (answers.goal === "team" || answers.role === "team") keys.push("team_workspace");
  if (answers.goal === "commerce") keys.push("commerce_workflow");
  if (answers.startingPoint === "moving") keys.push("migration_review");
  if (!keys.length) keys.push("workspace_basics");
  return keys;
}

function validProgressState(value: unknown, scope: "personal" | "platform"): value is {
  answers: Record<string, string>; decisions: Record<string, "approved" | "rejected" | "deferred">; step: number;
} {
  if (!validObject(value) || !validObject(value.answers) || !validObject(value.decisions)) return false;
  const questionOptions = QUESTION_OPTIONS[scope];
  const answerEntries = Object.entries(value.answers);
  if (answerEntries.length > Object.keys(questionOptions).length ||
      !answerEntries.every(([key, answer]) => !!questionOptions[key] && typeof answer === "string" && questionOptions[key].includes(answer) &&
        (answer !== "skipped" || OPTIONAL_QUESTIONS[scope].has(key)))) return false;
  const answers = value.answers as Record<string, string>;
  const questionIds = questionIdsFor(scope, answers);
  if (answerEntries.some(([key]) => !questionIds.includes(key))) return false;
  const questionCount = questionIds.length;
  if (!Number.isInteger(value.step) || Number(value.step) < 0 || Number(value.step) > questionCount) return false;
  if (!questionIds.slice(0, Number(value.step)).every((key) => typeof answers[key] === "string")) return false;
  const validKeys = new Set(recommendationKeys(scope, answers));
  const decisions = Object.entries(value.decisions);
  if (decisions.length > validKeys.size ||
      !decisions.every(([key, decision]) => validKeys.has(key) && ["approved", "rejected", "deferred"].includes(String(decision)))) return false;
  if (decisions.length > 0 && Number(value.step) !== questionCount) return false;
  return Object.keys(value).every((key) => ["answers", "decisions", "step"].includes(key));
}

function deriveStatus(state: { answers: Record<string, string>; decisions: Record<string, string>; step: number }, scope: "personal" | "platform") {
  const questionCount = questionIdsFor(scope, state.answers).length;
  const keys = recommendationKeys(scope, state.answers);
  return state.step === questionCount && keys.every((key) => !!state.decisions[key]) ? "completed" : "in_progress";
}

function deriveEvent(
  previous: { answers: Record<string, string>; decisions: Record<string, string>; step: number } | null,
  next: { answers: Record<string, string>; decisions: Record<string, string>; step: number },
  requestedType: string,
  requestedKey: unknown,
  scope: "personal" | "platform",
) {
  const previousAnswers = previous?.answers ?? {};
  const previousDecisions = previous?.decisions ?? {};
  const answersChanged = JSON.stringify(previousAnswers) !== JSON.stringify(next.answers);
  const decisionsChanged = JSON.stringify(previousDecisions) !== JSON.stringify(next.decisions);
  const decisionsReset = decisionsChanged && Object.keys(next.decisions).length === 0 && (answersChanged || next.step < (previous?.step ?? 0));
  if ((requestedType === "progress_saved" || requestedType === "step_completed") && !requestedKey &&
      (!decisionsChanged || decisionsReset)) {
    const isSequentialStep = requestedType === "step_completed" &&
      next.step === (previous?.step ?? 0) + 1 &&
      Object.keys(next.answers).length === Object.keys(previousAnswers).length + 1 &&
      Object.entries(previousAnswers).every(([key, value]) => next.answers[key] === value);
    return {
      type: isSequentialStep ? "step_completed" : "progress_saved",
      key: null,
      payload: JSON.stringify({ step: next.step, decisionsReset }),
    };
  }
  if (requestedType.startsWith("recommendation_") && typeof requestedKey === "string" &&
      recommendationKeys(scope, next.answers).includes(requestedKey) &&
      !answersChanged && next.step === previous?.step) {
    const keys = new Set([...Object.keys(previousDecisions), ...Object.keys(next.decisions)]);
    const changed = [...keys].filter((key) => previousDecisions[key] !== next.decisions[key]);
    const decision = next.decisions[requestedKey];
    const expectedType = decision === "approved" ? "recommendation_approved" :
      decision === "rejected" ? "recommendation_rejected" :
      decision === "deferred" ? "recommendation_deferred" : "";
    if (changed.length === 1 && changed[0] === requestedKey && requestedType === expectedType) {
      return { type: expectedType, key: requestedKey, payload: JSON.stringify({ decision, step: next.step }) };
    }
  }
  return null;
}

function recordCount(data: Record<string, unknown>, key: string) {
  const value = data[key];
  return Array.isArray(value) ? value.length : 0;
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
          const scope = body?.scope === "platform" ? "platform" : "personal";
          if (!body || !validProgressState(body.state, scope)) {
            return json({ error: "Invalid Guided Setup answers or decisions." }, 400);
          }
          if (!Object.prototype.hasOwnProperty.call(body, "expectedVersion")) {
            return json({ error: "Progress version is required. Reload and try again." }, 428);
          }
          const expectedVersion = body.expectedVersion;
          if (expectedVersion !== null && (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "Invalid progress version." }, 400);
          }
          if (typeof body.eventType !== "string" || !EVENT_TYPES.has(body.eventType)) {
            return json({ error: "A valid setup progress event is required." }, 400);
          }
          const serialized = JSON.stringify(body.state);
          if (serialized.length > 20_000) return json({ error: "Guided Setup progress is too large." }, 413);
          const status = deriveStatus(body.state, scope);
          const database = db();
          let actorId = "";
          let organizationId: string | null = null;
          let previousState: { answers: Record<string, string>; decisions: Record<string, string>; step: number } | null = null;
          let updateStatement: ReturnType<typeof database.prepare>;

          if (scope === "platform") {
            const user = await currentBlackUser(request);
            if (!user || user.email_verified !== 1) return json({ error: "Not found." }, 404);
            actorId = user.id;
            const row = await database.prepare(
              "SELECT state_json AS state,version FROM platform_guided_setup WHERE owner_user_id=?",
            ).bind(actorId).first<{ state: string; version: number }>();
            if (expectedVersion === null ? !!row : !row || row.version !== expectedVersion) {
              return json({ error: "Guided Setup changed elsewhere. Reload the latest progress before saving." }, 409);
            }
            if (row) previousState = JSON.parse(row.state);
            updateStatement = expectedVersion === null
              ? database.prepare(
                  "INSERT INTO platform_guided_setup (owner_user_id,state_json,status,version,updated_at) VALUES (?,?,?,1,datetime('now')) ON CONFLICT(owner_user_id) DO NOTHING",
                ).bind(actorId, serialized, status)
              : database.prepare(
                  "UPDATE platform_guided_setup SET state_json=?,status=?,version=version+1,updated_at=datetime('now') WHERE owner_user_id=? AND version=?",
                ).bind(serialized, status, actorId, expectedVersion);
          } else {
            const user = await currentUser(request);
            if (!user) return json({ error: "Sign in required." }, 401);
            actorId = user.id;
            organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            if (!organizationId || organizationId.length > 128) return json({ error: "Choose a workspace." }, 400);
            const membership = await database.prepare(
              "SELECT 1 AS allowed FROM organization_memberships WHERE organization_id=? AND user_id=?",
            ).bind(organizationId, actorId).first<{ allowed: number }>();
            if (!membership) return json({ error: "You do not have access to this workspace." }, 403);
            const row = await database.prepare(
              "SELECT state_json AS state,version FROM personal_guided_setup WHERE user_id=? AND organization_id=?",
            ).bind(actorId, organizationId).first<{ state: string; version: number }>();
            if (expectedVersion === null ? !!row : !row || row.version !== expectedVersion) {
              return json({ error: "Guided Setup changed elsewhere. Reload the latest progress before saving." }, 409);
            }
            if (row) previousState = JSON.parse(row.state);
            updateStatement = expectedVersion === null
              ? database.prepare(
                  "INSERT INTO personal_guided_setup (user_id,organization_id,state_json,status,version,updated_at) VALUES (?,?,?,?,1,datetime('now')) ON CONFLICT(user_id,organization_id) DO NOTHING",
                ).bind(actorId, organizationId, serialized, status)
              : database.prepare(
                  "UPDATE personal_guided_setup SET state_json=?,status=?,version=version+1,updated_at=datetime('now') WHERE user_id=? AND organization_id=? AND version=?",
                ).bind(serialized, status, actorId, organizationId, expectedVersion);
          }

          const event = deriveEvent(previousState, body.state, body.eventType, body.recommendationKey, scope);
          if (!event) return json({ error: "The requested event does not match the progress change. Reload and try again." }, 400);

          const eventStatement = database.prepare(
            "INSERT INTO guided_setup_events (id,scope,actor_user_id,organization_id,event_type,recommendation_key,payload_json) SELECT ?,?,?,?,?,?,? WHERE changes() > 0",
          ).bind(crypto.randomUUID(), scope, actorId, organizationId, event.type, event.key, event.payload);
          const results = await database.batch([updateStatement, eventStatement]);
          const changed = Number(results[0]?.meta?.changes ?? 0);
          if (changed !== 1) return json({ error: "Guided Setup changed elsewhere. Reload the latest progress before saving." }, 409);

          const version = expectedVersion === null ? 1 : expectedVersion + 1;
          const saved = scope === "platform"
            ? await database.prepare("SELECT updated_at AS updatedAt FROM platform_guided_setup WHERE owner_user_id=?").bind(actorId).first<{ updatedAt: string }>()
            : await database.prepare("SELECT updated_at AS updatedAt FROM personal_guided_setup WHERE user_id=? AND organization_id=?").bind(actorId, organizationId).first<{ updatedAt: string }>();
          return json({ ok: true, scope, version, updatedAt: saved?.updatedAt ?? new Date().toISOString() });
        } catch (error) {
          console.error("Guided Setup progress could not be saved", error);
          return json({ error: "Guided Setup progress could not be saved." }, 503);
        }
      },
    },
  },
});
