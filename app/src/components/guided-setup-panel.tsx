import { useEffect, useMemo, useState } from "react";

type Scope = "personal" | "platform";
type Decision = "approved" | "rejected" | "deferred";
type ProgressState = {
  answers: Record<string, string>;
  decisions: Record<string, Decision>;
  step: number;
};
type Question = { id: string; title: string; help: string; optional?: boolean; options: { value: string; label: string }[] };
type Recommendation = { key: string; title: string; reason: string; impact: string; target: string; targetLabel: string };
type SetupEvent = { eventType: string; recommendationKey: string | null; createdAt: string };

const personalQuestions: Question[] = [
  {
    id: "role",
    title: "What best describes your role?",
    help: "This helps CORE prioritise the parts of the workspace relevant to your responsibilities.",
    options: [
      { value: "owner", label: "Business owner or founder" },
      { value: "operations", label: "Operations or project manager" },
      { value: "sales", label: "Sales or customer relationships" },
      { value: "delivery", label: "Project delivery or creative work" },
      { value: "finance", label: "Finance or administration" },
      { value: "team", label: "Team member" },
    ],
  },
  {
    id: "goal",
    title: "What do you most want CORE to help you manage?",
    help: "Choose the outcome that would make the biggest difference to your work.",
    options: [
      { value: "customers", label: "Leads, clients and customer follow-up" },
      { value: "delivery", label: "Projects, tasks and delivery" },
      { value: "profit", label: "Pricing, time, costs and project profit" },
      { value: "team", label: "Team coordination and shared work" },
      { value: "commerce", label: "Products, orders and fulfilment" },
    ],
  },
  {
    id: "startingPoint",
    title: "What best describes your current setup?",
    help: "This helps avoid recommending a repeat setup that is already working.",
    options: [
      { value: "new", label: "I am setting up a new workspace" },
      { value: "existing", label: "I already manage work in CORE" },
      { value: "moving", label: "I am moving work from another tool" },
    ],
  },
];

const platformQuestions: Question[] = [
  {
    id: "focus",
    title: "What should platform setup prioritise first?",
    help: "Choose the area with the greatest operational impact.",
    options: [
      { value: "organizations", label: "Organizations, roles and access" },
      { value: "activation", label: "First-time user activation" },
      { value: "workflows", label: "Connected customer-to-delivery workflows" },
      { value: "readiness", label: "Platform readiness and operational controls" },
    ],
  },
  {
    id: "rollout",
    title: "How should changes be introduced?",
    help: "Recommendations will respect existing permissions and approval gates.",
    options: [
      { value: "pilot", label: "Pilot with a small group first" },
      { value: "staged", label: "Roll out in stages by organization" },
      { value: "broad", label: "Prepare a platform-wide rollout plan" },
    ],
  },
  {
    id: "priority",
    title: "What is the most important constraint?",
    help: "This helps CORE avoid recommendations that create unnecessary risk.",
    options: [
      { value: "trust", label: "Security, permissions and trust" },
      { value: "simplicity", label: "Keep setup simple for users" },
      { value: "speed", label: "Reach first value quickly" },
      { value: "consistency", label: "Consistent workflows across organizations" },
    ],
  },
];

function buildQuestions(scope: Scope, answers: Record<string, string>, assessment: Record<string, number> = {}): Question[] {
  const base = scope === "platform" ? platformQuestions : personalQuestions;
  const followUps: Question[] = [];
  if (scope === "platform") {
    const platformFollowUps: Record<string, Question> = {
      organizations: { id: "organizationModel", title: (assessment.organizations || 0) > 1 ? "How should the existing organizations be managed?" : "How are organizations expected to use CORE?", help: "This follow-up appears because organization structure is your first priority.", optional: true, options: [{ value: "single", label: "One main organization" }, { value: "multiple", label: "Several separate organizations" }, { value: "external", label: "Organizations with external collaborators" }] },
      activation: { id: "activationAudience", title: "Who should the first activation journey serve?", help: "This helps keep onboarding focused on the users who need it first.", optional: true, options: [{ value: "new", label: "New users" }, { value: "existing", label: "Existing users" }, { value: "both", label: "Both new and existing users" }] },
      workflows: { id: "workflowFocus", title: "Which connected workflow needs the most attention?", help: "Choose the workflow that would create the most value to validate first.", optional: true, options: [{ value: "customer", label: "Lead to client" }, { value: "delivery", label: "Project to delivery" }, { value: "commerce", label: "Product to order fulfilment" }] },
      readiness: { id: "readinessArea", title: "Where is the biggest readiness concern?", help: "This narrows the platform review to the area most likely to block a safe rollout.", optional: true, options: [{ value: "access", label: "Access and permissions" }, { value: "data", label: "Data quality and migration" }, { value: "operations", label: "Support and operational controls" }] },
    };
    if (platformFollowUps[answers.focus]) followUps.push(platformFollowUps[answers.focus]);
  } else {
    const personalFollowUps: Record<string, Question> = {
      customers: { id: "customerFocus", title: (assessment.clients || 0) + (assessment.leads || 0) > 0 ? "Which part of your existing customer workflow needs attention?" : "What part of customer management should CORE help you set up first?", help: "This optional follow-up uses your current client and lead records to make the recommendation more relevant.", optional: true, options: [{ value: "followup", label: "Remembering and managing follow-ups" }, { value: "qualification", label: "Qualifying and tracking leads" }, { value: "history", label: "Keeping client history connected" }] },
      delivery: { id: "deliveryFocus", title: (assessment.projects || 0) + (assessment.tasks || 0) > 0 ? "What is the biggest gap in your current delivery workflow?" : "What would you like to establish first for delivery?", help: "This optional follow-up uses your current project and task records to narrow the recommendation.", optional: true, options: [{ value: "planning", label: "Planning projects and milestones" }, { value: "ownership", label: "Assigning and tracking tasks" }, { value: "progress", label: "Seeing delivery progress" }] },
      profit: { id: "profitFocus", title: "Which part of project economics matters most?", help: "This optional follow-up helps focus the pricing and performance tools.", optional: true, options: [{ value: "pricing", label: "Setting profitable prices" }, { value: "costs", label: "Tracking costs and expenses" }, { value: "time", label: "Understanding time and labour" }] },
      team: { id: "teamFocus", title: "What would improve team coordination most?", help: "This optional follow-up helps identify the right team workflow.", optional: true, options: [{ value: "assignments", label: "Clear ownership and assignments" }, { value: "access", label: "Organization roles and access" }, { value: "visibility", label: "Shared visibility of work" }] },
      commerce: { id: "commerceFocus", title: "Which commerce activity are you setting up first?", help: "This optional follow-up helps focus the catalogue and order workflow.", optional: true, options: [{ value: "catalogue", label: "Building a product catalogue" }, { value: "orders", label: "Managing customer orders" }, { value: "fulfilment", label: "Payment checks and fulfilment" }] },
    };
    if (personalFollowUps[answers.goal]) followUps.push(personalFollowUps[answers.goal]);
    if (answers.startingPoint === "moving") {
      followUps.push({ id: "migrationScale", title: "How much information are you planning to move?", help: "This optional estimate helps keep a data-move plan proportionate.", optional: true, options: [{ value: "small", label: "A small set of records" }, { value: "medium", label: "Several hundred records" }, { value: "large", label: "A large or complex dataset" }] });
    }
  }
  return [...base, ...followUps];
}

function buildRecommendations(scope: Scope, answers: Record<string, string>, assessment: Record<string, number>): Recommendation[] {
  if (scope === "platform") {
    return [
      {
        key: "role_boundaries",
        title: "Review organization roles and access",
        reason: answers.organizationModel === "multiple" || answers.organizationModel === "external"
          ? "You expect multiple organizations or external collaborators, so membership boundaries need particular care."
          : answers.focus === "organizations" || answers.priority === "trust"
            ? "Your answers put organization access or trust first."
            : `${assessment.accounts || 0} accounts and ${assessment.organizations || 0} organizations currently exist; access boundaries should be reviewed before wider rollout.`,
        impact: "Review owner, admin and member permissions before changing shared settings. No permissions are changed by this recommendation.",
        target: "organizations", targetLabel: "Review organizations",
      },
      {
        key: "guided_rollout",
        title: "Use a measured Guided Setup rollout",
        reason: answers.activationAudience === "new"
          ? "You want to focus the first activation journey on new users."
          : answers.activationAudience === "existing"
            ? "You want to improve activation for existing users."
            : answers.rollout === "pilot"
              ? "You selected a small-group pilot."
              : answers.rollout === "staged"
                ? "You selected staged rollout by organization."
                : "A platform-wide plan still needs readiness checks and a controlled release sequence.",
        impact: "Define a pilot group, success criteria, support route and rollback plan before enabling setup for more users.",
        target: "operations", targetLabel: "Review operations",
      },
      {
        key: "workflow_readiness",
        title: "Validate the connected business workflow",
        reason: answers.workflowFocus
          ? `You identified the ${answers.workflowFocus} workflow as the first one to validate.`
          : "CORE is designed around linked customer, sales, delivery and operational records. Validate the existing records and workflow before adding templates or modules.",
        impact: "Check the current workflow and canonical records before recommending templates or additional modules.",
        target: "capabilities", targetLabel: "Review capabilities",
      },
    ];
  }

  const recommendations: Recommendation[] = [];
  if (answers.goal === "customers" || answers.role === "sales" || answers.role === "owner" || answers.role === "operations") {
    recommendations.push({
      key: "customer_workflow",
      title: "Start with Leads and the Client directory",
      reason: answers.customerFocus === "followup"
        ? "You want a more reliable way to manage customer follow-ups."
        : answers.customerFocus === "qualification"
          ? "You want a clearer process for qualifying and tracking leads."
          : answers.customerFocus === "history"
            ? "You want customer and client history to stay connected."
            : assessment.clients || assessment.leads
              ? `Your workspace already contains ${assessment.clients || 0} clients and ${assessment.leads || 0} leads.`
              : "Your role or primary goal involves customer relationships.",
      impact: "Review the current records first, then use the lead-to-client workflow so customer history stays connected rather than creating duplicates.",
      target: "Leads", targetLabel: "Open Leads",
    });
  }
  if (answers.goal === "delivery" || answers.role === "delivery" || answers.role === "operations") {
    recommendations.push({
      key: "delivery_workflow",
      title: "Set up Projects, Tasks and Milestones",
      reason: answers.deliveryFocus === "planning"
        ? "You want more structure around project and milestone planning."
        : answers.deliveryFocus === "ownership"
          ? "You want clearer task ownership and follow-through."
          : answers.deliveryFocus === "progress"
            ? "You want a better view of delivery progress."
            : assessment.projects || assessment.tasks
              ? `Your workspace already contains ${assessment.projects || 0} projects and ${assessment.tasks || 0} tasks.`
              : "Your answers indicate that coordinating delivery is important.",
      impact: "Review existing projects and tasks before creating more. Keep owners, due dates and delivery progress connected.",
      target: "Projects", targetLabel: "Open Projects",
    });
  }
  if (answers.goal === "profit" || answers.role === "finance" || answers.role === "owner") {
    recommendations.push({
      key: "project_economics",
      title: "Review Pricing and Time & Profit",
      reason: answers.profitFocus === "pricing"
        ? "You want to improve how work is priced."
        : answers.profitFocus === "costs"
          ? "You want clearer visibility into project costs."
          : answers.profitFocus === "time"
            ? "You want to understand time and labour used on projects."
            : "You want clearer visibility into pricing, time or costs.",
      impact: "Confirm your cost assumptions first. CORE's contribution figures are estimates and are not a replacement for accounting.",
      target: "Time & Profit", targetLabel: "Open Time & Profit",
    });
  }
  if (answers.goal === "team" || answers.role === "team") {
    recommendations.push({
      key: "team_workspace",
      title: "Review your organization workspace and team access",
      reason: "You selected team coordination as a priority.",
      impact: "Check your current role and organization membership. Ask an owner or admin for changes outside your permissions.",
      target: "More", targetLabel: "Open workspace tools",
    });
  }
  if (answers.goal === "commerce") {
    recommendations.push({
      key: "commerce_workflow",
      title: "Review Products and Commerce",
      reason: "You want to manage products and customer orders.",
      impact: "Start with the catalogue and order workflow. Payment confirmation and fulfilment still require the existing manual checks.",
      target: "Commerce", targetLabel: "Open Commerce",
    });
  }
  if (answers.startingPoint === "moving") {
    recommendations.push({
      key: "migration_review",
      title: "Plan a controlled data move",
      reason: "You are moving work from another tool.",
      impact: "Map fields and ownership first, then test with a small export. Do not import duplicate or unverified records.",
      target: "More", targetLabel: "Open workspace tools",
    });
  }
  if (!recommendations.length) {
    recommendations.push({
      key: "workspace_basics",
      title: "Start with your workspace basics",
      reason: "A simple starting workflow is the best next step.",
      impact: "Review your role, organization, customer records and first project before enabling additional tools.",
      target: "Clients", targetLabel: "Open Clients",
    });
  }
  return recommendations;
}

export function GuidedSetupPanel({ scope, organizationId, onNavigate }: { scope: Scope; organizationId?: string; onNavigate?: (target: string) => void }) {
  const [progress, setProgress] = useState<ProgressState>({ answers: {}, decisions: {}, step: 0 });
  const [version, setVersion] = useState<number | null>(null);
  const [assessment, setAssessment] = useState<Record<string, number>>({});
  const [events, setEvents] = useState<SetupEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const questions = useMemo(() => buildQuestions(scope, progress.answers, assessment), [scope, progress.answers, assessment]);
  const recommendations = useMemo(() => buildRecommendations(scope, progress.answers, assessment), [scope, progress.answers, assessment]);
  const isReview = progress.step >= questions.length;
  const decidedCount = recommendations.filter((item) => progress.decisions[item.key]).length;
  const complete = isReview && decidedCount === recommendations.length;
  const endpoint = scope === "platform"
    ? "/api/guided-setup?scope=platform"
    : `/api/guided-setup?scope=personal&organizationId=${encodeURIComponent(organizationId || "")}`;

  async function loadProgress() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(endpoint, { credentials: "same-origin" });
      const result = await response.json() as { error?: string; progress?: { state: ProgressState; version: number } | null; assessment?: Record<string, number>; events?: SetupEvent[] };
      if (!response.ok) throw new Error(result.error || "Guided Setup could not be loaded.");
      setAssessment(result.assessment || {});
      setEvents(Array.isArray(result.events) ? result.events : []);
      if (result.progress) {
        const state = result.progress.state;
        setProgress({
          answers: state?.answers && typeof state.answers === "object" ? state.answers : {},
          decisions: state?.decisions && typeof state.decisions === "object" ? state.decisions : {},
          step: Number.isInteger(state?.step) ? Math.max(0, Math.min(buildQuestions(scope, state?.answers ?? {}, result.assessment || {}).length, state.step)) : 0,
        });
        setVersion(result.progress.version);
      } else {
        setProgress({ answers: {}, decisions: {}, step: 0 });
        setVersion(null);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Guided Setup could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (scope === "personal" && !organizationId) {
      setLoading(false);
      setError("Choose an organization before starting Personal Onboarding.");
      return;
    }
    void loadProgress();
    // Progress is scoped to this component's selected user experience and organization.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, organizationId]);

  async function save(next: ProgressState, eventType: string, recommendationKey?: string) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/guided-setup", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope,
          organizationId,
          state: next,
          status: next.step >= questions.length && recommendations.every((item) => next.decisions[item.key])
            ? "completed"
            : "in_progress",
          expectedVersion: version,
          eventType,
          recommendationKey,
          eventPayload: { step: next.step },
        }),
      });
      const result = await response.json() as { error?: string; version?: number };
      if (!response.ok) throw new Error(result.error || "Guided Setup could not be saved.");
      setProgress(next);
      setVersion(result.version ?? version);
      setNotice("Progress saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Guided Setup could not be saved.");
      if (cause instanceof Error && cause.message.includes("changed elsewhere")) void loadProgress();
    } finally {
      setSaving(false);
    }
  }

  const currentQuestion = questions[progress.step];

  return (
    <section className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6" aria-labelledby={scope + "-guided-setup-title"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#059669]">
            {scope === "platform" ? "BLACK ADMIN · PLATFORM SETUP" : "PERSONAL ONBOARDING"}
          </p>
          <h2 id={scope + "-guided-setup-title"} className="mt-2 text-xl font-semibold">
            {scope === "platform" ? "Prepare CORE for a controlled rollout" : "Configure CORE around your work"}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#62635F]">
            {scope === "platform"
              ? "Review platform priorities and receive recommendations. Shared settings are never changed automatically."
              : "Answer a few essential questions. CORE will recommend relevant workflows without changing your settings."}
          </p>
        </div>
        <span className="rounded-full bg-[#F2F5F2] px-3 py-1.5 text-[11px] font-semibold text-[#475569]">
          {complete ? "Review complete" : isReview ? "Recommendations" : `Step ${progress.step + 1} of ${questions.length}`}
        </span>
      </div>

      {loading ? <p className="mt-6 text-sm text-[#62635F]">Loading saved progress…</p> : error && !progress.step && !Object.keys(progress.answers).length
        ? <div className="mt-5"><p role="alert" className="text-sm text-[#9B4545]">{error}</p><button type="button" onClick={() => void loadProgress()} className="mt-3 rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Try again</button></div>
        : <>
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#EEF1ED]" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length + 1} aria-valuenow={complete ? questions.length + 1 : Math.min(progress.step + 1, questions.length)}>
            <div className="h-full rounded-full bg-[#059669] transition-all" style={{ width: `${complete ? 100 : Math.round((Math.min(progress.step, questions.length) / (questions.length + 1)) * 100)}%` }} />
          </div>

          {!isReview && currentQuestion && (
            <div className="mt-6 max-w-2xl">
              <h3 className="text-base font-semibold">{currentQuestion.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#62635F]">{currentQuestion.help}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {currentQuestion.options.map((option) => (
                  <label key={option.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${progress.answers[currentQuestion.id] === option.value ? "border-[#059669] bg-[#F0F8F3]" : "border-[#E2E1DC] hover:bg-[#FAFAF8]"}`}>
                    <input
                      type="radio"
                      name={scope + "-" + currentQuestion.id}
                      value={option.value}
                      checked={progress.answers[currentQuestion.id] === option.value}
                      onChange={() => setProgress((current) => { const answers = { ...current.answers, [currentQuestion.id]: option.value }; const validIds = new Set(buildQuestions(scope, answers, assessment).map((question) => question.id)); const prunedAnswers = Object.fromEntries(Object.entries(answers).filter(([key]) => validIds.has(key))); return { ...current, answers: prunedAnswers, decisions: current.answers[currentQuestion.id] === option.value ? current.decisions : {} }; })}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button type="button" disabled={progress.step === 0 || saving} onClick={() => setProgress((current) => ({ ...current, step: Math.max(0, current.step - 1) }))} className="rounded-lg border border-[#E2E1DC] px-4 py-2.5 text-xs font-semibold disabled:opacity-40">Back</button>
                <div className="flex flex-wrap gap-2">
                  {currentQuestion.optional && (
                    <button type="button" disabled={saving} onClick={() => {
                      const next = { ...progress, answers: { ...progress.answers, [currentQuestion.id]: "skipped" }, step: Math.min(questions.length, progress.step + 1) };
                      void save(next, "step_completed");
                    }} className="rounded-lg border border-[#E2E1DC] px-4 py-2.5 text-xs font-semibold text-[#475569] disabled:opacity-40">Skip for now</button>
                  )}
                  <button
                    type="button"
                    disabled={!progress.answers[currentQuestion.id] || saving}
                    onClick={() => {
                      const next = { ...progress, step: Math.min(questions.length, progress.step + 1) };
                      void save(next, "step_completed");
                    }}
                    className="rounded-lg bg-[#111714] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {saving ? "Saving…" : progress.step === questions.length - 1 ? "Review recommendations" : "Continue"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {isReview && (
            <div className="mt-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold">Recommended next steps</h3>
                <p className="mt-1 text-xs text-[#62635F]">{scope === "platform" ? `Current platform: ${assessment.accounts || 0} accounts · ${assessment.organizations || 0} organizations.` : `Current workspace: ${assessment.clients || 0} clients · ${assessment.leads || 0} leads · ${assessment.projects || 0} projects · ${assessment.tasks || 0} tasks · ${assessment.proposals || 0} proposals · ${assessment.expenses || 0} expenses · ${assessment.products || 0} products.`}</p>
                <p className="mt-1 text-sm text-[#62635F]">Review each recommendation. Approval records your decision only; it does not apply a setting or complete an implementation task.</p>
              </div>
              {recommendations.map((item) => (
                <article key={item.key} className="rounded-xl border border-[#E2E1DC] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h4 className="text-sm font-semibold">{item.title}</h4>
                    {progress.decisions[item.key] && <span className="rounded-full bg-[#F2F5F2] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#475569]">{progress.decisions[item.key]}</span>}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#62635F]">{item.reason}</p>
                  <p className="mt-2 text-xs leading-5 text-[#475569]">{item.impact}</p>
                  {onNavigate && <button type="button" onClick={() => onNavigate(item.target)} className="mt-3 rounded-lg border border-[#D8E3DB] px-3 py-2 text-xs font-semibold text-[#176B4A] transition hover:bg-[#F0F8F3]">{item.targetLabel} ↗</button>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["approved", "rejected", "deferred"] as const).map((decision) => (
                      <button
                        key={decision}
                        type="button"
                        disabled={saving || progress.decisions[item.key] === decision}
                        onClick={() => {
                          const next = { ...progress, decisions: { ...progress.decisions, [item.key]: decision } };
                          void save(next, decision === "approved" ? "recommendation_approved" : decision === "rejected" ? "recommendation_rejected" : "recommendation_deferred", item.key);
                        }}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize ${progress.decisions[item.key] === decision ? "border-[#059669] bg-[#F0F8F3] text-[#047857]" : "border-[#E2E1DC] text-[#475569] hover:bg-[#F8F8F6]"}`}
                      >
                        {decision}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button type="button" disabled={saving} onClick={() => setProgress((current) => ({ ...current, decisions: {}, step: 0 }))} className="rounded-lg border border-[#E2E1DC] px-4 py-2.5 text-xs font-semibold">Review answers</button>
                <span className="text-xs text-[#62635F]">{decidedCount} of {recommendations.length} decisions recorded</span>
              </div>
              {complete && <p className="rounded-xl bg-[#F0F8F3] p-3 text-xs leading-5 text-[#245A3D]">Your recommendation review is complete. Approved items remain recommendations until their changes are separately implemented and verified.</p>}
            </div>
          )}

          {events.length > 0 && (
            <div className="mt-6 border-t border-[#EEF1ED] pt-4">
              <h3 className="text-xs font-semibold text-[#30332F]">Recent setup decisions</h3>
              <ul className="mt-2 space-y-2">
                {events.map((event, index) => (
                  <li key={event.eventType + event.createdAt + index} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62635F]">
                    <span>{event.eventType.replaceAll("_", " ")}{event.recommendationKey ? " · " + event.recommendationKey.replaceAll("_", " ") : ""}</span>
                    <time>{new Date(event.createdAt.replace(" ", "T") + (event.createdAt.includes("Z") ? "" : "Z")).toLocaleString()}</time>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {notice && <p role="status" aria-live="polite" className="mt-4 text-xs text-[#047857]">{notice}</p>}
          {error && <p role="alert" className="mt-4 text-xs text-[#9B4545]">{error}</p>}
        </>}
    </section>
  );
}
