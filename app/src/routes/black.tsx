import { createFileRoute } from "@tanstack/react-router";
import { GuidedSetupPanel } from "@/components/guided-setup-panel";
import { useEffect, useState, type FormEvent } from "react";
import { BrandLogo } from "@/components/brand-logo";


type AccountRow = { id: string; email: string; emailVerified: number; plan: string; createdAt: string; workspaceUpdatedAt: string | null; activeSessions: number; organizationCount: number };
type OrganizationRow = { id: string; name: string; type: string; createdAt: string; ownerEmail: string; members: number; workspaceUpdatedAt: string | null };
type DirectoryPage = { page: number; pageSize: number; total: number | null; totalPages: number | null };
type Overview = {
  generatedAt: string;
  metrics: { totalAccounts: number | null; verifiedAccounts: number | null; unverifiedAccounts: number | null; privateWorkspaces: number | null; activeSessions: number | null; newAccountsLast7Days: number | null; totalOrganizations: number | null };
  plans: { plan: string; count: number }[];
  accounts: AccountRow[];
  organizations: OrganizationRow[];
  directoryPagination?: { accounts: DirectoryPage; organizations: DirectoryPage };
  directoryStatus?: { accountsAvailable: boolean; organizationsAvailable: boolean; plansAvailable: boolean };
};
type SystemStatus = {
  databaseConfigured?: boolean;
  databaseAvailable?: boolean;
  emailDeliveryConfigured?: boolean;
  emailVerificationRequired?: boolean;
  emailLinksEnabled?: boolean;
  storageConfigured?: boolean;
  privateFileStorageEnabled?: boolean;
  accountRegistrationEnabled?: boolean;
  publicAccountCreationEnabled?: boolean;
  passwordLoginEnabled?: boolean;
  passwordResetEnabled?: boolean;
  cloudWorkspaceEnabled?: boolean;
  localWorkspaceEnabled?: boolean;
  paddleConfigured?: boolean;
  billingEnabled?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
};
type AuditEvent = { id: string; occurredAt: number; actorEmail: string; eventType: string; entityType: string | null; entityId: string | null; metadataJson: string };
type AuditPage = { events: AuditEvent[]; page: number; pageSize: number; total: number; totalPages: number };
type ReleaseEvent = { id: string; runId: string; runNumber: number; runAttempt: number; workflowName: string; repository: string; commitSha: string; branch: string; environment: string; conclusion: string; deployedAt: number; runUrl: string };
type ReleasePage = { configured: boolean; releases: ReleaseEvent[]; page: number; pageSize: number; total: number; totalPages: number };
type Section = "overview" | "accounts" | "organizations" | "capabilities" | "guide" | "operations";

const capabilities = [
  { group: "Customer relationships", items: [
    ["Lead pipeline", "Track prospects, value, status, ownership and follow-up dates.", "Live"],
    ["Client CRM", "Canonical people and company records with linked history.", "Live"],
    ["Proposals and quotations", "Create offers, itemized pricing and record client decisions.", "Live"],
    ["Client activity timeline", "Connected leads, proposals, projects, tasks, milestones, scope, payments and orders.", "Live"],
  ]},
  { group: "Project delivery", items: [
    ["Projects and budgets", "Delivery status, project value, due dates, scope and balances.", "Live"],
    ["Tasks and team ownership", "Assignments, priorities, due dates, dependencies and recurrence.", "Live"],
    ["Milestones and time tracking", "Delivery milestones, work sessions and labour estimates.", "Live"],
    ["Scope control", "Additional requests, fees and approval evidence.", "Live"],
  ]},
  { group: "Business visibility", items: [
    ["Pricing tools", "Pricing floors and project estimates from user assumptions.", "Live"],
    ["Payments and expenses", "Record receipts and costs against projects.", "Live"],
    ["Project contribution", "Derived estimates; not a replacement for accounting.", "Limited"],
    ["CSV exports and management overview", "Operational reporting and supported workspace exports.", "Live"],
  ]},
  { group: "Commerce", items: [
    ["Product catalogue", "Create and maintain product records and publication status.", "Live"],
    ["Storefront and order requests", "Public product listings and customer order requests.", "Live"],
    ["Payment confirmation and fulfilment", "Manual payment reference confirmation and order fulfilment.", "Limited"],
    ["Private product files", "Production Worker still requires its R2 STORAGE binding.", "Release candidate"],
    ["Automated checkout", "Requires approved merchant setup, signed webhooks, refunds and reconciliation.", "Planned"],
  ]},
  { group: "Website intake and integrations", items: [
    ["Website Connect", "Domain verification, hosted forms, submissions and shared enquiry inbox.", "Live"],
    ["Server-to-server API", "Scoped, one-time-visible credentials with hash-only storage and revocation.", "Live"],
    ["WordPress adapter", "Server-side contact form plugin; real WordPress runtime test remains.", "Release candidate"],
    ["Additional CMS and webhook adapters", "Extend through the canonical submission model.", "Planned"],
  ]},
  { group: "Workspace and platform", items: [
    ["Personal and organization workspaces", "Separate workspaces with organization membership and roles.", "Live"],
    ["Organization invitations", "Workspace-scoped invitations and role-based access.", "Live"],
    ["My Day, notifications and global search", "Next actions, notifications and workspace record discovery.", "Limited"],
    ["Subscription billing", "Not operational until provider and payment acceptance gates pass.", "Planned"],
    ["Account verification and recovery", "Email verification and recovery depend on configured email delivery.", "Limited"],
    ["Workspace backup and recovery", "Restore-point and recovery procedures; production restores require controlled operations.", "Live"],
    ["Conflict-safe saves and exports", "Version-checked writes and supported CSV exports.", "Live"],
  ]},
] as const;

const roadmap = [
  { phase: "Foundation and usability", status: "In progress", tasks: ["Complete connected service and commerce workflows", "Validate core tasks with first-time users", "Unify navigation, search, empty states and contextual actions"] },
  { phase: "Customer intake and integrations", status: "In progress", tasks: ["Complete Website Connect release acceptance", "Test WordPress adapter on a real supported installation", "Add CMS and webhook adapters using the shared submission model"] },
  { phase: "Commercial operations", status: "Planned", tasks: ["Provision private-file R2 storage and verify private upload/download", "Complete approved checkout, signed webhooks, refunds and reconciliation", "Add revocable digital fulfilment entitlements"] },
  { phase: "Reporting and extensibility", status: "Planned", tasks: ["Add traceable sales, delivery, commerce and cash-flow reports", "Add industry templates on shared records", "Expand documented APIs and permissioned integrations"] },
  { phase: "Trust, reliability and scale", status: "Ongoing", tasks: ["Complete tenant isolation, accessibility, audit and security testing", "Establish support, cancellation, export and incident procedures", "Scale against activation, repeat use, retention and unit economics"] },
] as const;

export const Route = createFileRoute("/black")({
  head: () => ({ meta: [{ title: "Black — Core platform administration" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: BlackConsole,
});

function BlackConsole() {
  const [data, setData] = useState<Overview | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [audit, setAudit] = useState<AuditPage | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [releases, setReleases] = useState<ReleasePage | null>(null);
  const [releaseLoading, setReleaseLoading] = useState(false);
  const [releaseError, setReleaseError] = useState("");
  const [section, setSection] = useState<Section>("overview");
  const [search, setSearch] = useState("");
  const [accountPage, setAccountPage] = useState(1);
  const [organizationPage, setOrganizationPage] = useState(1);
  const [loginBusy, setLoginBusy] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  async function loadOverview(options: {
    accountsPage?: number;
    organizationsPage?: number;
    accountSearch?: string;
    organizationSearch?: string;
  } = {}) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        accountsPage: String(options.accountsPage ?? accountPage),
        organizationsPage: String(options.organizationsPage ?? organizationPage),
      });
      const accountQuery = options.accountSearch ?? (section === "accounts" ? search.trim() : "");
      const organizationQuery = options.organizationSearch ?? (section === "organizations" ? search.trim() : "");
      if (accountQuery) params.set("accountSearch", accountQuery);
      if (organizationQuery) params.set("organizationSearch", organizationQuery);
      const [overviewResponse, statusResponse] = await Promise.all([
        fetch(`/api/black/overview?${params.toString()}`, { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/system/status", { cache: "no-store", credentials: "same-origin" }),
      ]);
      if (overviewResponse.status === 401 || overviewResponse.status === 403 || overviewResponse.status === 404) {
        setAuthenticated(false);
        setData(null);
        return;
      }
      const payload = await overviewResponse.json().catch(() => ({}));
      if (!overviewResponse.ok) throw new Error(payload.error || "Platform information is temporarily unavailable.");
      setData(payload);
      setAccountPage(payload.directoryPagination?.accounts?.page ?? 1);
      setOrganizationPage(payload.directoryPagination?.organizations?.page ?? 1);
      setAuthenticated(true);
      if (statusResponse.ok) setSystem(await statusResponse.json().catch(() => null));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Black could not load platform information.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function initializeBlack() {
      const params = new URLSearchParams(window.location.search);
      const magic = params.get("magic");
      const verify = params.get("verify");
      if (magic || verify) {
        setLoading(true);
        try {
          const response = await fetch(verify ? "/api/black/verify-email" : "/api/black/consume-link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ token: verify || magic }),
          });
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(payload.error || "This Black access link is invalid or expired.");
          window.history.replaceState({}, "", "/black");
        } catch (reason) {
          if (active) {
            setError(reason instanceof Error ? reason.message : "Black sign-in could not be completed.");
            setLoading(false);
          }
          return;
        }
      }
      if (active) void loadOverview();
    }
    void initializeBlack();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (section !== "operations" || !authenticated) return;
    let active = true;
    setAuditLoading(true);
    setAuditError("");
    fetch(`/api/black/audit?page=${audit?.page ?? 1}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => { const payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.error || "Audit history is unavailable."); return payload as AuditPage; })
      .then((payload) => { if (active) setAudit(payload); })
      .catch((reason) => { if (active) setAuditError(reason instanceof Error ? reason.message : "Audit history is unavailable."); })
      .finally(() => { if (active) setAuditLoading(false); });
    return () => { active = false; };
  }, [section, authenticated, audit?.page]);

  useEffect(() => {
    if (section !== "operations" || !authenticated) return;
    let active = true;
    setReleaseLoading(true);
    setReleaseError("");
    fetch(`/api/black/releases?page=${releases?.page ?? 1}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => { const payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.error || "Release history is unavailable."); return payload as ReleasePage; })
      .then((payload) => { if (active) setReleases(payload); })
      .catch((reason) => { if (active) setReleaseError(reason instanceof Error ? reason.message : "Release history is unavailable."); })
      .finally(() => { if (active) setReleaseLoading(false); });
    return () => { active = false; };
  }, [section, authenticated, releases?.page]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setError("");
    setLinkSent(false);
    try {
      const response = await fetch("/api/black/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: adminEmail.trim().toLowerCase() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We could not send your secure sign-in email. Please try again.");
      setLinkSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Secure email sign-in is temporarily unavailable.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function signOut() {
    await fetch("/api/black/logout", { method: "POST", credentials: "same-origin" });
    setAuthenticated(false);
    setData(null);
    setSignedOut(true);
    setSection("overview");
  }

  const accounts = data?.accounts || [];
  const organizations = data?.organizations || [];
  const nav: { id: Section; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "accounts", label: "Accounts" },
    { id: "organizations", label: "Organizations" },
    { id: "capabilities", label: "Capabilities" },
    { id: "guide", label: "Platform Setup & Guide" },
    { id: "operations", label: "Roadmap & operations" },
  ];

  if (!authenticated && !loading) {
    return (
      <main className="min-h-dvh bg-[#090A0C] px-5 py-10 text-white">
        <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col justify-center">
          <div className="mb-10 flex items-center gap-3"><BrandLogo markSize={38} variant="dark" /><span className="text-xs font-bold tracking-[.22em] text-[#9AA8BE]">BLACK / ADMIN</span></div>
          <div className="rounded-[28px] border border-white/10 bg-white p-7 text-[#14161B] shadow-2xl sm:p-9">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#059669]">Private platform administration</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back.</h1>
            <p className="mt-2 text-sm leading-6 text-[#62635F]">Sign in to manage Core. This console is reserved for the verified platform owner.</p>
            <form onSubmit={signIn} className="mt-7 space-y-4">
              <label className="block text-xs font-semibold text-[#62635F]">Authorized admin email
                <input type="email" required autoComplete="email" maxLength={254} value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="Enter your admin email" className="mt-2 w-full rounded-xl border border-[#E2E1DC] bg-[#F8F8F6] px-4 py-3 text-sm text-[#090A0C]" />
              </label>
              {error && <p role="alert" className="rounded-xl bg-[#FFF0F0] px-4 py-3 text-xs leading-5 text-[#A43D3D]">{error}</p>}
              {linkSent && <p role="status" className="rounded-xl bg-[#EDF7F0] px-4 py-3 text-xs leading-5 text-[#24623A]">Check the owner inbox for a secure sign-in or email-verification link. It expires after a short time and can only be used once.</p>}
              {signedOut && <p className="text-xs text-[#62635F]">You have been signed out.</p>}
              <button disabled={loginBusy || !adminEmail.trim()} className="w-full rounded-xl bg-[#14161B] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#2D3D57] disabled:opacity-50">{loginBusy ? "Sending secure link…" : "Email me a sign-in link"}</button>
            </form>
            <p className="mt-5 text-[11px] leading-5 text-[#8A95A8]">No password required. The link is sent only to the verified platform-owner email address. If the address still needs verification, the email will contain a verification link first.</p>
            <p className="mt-5 text-[11px] leading-5 text-[#8A95A8]">Use the password for the verified owner account. If you need to change it, use the secure password recovery process.</p>
          </div>
          <p className="mt-6 text-center text-[10px] tracking-wide text-[#738198]">Core platform · private administration</p>
        </div>
      </main>
    );
  }

  if (loading && !data) return <main className="grid min-h-dvh place-items-center bg-[#F8F8F6] text-sm text-[#66758B]">Loading Black control room…</main>;

  return (
    <main className="min-h-dvh bg-[#F8F8F6] text-[#14161B]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[252px] flex-col border-r border-[#E4E9F0] bg-white px-5 py-6 lg:flex">
        <a href="/black" aria-label="Black dashboard home" className="px-2"><BrandLogo markSize={34} /></a>
        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#98A3B3]">Control room</div>
        <nav className="mt-3 space-y-1" aria-label="Black navigation">
          {nav.map((item) => <button key={item.id} onClick={() => { setSection(item.id); setSearch(""); setAccountPage(1); setOrganizationPage(1); void loadOverview({ accountsPage: 1, organizationsPage: 1, accountSearch: "", organizationSearch: "" }); }} aria-current={section === item.id ? "page" : undefined} className={`flex w-full items-center rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${section === item.id ? "bg-[#14161B] text-white" : "text-[#62635F] hover:bg-[#F2F5F8]"}`}>
            <span>{item.label}</span>{item.id === "accounts" && data?.metrics.totalAccounts != null && <span className="ml-auto text-xs opacity-70">{data.metrics.totalAccounts}</span>}{item.id === "organizations" && data?.metrics.totalOrganizations != null && <span className="ml-auto text-xs opacity-70">{data.metrics.totalOrganizations}</span>}
          </button>)}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#F8F8F6] p-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#7B8799]">Signed in as owner</p><p className="mt-2 text-xs font-semibold text-[#090A0C]">Authorized platform owner</p><p className="mt-1 text-[11px] leading-5 text-[#8A95A8]">Platform-level administration. Customer workspace records remain private.</p></div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-10 flex min-h-[70px] items-center gap-4 border-b border-[#E4E9F0] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2 lg:hidden"><BrandLogo markSize={30}/><span className="text-[10px] font-bold tracking-[.2em] text-[#62635F]">BLACK</span></div>
          <div className="hidden text-xs text-[#62635F] lg:block">Core / Platform administration</div>
          <div className="ml-auto flex items-center gap-2"><span className="hidden text-xs text-[#62635F] sm:block">Private platform console</span><button onClick={() => void loadOverview()} disabled={loading} className="rounded-full border border-[#E2E1DC] px-4 py-2 text-xs font-semibold hover:bg-[#F8F8F6] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button><button onClick={() => void signOut()} className="rounded-full bg-[#14161B] px-4 py-2 text-xs font-semibold text-white">Sign out</button></div>
        </header>
        <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#059669]">Core · Platform operations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[40px]">{nav.find((item) => item.id === section)?.label}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#62635F]">One place to understand, operate and track the complete Core platform.</p></div>
            {data && <p className="text-[11px] text-[#98A3B3]">Last updated {new Date(data.generatedAt).toLocaleString()}</p>}
          </div>
          {error && <div role="alert" className="mt-5 rounded-xl border border-[#F0D6B4] bg-[#FFF8EC] px-4 py-3 text-sm text-[#8A5A16]">{error}</div>}
          <nav className="mt-7 flex gap-2 overflow-x-auto pb-2 lg:hidden">{nav.map((item) => <button key={item.id} onClick={() => { setSection(item.id); setSearch(""); setAccountPage(1); setOrganizationPage(1); void loadOverview({ accountsPage: 1, organizationsPage: 1, accountSearch: "", organizationSearch: "" }); }} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${section === item.id ? "bg-[#14161B] text-white" : "bg-white text-[#62635F]"}`}>{item.label}</button>)}</nav>

          {section === "overview" && data && <>
            <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Total accounts", data.metrics.totalAccounts], ["Verified accounts", data.metrics.verifiedAccounts], ["Organizations", data.metrics.totalOrganizations], ["Active sessions", data.metrics.activeSessions], ["New accounts · 7 days", data.metrics.newAccountsLast7Days], ["Unverified accounts", data.metrics.unverifiedAccounts], ["Organization workspaces", data.metrics.privateWorkspaces],
              ].map(([label, value]) => <article key={String(label)} className="rounded-2xl border border-[#E2E1DC] bg-white p-5"><p className="text-xs text-[#62635F]">{label}</p><p className="mt-3 text-3xl font-semibold tabular-nums">{typeof value === "number" ? value.toLocaleString() : "—"}</p></article>)}
            </section>
            <section className="mt-5 grid gap-4 xl:grid-cols-2">
              <article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h2 className="text-sm font-semibold">Account plans</h2>{data.directoryStatus?.plansAvailable === false ? <p className="mt-4 text-sm text-[#A36A1A]">Plan distribution is currently unavailable.</p> : <div className="mt-4 space-y-4">{data.plans.map((plan) => <div key={plan.plan}><div className="flex justify-between text-xs"><span className="capitalize text-[#56657A]">{plan.plan}</span><span>{plan.count}</span></div><div className="mt-2 h-2 rounded-full bg-[#EEF1F5]"><div className="h-2 rounded-full bg-[#059669]" style={{ width: `${Math.min(100, (plan.count / Math.max(data.metrics.totalAccounts || 1, 1)) * 100)}%` }}/></div></div>)}</div>}</article>
              <article className="rounded-2xl border border-[#E2E1DC] bg-white p-6">
                <h2 className="text-sm font-semibold">Infrastructure & service readiness</h2>
                <p className="mt-1 text-xs leading-5 text-[#62635F]">Configuration and connectivity indicators only. A configured provider is not proof of successful email delivery or payment settlement.</p>
                {system ? <div className="mt-3 divide-y divide-[#EEF1F5]">
                  <ConfigStatus label="Database binding" value={system.databaseConfigured} positive="Configured" negative="Not bound" />
                  <ConfigStatus label="Database connection" value={system.databaseAvailable} positive="Reachable" negative="Unavailable" />
                  <ConfigStatus label="Email delivery" value={system.emailDeliveryConfigured} positive="Configured" negative="Not configured" />
                  <ConfigStatus label="Email sign-in links" value={system.emailLinksEnabled} positive="Enabled" negative="Unavailable" />
                  <ConfigStatus label="Email verification" value={system.emailVerificationRequired} positive="Required" negative="Not required" />
                  <ConfigStatus label="Cloud workspaces" value={system.cloudWorkspaceEnabled} positive="Enabled" negative="Unavailable" />
                  <ConfigStatus label="Private file storage" value={system.privateFileStorageEnabled} positive="Ready" negative="Storage binding missing" />
                  <ConfigStatus label="Public account creation" value={system.publicAccountCreationEnabled} positive="Enabled" negative="Unavailable" />
                  <ConfigStatus label="Password recovery" value={system.passwordResetEnabled} positive="Enabled" negative="Unavailable" />
                  <ConfigStatus label="Paddle configuration" value={system.paddleConfigured} positive="Configured" negative="Not ready" />
                  <ConfigStatus label="Monthly subscription" value={system.monthlyPlanEnabled} positive="Enabled" negative="Not enabled" />
                  <ConfigStatus label="Annual subscription" value={system.yearlyPlanEnabled} positive="Enabled" negative="Not enabled" />
                </div> : <p role="status" className="mt-4 rounded-xl bg-[#FFF4E5] p-4 text-xs leading-5 text-[#8A5A16]">Service configuration could not be loaded. Refresh to retry; this does not mean every service is disabled.</p>}
              </article>
            </section>
            <section className="mt-5 grid gap-4 xl:grid-cols-2">
              <article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex justify-between"><div><h2 className="text-sm font-semibold">Latest accounts</h2><p className="mt-1 text-xs text-[#8A95A5]">Platform identity and subscription metadata.</p></div><button onClick={()=>{setSection("accounts");setSearch("");setAccountPage(1);void loadOverview({accountsPage:1,accountSearch:"",organizationSearch:""});}} className="text-xs font-semibold text-[#059669]">All accounts →</button></div><AccountTable rows={data.accounts.slice(0,8)}/></article>
              <article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex justify-between"><div><h2 className="text-sm font-semibold">Latest organizations</h2><p className="mt-1 text-xs text-[#8A95A5]">Organization and membership metadata.</p></div><button onClick={()=>{setSection("organizations");setSearch("");setOrganizationPage(1);void loadOverview({accountsPage:1,organizationsPage:1,accountSearch:"",organizationSearch:""});}} className="text-xs font-semibold text-[#059669]">All organizations →</button></div><OrganizationTable rows={data.organizations.slice(0,8)}/></article>
            </section>
          </>}

          {section === "accounts" && data && <section className="mt-7 rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-semibold">Platform accounts</h2><p className="mt-1 text-xs text-[#62635F]">Search every non-demo account. Shows identity, verification, plan and session metadata only.</p></div><form className="flex w-full max-w-lg gap-2" onSubmit={(event)=>{event.preventDefault();void loadOverview({accountsPage:1,organizationsPage:1,accountSearch:search,organizationSearch:""});}}><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search all account emails or plans" aria-label="Search all platform accounts" className="min-w-0 flex-1 rounded-xl border border-[#E2E1DC] px-4 py-2.5 text-sm outline-none focus:border-[#059669]"/><button type="submit" disabled={loading} className="rounded-xl bg-[#14161B] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">Search</button><button type="button" disabled={loading} onClick={()=>{setSearch("");void loadOverview({accountsPage:1,accountSearch:"",organizationSearch:""});}} className="rounded-xl border border-[#E2E1DC] px-3 py-2.5 text-xs font-semibold text-[#62635F] disabled:opacity-50">Clear</button></form></div>{data.directoryStatus?.accountsAvailable === false ? <Unavailable/> : <><AccountTable rows={accounts}/><DirectoryPagination data={data.directoryPagination?.accounts} loading={loading} onChange={(page)=>void loadOverview({accountsPage:page,organizationsPage:1,accountSearch:search,organizationSearch:""})}/></>}</section>}

          {section === "organizations" && data && <section className="mt-7 rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-semibold">Organizations</h2><p className="mt-1 text-xs text-[#62635F]">Search every organization. Shows owners, membership and workspace metadata, never customer records or files.</p></div><form className="flex w-full max-w-lg gap-2" onSubmit={(event)=>{event.preventDefault();void loadOverview({accountsPage:1,organizationsPage:1,accountSearch:"",organizationSearch:search});}}><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search all organizations, owners or types" aria-label="Search all organizations" className="min-w-0 flex-1 rounded-xl border border-[#E2E1DC] px-4 py-2.5 text-sm outline-none focus:border-[#059669]"/><button type="submit" disabled={loading} className="rounded-xl bg-[#14161B] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">Search</button><button type="button" disabled={loading} onClick={()=>{setSearch("");void loadOverview({accountsPage:1,organizationsPage:1,accountSearch:"",organizationSearch:""});}} className="rounded-xl border border-[#E2E1DC] px-3 py-2.5 text-xs font-semibold text-[#62635F] disabled:opacity-50">Clear</button></form></div>{data.directoryStatus?.organizationsAvailable === false ? <Unavailable/> : <><OrganizationTable rows={organizations}/><DirectoryPagination data={data.directoryPagination?.organizations} loading={loading} onChange={(page)=>void loadOverview({accountsPage:1,organizationsPage:page,accountSearch:"",organizationSearch:search})}/></>}</section>}

          {section === "capabilities" && <section className="mt-7 space-y-4"><div className="grid gap-3 sm:grid-cols-4">{["Live","Limited","Release candidate","Planned"].map((status)=> <article key={status} className="rounded-xl border border-[#E2E1DC] bg-white p-4"><p className="text-xs text-[#62635F]">{status}</p><p className="mt-2 text-2xl font-semibold">{capabilities.reduce((n,g)=>n+g.items.filter((x)=>x[2]===status).length,0)}</p></article>)}</div>{capabilities.map((group)=><article key={group.group} className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h2 className="text-base font-semibold">{group.group}</h2><div className="mt-4 divide-y divide-[#EEF1F5]">{group.items.map(([name,detail,status])=><div key={name} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold">{name}</p><p className="mt-1 max-w-3xl text-xs leading-5 text-[#62635F]">{detail}</p></div><StatusPill status={status}/></div>)}</div></article>)}</section>}

          {section === "guide" && <section className="mt-7 space-y-4"><GuidedSetupPanel scope="platform" onNavigate={(target) => setSection(target as Section)} /><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#059669]">Core operating model</p><h2 className="mt-2 text-xl font-semibold">One workspace. One connected business lifecycle.</h2><p className="mt-3 max-w-4xl text-sm leading-6 text-[#62635F]">Core brings customer acquisition, sales commitments, delivery, commerce and business visibility into one workspace. Customer, project, order and payment records should connect to a single source of truth.</p><div className="mt-5 grid gap-3 md:grid-cols-2"><Workflow title="Service business" flow="Lead → Client → Proposal → Project → Tasks & milestones → Payments & expenses → Completion"/><Workflow title="Commerce" flow="Product → Storefront → Order request → Payment confirmation → Fulfilment → Customer history"/><Workflow title="Website intake" flow="Website / CMS → Website Inbox → Review enquiry → Add to Leads → Client relationship → Sales workflow"/><Workflow title="Team operations" flow="Organization setup → Roles & members → Shared work → Reports & exports"/></div></article><div className="grid gap-4 xl:grid-cols-2"><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h3 className="font-semibold">How Core works today</h3><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-[#62635F]"><li>Capture enquiries and prospects in Website Inbox or Leads.</li><li>Convert qualified prospects into canonical Client records.</li><li>Create proposals and quotations; record customer decisions.</li><li>Deliver accepted work through Projects, Tasks, Milestones and time tracking.</li><li>Record payments and expenses, distinguishing manual records from provider-confirmed transactions.</li><li>Publish products, receive order requests and manage fulfilment.</li><li>Use organization roles, activity history and exports to coordinate work.</li></ol></article><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h3 className="font-semibold">How the finished platform will work</h3><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-[#62635F]"><li>Guided setup configures a suitable workflow for each business or project.</li><li>Websites, referrals, storefronts and integrations feed one intake system.</li><li>One customer identity follows each relationship across sales, projects and orders.</li><li>Commitments, delivery, payment and fulfilment move through explicit states.</li><li>Provider payments, refunds, expenses and payouts reconcile to source records.</li><li>Industry templates configure shared records rather than creating disconnected apps.</li><li>Reports trace every figure to underlying records; users retain export and account controls.</li></ol></article></div><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h3 className="font-semibold">What the status labels mean</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{[["Live","Merged, deployed and production checks passed."],["Limited","Available with a documented configuration or capability boundary."],["Release candidate","Implemented but missing production infrastructure or real-world acceptance."],["Planned","Not implemented yet."]].map(([label,detail])=><div key={label} className="rounded-xl bg-[#F8F8F6] p-4"><StatusPill status={label}/><p className="mt-2 text-xs leading-5 text-[#62635F]">{detail}</p></div>)}</div></article></section>}

          {section === "operations" && <section className="mt-7 space-y-4"><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Platform audit history</h2><p className="mt-1 text-sm text-[#62635F]">Owner authentication events recorded by Core. No customer workspace content or secrets are stored.</p></div><span className="rounded-full bg-[#E8F6EF] px-3 py-1 text-[10px] font-bold text-[#247A52]">Append-only log</span></div>{auditError && <p role="alert" className="mt-4 rounded-xl bg-[#FFF4E5] p-3 text-xs text-[#8A5A16]">{auditError}</p>}{auditLoading && <p className="mt-4 text-sm text-[#62635F]">Loading audit history…</p>}{!auditLoading && !auditError && audit && <><div className="mt-5 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[#62635F]">{audit.total.toLocaleString()} recorded events</p><button onClick={() => setAudit(null)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#62635F]">Refresh history</button></div>{audit.events.length ? <div className="mt-3 divide-y divide-[#EEF1F5]">{audit.events.map((event) => <div key={event.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-[#090A0C]">{event.eventType.replaceAll(".", " ").replaceAll("_", " ")}</p><p className="mt-1 text-xs text-[#62635F]">{event.actorEmail}</p></div><time className="text-[11px] tabular-nums text-[#98A3B3]">{new Date(event.occurredAt * 1000).toLocaleString()}</time></div>)}</div> : <p className="mt-5 rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">No platform audit events have been recorded yet.</p>}<div className="mt-4 flex items-center justify-between border-t border-[#EEF1F5] pt-4"><p className="text-xs text-[#62635F]">Page {audit.page} of {Math.max(1,audit.totalPages)}</p><div className="flex gap-2"><button disabled={audit.page<=1 || auditLoading} onClick={() => setAudit((current) => current ? {...current,page:current.page-1} : current)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs disabled:opacity-40">Previous</button><button disabled={audit.page>=audit.totalPages || auditLoading} onClick={() => setAudit((current) => current ? {...current,page:current.page+1} : current)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs disabled:opacity-40">Next</button></div></div></>}</article><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Production release history</h2><p className="mt-1 text-sm text-[#62635F]">Verified production deployments recorded after endpoint checks pass.</p></div>{releases?.configured ? <span className="rounded-full bg-[#E8F6EF] px-3 py-1 text-[10px] font-bold text-[#247A52]">Connected</span> : <span className="rounded-full bg-[#FFF4E5] px-3 py-1 text-[10px] font-bold text-[#9A681D]">Secret required</span>}</div>{releaseError && <p role="alert" className="mt-4 rounded-xl bg-[#FFF4E5] p-3 text-xs text-[#8A5A16]">{releaseError}</p>}{releaseLoading && <p className="mt-4 text-sm text-[#62635F]">Loading production releases…</p>}{!releaseLoading && !releaseError && releases && <><div className="mt-5 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[#62635F]">{releases.total.toLocaleString()} verified production releases</p><button onClick={() => setReleases(null)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#62635F]">Refresh history</button></div>{!releases.configured && <p className="mt-3 rounded-xl bg-[#FFF8EB] p-4 text-sm leading-6 text-[#82612D]">Release reporting is implemented but the shared webhook secret is not configured. Add BLACK_RELEASE_WEBHOOK_SECRET to the GitHub Actions production environment; the deployment workflow will synchronize it to the Worker.</p>}{releases.releases.length ? <div className="mt-3 divide-y divide-[#EEF1F5]">{releases.releases.map((release) => <div key={release.id} className="flex flex-wrap items-start justify-between gap-3 py-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-[#090A0C]">Production release #{release.runNumber}</p><span className="rounded-full bg-[#E8F6EF] px-2 py-1 text-[9px] font-bold text-[#247A52]">Successful</span></div><p className="mt-1 text-xs text-[#62635F]">{release.branch} · {release.commitSha.slice(0,7)} · attempt {release.runAttempt}</p><a href={release.runUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#059669] hover:underline">Open GitHub deployment run ↗</a></div><time className="text-[11px] tabular-nums text-[#98A3B3]">{new Date(release.deployedAt * 1000).toLocaleString()}</time></div>)}</div> : <p className="mt-5 rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">{releases.configured ? "No verified production release events have been received yet. The next successful deployment will appear here." : "No release events are available until the integration secret is configured."}</p>}<div className="mt-4 flex items-center justify-between border-t border-[#EEF1F5] pt-4"><p className="text-xs text-[#62635F]">Page {releases.page} of {Math.max(1,releases.totalPages)}</p><div className="flex gap-2"><button disabled={releases.page<=1 || releaseLoading} onClick={() => setReleases((current) => current ? {...current,page:current.page-1} : current)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs disabled:opacity-40">Previous</button><button disabled={releases.page>=releases.totalPages || releaseLoading} onClick={() => setReleases((current) => current ? {...current,page:current.page+1} : current)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs disabled:opacity-40">Next</button></div></div></>}</article><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h2 className="text-lg font-semibold">Development roadmap</h2><p className="mt-1 text-sm text-[#62635F]">Track shipped capabilities, remaining release gates and future work.</p><div className="mt-5 space-y-4">{roadmap.map((phase,i)=><div key={phase.phase} className="rounded-xl border border-[#E9EDF2] p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-[#EEF2F8] text-xs font-bold">{i+1}</span><h3 className="text-sm font-semibold">{phase.phase}</h3></div><span className="text-[10px] font-bold uppercase tracking-wider text-[#63738A]">{phase.status}</span></div><ul className="mt-4 grid gap-2 sm:grid-cols-2">{phase.tasks.map((task)=><li key={task} className="flex gap-2 text-xs leading-5 text-[#62635F]"><span className="text-[#059669]">•</span>{task}</li>)}</ul></div>)}</div></article><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h2 className="font-semibold">Release and incident controls</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{["Code review, typecheck, tests and production build pass on the merged commit.","Database migrations are reviewed and a restore point is available.","Deployment and production endpoint checks succeed.","Authorization and tenant isolation are tested on critical workflows.","External providers pass real end-to-end acceptance before being marked Live.","Update the capability inventory and platform guide with every release.","For incidents, preserve evidence and restore points; never run unreviewed destructive production queries.","Keep private customer workspace content within its tenant boundary."].map((x)=><li key={x} className="rounded-xl bg-[#F8F8F6] p-4 text-xs leading-5 text-[#62635F]">{x}</li>)}</ul></article><article className="rounded-2xl border border-[#E2E1DC] bg-white p-6"><h2 className="font-semibold">Known release gates</h2><div className="mt-4 divide-y divide-[#EEF1F5]">{[["Commerce private files","Provision and verify the production R2 STORAGE binding."],["WordPress integration","Run an end-to-end test against a real supported WordPress installation."],["Automated payments","Complete merchant approval, signed webhook, refund and reconciliation tests."],["Owner login","Verify a real owner session using the configured verified owner identity."]].map(([name,detail])=><div key={name} className="py-3"><p className="text-sm font-semibold">{name}</p><p className="mt-1 text-xs text-[#62635F]">{detail}</p></div>)}</div></article></section>}
          <footer className="mt-10 border-t border-[#E4E9F0] pt-5 text-[10px] leading-5 text-[#98A3B3]">Black is the platform-owner console. It provides platform-wide operational metadata and release tracking; private customer business records remain in each customer's own workspace.</footer>
        </div>
      </div>
    </main>
  );
}

function ConfigStatus({ label, value, positive, negative }: { label: string; value?: boolean; positive: string; negative: string }) {
  const status = value === undefined ? "Unknown" : value ? positive : negative;
  const color = value === undefined ? "text-[#7B8799]" : value ? "text-[#247A52]" : "text-[#9A6A2D]";
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-xs">
      <span className="text-[#647287]">{label}</span>
      <span className={`text-right font-semibold ${color}`}>{status}</span>
    </div>
  );
}

function DirectoryPagination({ data, loading, onChange }: { data?: DirectoryPage; loading: boolean; onChange: (page: number) => void }) {
  if (!data) return null;
  const start = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const end = data.total === null ? null : Math.min(data.page * data.pageSize, data.total);
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF1F5] pt-4">
      <p className="text-xs text-[#62635F]">Showing {start}–{end ?? "—"} of {data.total ?? "an unknown number"} records</p>
      <div className="flex items-center gap-2">
        <button type="button" disabled={loading || data.page <= 1} onClick={() => onChange(data.page - 1)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#62635F] disabled:opacity-40">Previous</button>
        <span className="min-w-[84px] text-center text-xs tabular-nums text-[#62635F]">Page {data.page} of {data.totalPages ?? "—"}</span>
        <button type="button" disabled={loading || data.totalPages === null || data.page >= data.totalPages} onClick={() => onChange(data.page + 1)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#62635F] disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

function AccountTable({ rows }: { rows: AccountRow[] }) {
  if (!rows.length) return <p className="py-5 text-sm text-[#8A95A5]">No account records in this result.</p>;
  return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-[#98A3B3]"><tr><th className="py-2 pr-4">Email</th><th className="py-2 pr-4">Plan</th><th className="py-2 pr-4">Verified</th><th className="py-2 pr-4">Sessions</th><th className="py-2">Organizations</th></tr></thead><tbody>{rows.map((row)=><tr key={row.id} className="border-t border-[#EEF1F5]"><td className="py-3 pr-4 font-medium text-[#090A0C]">{row.email}</td><td className="py-3 pr-4 capitalize text-[#62635F]">{row.plan}</td><td className="py-3 pr-4">{row.emailVerified ? "Yes" : "No"}</td><td className="py-3 pr-4 tabular-nums">{row.activeSessions}</td><td className="py-3 tabular-nums">{row.organizationCount}</td></tr>)}</tbody></table></div>;
}
function OrganizationTable({ rows }: { rows: OrganizationRow[] }) {
  if (!rows.length) return <p className="py-5 text-sm text-[#8A95A5]">No organization records in this result.</p>;
  return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-[#98A3B3]"><tr><th className="py-2 pr-4">Organization</th><th className="py-2 pr-4">Owner</th><th className="py-2 pr-4">Type</th><th className="py-2">Members</th></tr></thead><tbody>{rows.map((row)=><tr key={row.id} className="border-t border-[#EEF1F5]"><td className="py-3 pr-4 font-medium text-[#090A0C]">{row.name}</td><td className="py-3 pr-4 text-[#62635F]">{row.ownerEmail}</td><td className="py-3 pr-4 capitalize text-[#62635F]">{row.type}</td><td className="py-3 tabular-nums">{row.members}</td></tr>)}</tbody></table></div>;
}
function StatusPill({ status }: { status: string }) {
  const style = status === "Live" ? "bg-[#E8F6EF] text-[#247A52]" : status === "Limited" ? "bg-[#FFF4E5] text-[#9A681D]" : status === "Release candidate" ? "bg-[#E6F4EF] text-[#047857]" : "bg-[#F0F2F5] text-[#697589]";
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${style}`}>{status}</span>;
}
function Workflow({ title, flow }: { title: string; flow: string }) {
  return <div className="rounded-xl bg-[#F8F8F6] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#62635F]">{title}</p><p className="mt-2 text-sm font-semibold leading-6 text-[#090A0C]">{flow}</p></div>;
}
function Unavailable() {
  return <p role="status" className="mt-4 rounded-xl bg-[#FFF4E5] p-4 text-sm text-[#8A5A16]">This directory is temporarily unavailable. No records have been deleted; refresh or inspect the protected service logs.</p>;
}
