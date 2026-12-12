import { createLazyFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CURRENCIES, type Currency } from "@/lib/currencies";
import {
  calculatePricing,
  calculateProjectContribution,
  formatDuration,
} from "@/lib/project-economics";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { BrandLogo } from "@/components/brand-logo";
import { DataTable } from "@/components/data-table";
import { buildMyDayActions } from "@/lib/my-day";
import { toCsv } from "@/lib/csv-export";
import { calculateQuotationTotals } from "@/lib/quotations";
import { buildQuotationInvoiceHtml } from "@/lib/quotation-invoice";

export const Route = createLazyFileRoute("/app")({ component: Workspace });


type WorkspaceIconName = "home" | "clients" | "projects" | "tasks" | "money" | "documents" | "more" | "commerce";

function WorkspaceIcon({ name }: { name: WorkspaceIconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" {...common}>
      {name === "home" && <><path d="m3.5 10 8.5-7 8.5 7"/><path d="M5.5 9v11h13V9M9.5 20v-6h5v6"/></>}
      {name === "clients" && <><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.4-3 2.3-4.5 5.5-4.5s5.1 1.5 5.5 4.5M16 5.5a3 3 0 0 1 0 5.8M17 14.5c2.1.4 3.3 1.9 3.5 4.5"/></>}
      {name === "projects" && <><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/></>}
      {name === "tasks" && <><path d="m4 7 2 2 3-3M12 7h8M4 16l2 2 3-3M12 16h8"/></>}
      {name === "money" && <><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.7-.8-1.8-1.2-3.3-1.2-1.8 0-3 .8-3 2s1 1.8 3 2.2 3 1 3 2.3-1.2 2.2-3.2 2.2c-1.4 0-2.7-.5-3.5-1.4M12 5.5v13"/></>}
      {name === "documents" && <><path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z"/><path d="M14 3.5V8h4M9 12h6M9 16h6"/></>}
      {name === "more" && <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/></>}{name === "commerce" && <><path d="M3 8h18l-1.5 12h-15L3 8Z"/><path d="M8 8a4 4 0 0 1 8 0M9 12v.01M15 12v.01"/></>}
    </svg>
  );
}

type Client = { id: number; name: string; email: string; company: string; phone?: string; notes?: string };
type Lead = { id: number; name: string; email: string; company: string; source: string; value: number; nextFollowUp: string; clientId?: number; assigneeEmail?: string; sourceSubmissionId?: string; phone?: string; sourceMessage?: string; status: "New" | "Qualified" | "Proposal" | "Won" | "Lost" };
type QuoteLineItem = { id: number; description: string; quantity: string; unitPrice: string };
type SavedProposal = { id: number; leadId: number | null; clientId?: number; client: string; clientEmail: string; clientCompany: string; contactName: string; project: string; deliverables: string; timeline: string; amount: number; terms: string; currency: Currency; status: "Draft" | "Sent" | "Accepted" | "Declined"; createdAt: string; sentAt?: string; acceptedAt?: string; projectId?: number; documentType?: "proposal" | "quotation"; quoteNumber?: string; lineItems?: { description: string; quantity: number; unitPrice: number; total: number }[]; subtotal?: number; discountAmount?: number; taxAmount?: number; validUntil?: string; invoiceNumber?: string; invoiceCreatedAt?: string };
type ProjectMilestone = { id: number; title: string; due: string; done: boolean };
type TaskPriority = "Low" | "Normal" | "High" | "Urgent";
type Project = {
  id: number;
  name: string;
  client: string;
  clientId?: number;
  status: string;
  value: number;
  due: string;
  paymentDue?: string;
  paid: number;
  estimatedHours?: number;
  scopeSummary?: string;
  includedRevisions?: number;
  usedRevisions?: number;
  milestones?: ProjectMilestone[];
};
type ScopeChange = {
  id: number;
  projectId: number;
  title: string;
  description: string;
  fee: number;
  hours: number;
  status: "Proposed" | "Approved" | "Declined";
  clientApprovalReference: string;
  createdAt: string;
  approvedAt: string | null;
};
type Expense = { id: number; label: string; amount: number; projectId?: number | null };
type PaymentRecord = { id: number; projectId: number; amount: number; date: string; method: string; note: string };
type WebsiteForm = { id: string; public_id: string; name: string; website_domain: string; verification_token: string; verified_at: string | null; is_active: number; created_at: string };
type WebsiteSubmission = { id: string; form_id: string; contact_name: string; email: string; company: string; phone: string; message: string; source_url: string; consent_given: number; status: string; client_id: number | null; created_at: string; form_name: string };
type WebsiteApiKey = { id: string; form_id: string; name: string; token_prefix: string; token_last_four: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
type CommerceOrder = { id: string; product_id: number; product_name: string; customer_name: string; customer_email: string; customer_note: string; amount: number; currency: string; payment_status: "unpaid" | "confirmed"; payment_reference: string; fulfillment_status: "pending" | "fulfilled" | "cancelled"; created_at: string; client_id: number | null };
type DigitalProduct = { id: number; name: string; description: string; category: string; kind: "Download" | "Template" | "Course" | "Audio & video" | "Software" | "Other"; price: number; currency: Currency; status: "Draft" | "Ready" | "Published"; createdAt: string; file?: { name: string; contentType: string; sizeBytes: number } };
type TimeEntry = {
  id: number;
  projectId: number;
  description: string;
  startedAt: string;
  endedAt: string | null;
  hourlyCostRate?: number;
};
type Task = { id: number; title: string; projectId: number | null; due: string; done: boolean; assigneeEmail?: string; priority?: TaskPriority; dependsOnTaskId?: number | null; recurrence?: "Weekly" | "Monthly" };
type SignedInAccount = { id: string; email: string; plan: string };
type Organization = { id: string; name: string; type: string; industry: string | null; role: "owner" | "admin" | "member"; isPersonal: boolean; createdAt: string };
type OrganizationInvitation = { id: string; email: string; role: "admin" | "member"; expires_at: number; created_at: string };
type OrganizationMember = { userId: string; email: string; role: "owner" | "admin" | "member"; joinedAt: string };
function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const csv = "\uFEFF" + toCsv(headers, rows);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const money = (n: number, currency: Currency = "USD") =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" || currency === "UGX" || currency === "TZS" ? 0 : 2,
  }).format(Number.isFinite(n) ? n : 0);
const inputClass = "fos-field";
const panelClass = "fos-card p-5 sm:p-6";
const localDateKey = (date = new Date()) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function Workspace() {
  const [section, setSection] = useState("Today");
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [leadView, setLeadView] = useState<"table" | "cards">("table");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [savedProposals, setSavedProposals] = useState<SavedProposal[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [newLead, setNewLead] = useState({ name: "", email: "", company: "", source: "Website", value: "", nextFollowUp: "" });
  const [projects, setProjects] = useState<Project[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [scopeChanges, setScopeChanges] = useState<ScopeChange[]>([]);
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>([]);
  const [commerceOrders, setCommerceOrders] = useState<CommerceOrder[]>([]);
  const [websiteForms, setWebsiteForms] = useState<WebsiteForm[]>([]);
  const [websiteSubmissions, setWebsiteSubmissions] = useState<WebsiteSubmission[]>([]);
  const [websiteApiKeys, setWebsiteApiKeys] = useState<WebsiteApiKey[]>([]);
  const [websiteIssuedApiKey, setWebsiteIssuedApiKey] = useState<{ formId: string; token: string; name: string } | null>(null);
  const [websiteConnectionName, setWebsiteConnectionName] = useState("");
  const [websiteConnectionDomain, setWebsiteConnectionDomain] = useState("");
  const [websiteConnectBusy, setWebsiteConnectBusy] = useState(false);
  const [websiteConnectError, setWebsiteConnectError] = useState("");
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderActionBusyId, setOrderActionBusyId] = useState("");
  const [productInput, setProductInput] = useState({ name: "", description: "", category: "", kind: "Download" as DigitalProduct["kind"], price: "" });
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productFileBusyId, setProductFileBusyId] = useState<number | null>(null);
  const [notificationReadIds, setNotificationReadIds] = useState<string[]>([]);
  const [mutedNotificationCategories, setMutedNotificationCategories] = useState<string[]>([]);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [proposalShareInfo, setProposalShareInfo] = useState<Record<number, { url: string; expiresAt: number; emailSent: boolean; statusUpdated: boolean }>>({});
  const [proposalShareBusyId, setProposalShareBusyId] = useState<number | null>(null);
  const [proposalShareError, setProposalShareError] = useState("");
  const [proposalShareStatuses, setProposalShareStatuses] = useState<Record<number, { expiresAt: number; viewCount: number; responseStatus: "accepted" | "declined" | null; revoked: boolean; expired: boolean }>>({});
  const [paymentInputs, setPaymentInputs] = useState<Record<number, { amount: string; date: string; method: string; note: string }>>({});
  const [clockNow, setClockNow] = useState(Date.now());
  const [taskInput, setTaskInput] = useState({ title: "", projectId: "", due: "", assigneeEmail: "", priority: "Normal" as TaskPriority, dependsOnTaskId: "", recurrence: "" as "" | "Weekly" | "Monthly" });
  const [milestoneInputs, setMilestoneInputs] = useState<Record<number, { title: string; due: string }>>({});
  const [timeInput, setTimeInput] = useState({ projectId: "", description: "" });
  const [scopeChangeInput, setScopeChangeInput] = useState({
    projectId: "",
    title: "",
    description: "",
    fee: "",
    hours: "",
  });
  const [approvalEvidence, setApprovalEvidence] = useState<Record<number, string>>({});
  const [currency, setCurrency] = useState<Currency>("USD");
  const [ready, setReady] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [localDataValid, setLocalDataValid] = useState(true);
  const [account, setAccount] = useState<SignedInAccount | null>(null);
  const [accountServices, setAccountServices] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState("");
  const [organizationModalOpen, setOrganizationModalOpen] = useState(false);
  const [organizationSaving, setOrganizationSaving] = useState(false);
  const [organizationError, setOrganizationError] = useState("");
  const [newOrganization, setNewOrganization] = useState({ name: "", type: "business", industry: "" });
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [memberError, setMemberError] = useState("");
  const [memberBusyId, setMemberBusyId] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member">("member");
  const [inviteSaving, setInviteSaving] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [inviteEmailSent, setInviteEmailSent] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudResolved, setCloudResolved] = useState(false);
  const [cloudConflict, setCloudConflict] = useState(false);
  const [backupExported, setBackupExported] = useState(false);
  const [networkOnline, setNetworkOnline] = useState(true);
  const [syncFailed, setSyncFailed] = useState(false);
  const [localRecoveryFailed, setLocalRecoveryFailed] = useState(false);
  const [syncRetryNonce, setSyncRetryNonce] = useState(0);
  const [connectionRetryNonce, setConnectionRetryNonce] = useState(0);
  const cloudVersionRef = useRef<number | null>(null);
  const cloudSaveInFlightRef = useRef(false);
  const cloudSavePendingRef = useRef(false);
  const workspaceSessionRef = useRef(0);
  const [cloudStatus, setCloudStatus] = useState("Checking account and cloud storage…");
  const [rateInputs, setRateInputs] = useState({
    monthlyPay: "4200",
    expenses: "650",
    hours: "90",
    projectHours: "24",
    contingency: "15",
    targetMargin: "20",
  });
  const [newClient, setNewClient] = useState({ name: "", email: "", company: "", phone: "" });
  const [newProject, setNewProject] = useState({
    name: "",
    client: "",
    value: "",
    due: "",
    paymentDue: "",
    estimatedHours: "",
    scopeSummary: "",
    includedRevisions: "2",
  });
  const [expenseInput, setExpenseInput] = useState({ label: "", amount: "", projectId: "" });
  const [proposal, setProposal] = useState({
    documentType: "proposal" as "proposal" | "quotation",
    client: "",
    clientEmail: "",
    project: "",
    deliverables: "",
    timeline: "",
    amount: "",
    terms: "",
    leadId: "",
    clientId: "",
    lineItems: [{ id: 1, description: "", quantity: "1", unitPrice: "" }] as QuoteLineItem[],
    discountPercent: "0",
    taxPercent: "0",
    validUntil: "",
    quoteNumber: "",
  });
  const [notice, setNotice] = useState("Loading your workspace…");
  const activeOrganization = organizations.find((organization) => organization.id === activeOrganizationId) ?? null;
  const quotationTotals = calculateQuotationTotals(proposal.lineItems || [], proposal.discountPercent || 0, proposal.taxPercent || 0, ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2);
  const quotationSubtotal = quotationTotals.subtotal;
  const quotationDiscountPercent = quotationTotals.discountPercent;
  const quotationTaxPercent = quotationTotals.taxPercent;
  const quotationDiscount = quotationTotals.discountAmount;
  const quotationTax = quotationTotals.taxAmount;
  const quotationTotal = quotationTotals.total;
  const workspaceStorageKey = (organizationId = activeOrganizationId) =>
    `core-workspace-v2:${account?.id || ""}:${organizationId}`;

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (response.status === 401) {
          window.location.replace("/account?next=/app");
          return;
        }
        if (!response.ok) throw new Error("Account access could not be verified.");
        const payload = await response.json();
        if (!payload.user || payload.user.plan === "demo") {
          window.location.replace("/account?next=/app");
          return;
        }
        if (active) {
          setAccount(payload.user);
          setAccessChecked(true);
        }
      } catch {
        if (active) {
          setAuthError("We could not verify your account. Refresh the page or sign in again.");
          setAccessChecked(true);
        }
      }
    }
    void checkAccess();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!accessChecked || !account) return;
    let active = true;
    fetch("/api/organizations", { cache: "no-store" }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Organizations could not be loaded.");
      if (active) {
        const list = Array.isArray(payload.organizations) ? payload.organizations as Organization[] : [];
        setOrganizations(list);
        const savedSelection = localStorage.getItem(`core-active-organization:${account.id}`);
        const selected = list.find((organization) => organization.id === savedSelection)
          ?? list.find((organization) => organization.isPersonal)
          ?? list[0];
        if (selected) {
          setActiveOrganizationId(selected.id);
          localStorage.setItem(`core-active-organization:${account.id}`, selected.id);
        }
      }
    }).catch((error) => { if (active) setOrganizationError(error instanceof Error ? error.message : "Organizations could not be loaded."); });
    return () => { active = false; };
  }, [accessChecked, account?.id]);

  useEffect(() => {
    if (activeOrganization?.role !== "owner") setInviteRole("member");
  }, [activeOrganizationId, activeOrganization?.role]);

  useEffect(() => {
    if (!activeOrganizationId || !activeOrganization || activeOrganization.isPersonal) { setMembers([]); return; }
    let active = true;
    fetch(`/api/organizations/members?organizationId=${encodeURIComponent(activeOrganizationId)}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Members could not be loaded.");
        if (active) setMembers(Array.isArray(payload.members) ? payload.members : []);
      })
      .catch((error) => { if (active) setMemberError(error instanceof Error ? error.message : "Members could not be loaded."); });
    return () => { active = false; };
  }, [organizationModalOpen, activeOrganizationId, activeOrganization?.isPersonal]);


  useEffect(() => {
    if (section !== "Proposals" || !activeOrganizationId) return;
    let active = true;
    fetch("/api/proposals/share?organizationId=" + encodeURIComponent(activeOrganizationId), { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Proposal link activity could not be loaded.");
        if (!active) return;
        const latest: Record<number, { expiresAt: number; viewCount: number; responseStatus: "accepted" | "declined" | null; revoked: boolean; expired: boolean }> = {};
        for (const share of Array.isArray(payload.shares) ? payload.shares : []) {
          const id = Number(share.proposalId);
          if (!latest[id]) latest[id] = { expiresAt: Number(share.expiresAt), viewCount: Number(share.viewCount) || 0, responseStatus: share.responseStatus || null, revoked: Boolean(share.revoked), expired: Boolean(share.expired) };
        }
        setProposalShareStatuses(latest);
      })
      .catch(() => { if (active) setProposalShareError("Proposal link activity is temporarily unavailable."); });
    return () => { active = false; };
  }, [section, activeOrganizationId, proposalShareInfo]);

  useEffect(() => {
    if (!organizationModalOpen || !activeOrganizationId || !activeOrganization || !["owner", "admin"].includes(activeOrganization.role)) return;
    let active = true;
    fetch(`/api/organizations/invitations?organizationId=${encodeURIComponent(activeOrganizationId)}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Invitations could not be loaded.");
        if (active) setInvitations(Array.isArray(payload.invitations) ? payload.invitations : []);
      })
      .catch((error) => { if (active) setInviteError(error instanceof Error ? error.message : "Invitations could not be loaded."); });
    return () => { active = false; };
  }, [organizationModalOpen, activeOrganizationId, activeOrganization?.role]);

  async function inviteMember() {
    if (!activeOrganizationId || inviteSaving) return;
    setInviteSaving(true); setInviteError(""); setInviteLink(""); setInviteEmailSent(false);
    try {
      const response = await fetch("/api/organizations/invitations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, email: inviteEmail, role: inviteRole }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Invitation could not be sent.");
      setInvitations((current) => [payload.invitation, ...current.filter((item) => item.id !== payload.invitation.id)]);
      setInviteLink(payload.inviteUrl || ""); setInviteEmailSent(Boolean(payload.emailSent)); setInviteEmail("");
    } catch (error) { setInviteError(error instanceof Error ? error.message : "Invitation could not be sent."); }
    finally { setInviteSaving(false); }
  }

  async function updateMemberRole(member: OrganizationMember, role: "admin" | "member") {
    if (!activeOrganizationId) return;
    setMemberBusyId(member.userId); setMemberError("");
    try {
      const response = await fetch("/api/organizations/members", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, userId: member.userId, role }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Member role could not be updated.");
      setMembers((current) => current.map((item) => item.userId === member.userId ? { ...item, role } : item));
    } catch (error) { setMemberError(error instanceof Error ? error.message : "Member role could not be updated."); }
    finally { setMemberBusyId(""); }
  }

  async function removeOrganizationMember(member: OrganizationMember) {
    if (!activeOrganizationId || !confirm(`Remove ${member.email} from this organization? They will lose access to its workspace.`)) return;
    setMemberBusyId(member.userId); setMemberError("");
    try {
      const response = await fetch("/api/organizations/members", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, userId: member.userId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Member could not be removed.");
      setMembers((current) => current.filter((item) => item.userId !== member.userId));
    } catch (error) { setMemberError(error instanceof Error ? error.message : "Member could not be removed."); }
    finally { setMemberBusyId(""); }
  }

  async function revokeInvitation(invitationId: string) {
    setInviteError("");
    try {
      const response = await fetch("/api/organizations/invitations", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Invitation could not be revoked.");
      setInvitations((current) => current.filter((item) => item.id !== invitationId));
    } catch (error) { setInviteError(error instanceof Error ? error.message : "Invitation could not be revoked."); }
  }

  async function inviteMemberCopyLink() {
    if (!inviteLink) return;
    try { await navigator.clipboard.writeText(inviteLink); setNotice("Invitation link copied."); }
    catch { setInviteError("Copy was blocked by the browser. Select and copy the invitation link manually."); }
  }

  async function createOrganization() {
    if (organizationSaving || newOrganization.name.trim().length < 2) return;
    setOrganizationError(""); setOrganizationSaving(true);
    try {
      const response = await fetch("/api/organizations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newOrganization) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Organization could not be created.");
      setOrganizations((current) => [...current, payload.organization].sort((a, b) => Number(b.isPersonal) - Number(a.isPersonal) || a.name.localeCompare(b.name)));
      setNewOrganization({ name: "", type: "business", industry: "" });
      setOrganizationModalOpen(false);
      switchOrganization(payload.organization.id);
      setNotice("Organization created.");
    } catch (error) { setOrganizationError(error instanceof Error ? error.message : "Organization could not be created."); }
    finally { setOrganizationSaving(false); }
  }

  function switchOrganization(organizationId: string) {
    if (!organizationId || organizationId === activeOrganizationId) {
      setOrganizationModalOpen(false);
      return;
    }
    if (account) localStorage.setItem(`core-active-organization:${account.id}`, organizationId);
    workspaceSessionRef.current += 1;
    setCloudReady(false);
    setCloudResolved(false);
    setCloudConflict(false);
    setSyncFailed(false);
    setLocalRecoveryFailed(false);
    setLocalDataValid(true);
    cloudVersionRef.current = null;
    setReady(false);
    setActiveOrganizationId(organizationId);
    setOrganizationModalOpen(false);
    setNotice("Switching workspace…");
  }

  useEffect(() => {
    if (!accessChecked || !activeOrganizationId) return;
    try {
      setLocalDataValid(true);
      setClients([]);
      setSelectedClientId(null);
      setLeads([]);
      setSavedProposals([]);
      setProjects([]);
      setExpenses([]);
      setTasks([]);
      setTimeEntries([]);
      setScopeChanges([]);
      setPaymentRecords([]);
      setDigitalProducts([]);
      setProductInput({ name: "", description: "", category: "", kind: "Download", price: "" });
      setEditingProductId(null);
      setNotificationReadIds([]);
      setMutedNotificationCategories([]);
      setCurrency("USD");
      setRateInputs({ monthlyPay: "4200", expenses: "650", hours: "90", projectHours: "24", contingency: "15", targetMargin: "20" });
      setProposal({ documentType: "proposal", client: "", clientEmail: "", project: "", deliverables: "", timeline: "", amount: "", terms: "", leadId: "", clientId: "", lineItems: [{ id: 1, description: "", quantity: "1", unitPrice: "" }], discountPercent: "0", taxPercent: "0", validUntil: "", quoteNumber: "" });
      const workspaceKey = workspaceStorageKey();
      const legacyPersonalKey = `core-workspace-v2:${account?.id || ""}`;
      const raw = localStorage.getItem(workspaceKey)
        ?? (activeOrganization?.isPersonal ? localStorage.getItem(legacyPersonalKey) : null);
      if (raw) {
        const data = JSON.parse(raw);
        if (!validWorkspaceData(data)) {
          setLocalDataValid(false);
          setNotice(
            "Saved workspace data could not be validated. It has not been overwritten. Import a valid backup or reset this workspace.",
          );
          return;
        }
        setClients(data.clients);
        setLeads(Array.isArray(data.leads) ? data.leads : []);
        setSavedProposals(Array.isArray(data.savedProposals) ? data.savedProposals : []);
        setProjects(data.projects);
        setExpenses(data.expenses);
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
        setTimeEntries(Array.isArray(data.timeEntries) ? data.timeEntries : []);
        setScopeChanges(Array.isArray(data.scopeChanges) ? data.scopeChanges : []);
        setPaymentRecords(Array.isArray(data.paymentRecords) ? data.paymentRecords : []);
        setDigitalProducts(Array.isArray(data.digitalProducts) ? data.digitalProducts : []);
        setNotificationReadIds(Array.isArray(data.notificationReadIds) ? data.notificationReadIds : []);
        setMutedNotificationCategories(Array.isArray(data.mutedNotificationCategories) ? data.mutedNotificationCategories : []);
        if (data.currency) setCurrency(data.currency);
        if (data.rateInputs) setRateInputs(data.rateInputs);
        if (data.proposal) setProposal(data.proposal);
      }
      setNotice("");
    } catch {
      setLocalDataValid(false);
      setNotice(
        "Your saved workspace could not be read. It has not been overwritten. Restore a valid backup or reset the workspace.",
      );
    } finally {
      setReady(true);
    }
  }, [accessChecked, account?.id, activeOrganizationId]);

  useEffect(() => {
    if (!ready || !cloudResolved || !localDataValid || !activeOrganizationId) return;
    try {
      localStorage.setItem(
        `core-workspace-v2:${account?.id || ""}:${activeOrganizationId}`,
        JSON.stringify({
          clients,
          leads,
          savedProposals,
          projects,
          expenses,
          tasks,
          timeEntries,
          scopeChanges,
          paymentRecords,
          digitalProducts,
          notificationReadIds,
          mutedNotificationCategories,
          currency,
          rateInputs,
          proposal,
        }),
      );
      setLocalRecoveryFailed(false);
    } catch {
      setLocalRecoveryFailed(true);
      setCloudStatus("This browser could not save its local recovery copy. Free storage space before continuing.");
    }
  }, [
    clients,
    leads,
    savedProposals,
    projects,
    expenses,
    tasks,
    timeEntries,
    scopeChanges,
    paymentRecords,
    digitalProducts,
    notificationReadIds,
    mutedNotificationCategories,
    currency,
    rateInputs,
    proposal,
    ready,
    localDataValid,
    cloudResolved,
    account?.id,
    activeOrganizationId,
  ]);

  useEffect(() => {
    const handleOffline = () => {
      setNetworkOnline(false);
      setSyncFailed(true);
      setCloudStatus("You are offline. Changes are saved on this device and will sync when the connection returns.");
    };
    const handleOnline = () => {
      setNetworkOnline(true);
      if (cloudReady) setSyncRetryNonce((value) => value + 1);
      else setConnectionRetryNonce((value) => value + 1);
    };
    setNetworkOnline(navigator.onLine);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [cloudReady]);

  useEffect(() => {
    if (!ready || !accessChecked || !activeOrganizationId) return;
    let active = true;
    let canSync = false;
    async function connectCloud() {
      try {
        if (!account || !active) return;
        // Authentication was already verified by checkAccess(). Reuse that
        // session state and load the status + authorized workspace concurrently
        // instead of performing a second /api/auth/me round trip on every refresh.
        const [systemResponse, cloudResponse] = await Promise.all([
          fetch("/api/system/status", { cache: "no-store" }),
          fetch(`/api/workspace?organizationId=${encodeURIComponent(activeOrganizationId)}`, { cache: "no-store" }),
        ]);
        const system = systemResponse.ok ? await systemResponse.json() : {};
        if (active) setAccountServices(Boolean(system.passwordLoginEnabled));
        if (!system.cloudWorkspaceEnabled) {
          if (active) setCloudStatus("Cloud sync is unavailable.");
          return;
        }
        if (!cloudResponse.ok) {
          if (cloudResponse.status === 401 || cloudResponse.status === 403) {
            if (active) setCloudStatus("Your records are saved on this device.");
            return;
          }
          throw new Error("Your account is signed in, but cloud storage is unavailable.");
        }
        const cloud = await cloudResponse.json();
        if (cloud.updatedAt && cloud.data && typeof cloud.data === "object") {
          if (!validWorkspaceData(cloud.data)) {
            setCloudStatus(
              "Cloud data failed validation. Your browser copy was preserved and no overwrite was attempted.",
            );
            return;
          }
          cloudVersionRef.current = Number.isSafeInteger(cloud.version) ? cloud.version : 1;
          // Cloud is the single source of truth for a signed-in organization.
          // Browser storage is a cache, not a second competing workspace.
          localStorage.removeItem(workspaceStorageKey(activeOrganizationId));
          if (activeOrganization?.isPersonal) {
            localStorage.removeItem(`core-workspace-v2:${account.id}`);
          }
          localStorage.removeItem("core-workspace-v2");
          const data = cloud.data;
          setLocalDataValid(true);
          setClients(data.clients);
          setLeads(Array.isArray(data.leads) ? data.leads : []);
        setSavedProposals(Array.isArray(data.savedProposals) ? data.savedProposals : []);
          setProjects(data.projects);
          setExpenses(data.expenses);
          setTasks(Array.isArray(data.tasks) ? data.tasks : []);
          setTimeEntries(Array.isArray(data.timeEntries) ? data.timeEntries : []);
          setScopeChanges(Array.isArray(data.scopeChanges) ? data.scopeChanges : []);
        setPaymentRecords(Array.isArray(data.paymentRecords) ? data.paymentRecords : []);
        setDigitalProducts(Array.isArray(data.digitalProducts) ? data.digitalProducts : []);
        setNotificationReadIds(Array.isArray(data.notificationReadIds) ? data.notificationReadIds : []);
        setMutedNotificationCategories(Array.isArray(data.mutedNotificationCategories) ? data.mutedNotificationCategories : []);
          if (data.currency) setCurrency(data.currency);
          if (data.rateInputs) setRateInputs(data.rateInputs);
          if (data.proposal) setProposal(data.proposal);
        } else {
          let rawLocal = localStorage.getItem(workspaceStorageKey(activeOrganizationId))
            ?? (activeOrganization?.isPersonal ? localStorage.getItem(`core-workspace-v2:${account.id}`) : null);
          if (!rawLocal) {
            const legacyLocal = localStorage.getItem("core-workspace-v2");
            if (legacyLocal && confirm("A workspace from before account sign-in was found on this device. Does this data belong to you? Choose OK to import it into your private account, or Cancel to keep it separate.")) {
              rawLocal = legacyLocal;
            }
          }
          const local = rawLocal
            ? JSON.parse(rawLocal)
            : {
                clients: [],
                leads: [],
                savedProposals: [],
                projects: [],
                expenses: [],
                tasks: [],
                timeEntries: [],
                scopeChanges: [],
                paymentRecords: [],
                digitalProducts: [],
                notificationReadIds: [],
                mutedNotificationCategories: [],
                currency: "USD",
                rateInputs: {
                  monthlyPay: "4200",
                  expenses: "650",
                  hours: "90",
                  projectHours: "24",
                  contingency: "15",
                  targetMargin: "20",
                },
                proposal: {
                  client: "",
                  project: "",
                  deliverables: "",
                  timeline: "",
                  amount: "",
                  terms: "",
                  leadId: "",
                },
              };
          if (!validWorkspaceData(local)) {
            setCloudStatus("The local workspace failed validation and was not uploaded.");
            return;
          }
          const upload = await fetch("/api/workspace", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ data: local, expectedVersion: null, organizationId: activeOrganizationId }),
          });
          const uploaded = await upload.json();
          if (!upload.ok) {
            if (upload.status === 409) {
              cloudVersionRef.current = Number.isSafeInteger(uploaded.currentVersion) ? uploaded.currentVersion : null;
              setBackupExported(false);
              setCloudConflict(true);
              setCloudStatus("A cloud workspace appeared while this device was connecting. Your device copy was preserved.");
              return;
            }
            throw new Error(uploaded.error || "Could not move this browser's workspace to your cloud account.");
          }
          cloudVersionRef.current = Number.isSafeInteger(uploaded.version) ? uploaded.version : 1;
        }
        canSync = true;
        if (active) {
          setSyncFailed(false);
          setCloudStatus("Cloud workspace connected · Changes sync automatically.");
        }
      } catch (error) {
        if (active) {
          setSyncFailed(true);
          setCloudStatus(
            error instanceof Error ? error.message : "Cloud sync is temporarily unavailable.",
          );
        }
      } finally {
        if (active) {
          setCloudReady(canSync);
          setCloudResolved(true);
        }
      }
    }
    void connectCloud();
    return () => {
      active = false;
    };
  }, [ready, accessChecked, connectionRetryNonce, activeOrganizationId, account?.id]);

  useEffect(() => {
    if (!ready || !cloudReady || !account || !networkOnline || cloudConflict) return;
    const timer = window.setTimeout(async () => {
      if (cloudSaveInFlightRef.current) {
        cloudSavePendingRef.current = true;
        return;
      }
      cloudSaveInFlightRef.current = true;
      const saveSession = workspaceSessionRef.current;
      const saveOrganizationId = activeOrganizationId;
      try {
        const response = await fetch("/api/workspace", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: saveOrganizationId,
            expectedVersion: cloudVersionRef.current,
            data: {
              clients,
              leads,
              savedProposals,
              projects,
              expenses,
              tasks,
              timeEntries,
              scopeChanges,
              paymentRecords,
              digitalProducts,
              notificationReadIds,
              mutedNotificationCategories,
              currency,
              rateInputs,
              proposal,
            },
          }),
        });
        const saved = await response.json();
        if (saveSession !== workspaceSessionRef.current) return;
        if (response.status === 409) {
          setCloudReady(false);
          setBackupExported(false);
          setCloudConflict(true);
          setCloudStatus("A newer workspace was saved on another device. Your pending changes remain on this device until you choose how to resolve the conflict.");
          return;
        }
        if (!response.ok)
          throw new Error(
            response.status === 413
              ? "Cloud workspace limit reached. Export a backup before removing older records."
              : saved.error || "Cloud sync failed. Your browser copy is still saved.",
          );
        cloudVersionRef.current = Number.isSafeInteger(saved.version) ? saved.version : cloudVersionRef.current;
        setSyncFailed(false);
        setCloudStatus("Cloud workspace connected · All changes saved.");
      } catch (error) {
        if (saveSession === workspaceSessionRef.current) {
          setSyncFailed(true);
          setCloudStatus(
            error instanceof Error
              ? error.message
              : "Cloud sync failed. Your browser copy is still saved.",
          );
        }
      } finally {
        cloudSaveInFlightRef.current = false;
        if (cloudSavePendingRef.current) {
          cloudSavePendingRef.current = false;
          setSyncRetryNonce((value) => value + 1);
        }
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    clients,
    leads,
    savedProposals,
    projects,
    expenses,
    tasks,
    timeEntries,
    scopeChanges,
    paymentRecords,
    digitalProducts,
    notificationReadIds,
    mutedNotificationCategories,
    currency,
    rateInputs,
    proposal,
    ready,
    cloudReady,
    cloudConflict,
    account,
    networkOnline,
    syncRetryNonce,
    activeOrganizationId,
  ]);


  useEffect(() => {
    if (!ready || !activeOrganizationId || section !== "Website Connect") return;
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/website/connect?organizationId=" + encodeURIComponent(activeOrganizationId));
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Website connections could not be loaded.");
        if (active) {
          setWebsiteForms(payload.forms || []);
          setWebsiteSubmissions(payload.submissions || []);
          const keyLists = await Promise.all((payload.forms || []).map(async (form: WebsiteForm) => {
            const keyResponse = await fetch("/api/website/credentials?organizationId=" + encodeURIComponent(activeOrganizationId) + "&formId=" + encodeURIComponent(form.id));
            const keyPayload = await keyResponse.json();
            if (!keyResponse.ok) throw new Error(keyPayload.error || "API credentials could not be loaded.");
            return (keyPayload.keys || []).map((key: Omit<WebsiteApiKey, "form_id">) => ({ ...key, form_id: form.id }));
          }));
          if (active) { setWebsiteApiKeys(keyLists.flat()); setWebsiteConnectError(""); }
        }
      } catch (error) {
        if (active) setWebsiteConnectError(error instanceof Error ? error.message : "Website connections could not be loaded.");
      }
    })();
    return () => { active = false; };
  }, [ready, activeOrganizationId, section]);

  const pricing = calculatePricing({
    monthlyIncomeTarget: rateInputs.monthlyPay,
    monthlyOverhead: rateInputs.expenses,
    billableHours: rateInputs.hours,
    projectHours: rateInputs.projectHours,
    contingencyPercent: rateInputs.contingency,
    targetMarginPercent: rateInputs.targetMargin ?? "20",
  });
  const hourlyFloor = pricing.loadedHourlyCost;
  const projectCostWithBuffer = pricing.projectCostWithBuffer;
  const quote = pricing.suggestedQuote;
  const getProjectValue = (project: Project) =>
    project.value +
    scopeChanges
      .filter((change) => change.projectId === project.id && change.status === "Approved")
      .reduce((total, change) => total + change.fee, 0);
  const getProjectHourBudget = (project: Project) =>
    (project.estimatedHours || 0) +
    scopeChanges
      .filter((change) => change.projectId === project.id && change.status === "Approved")
      .reduce((total, change) => total + change.hours, 0);
  const totalValue = projects.reduce((s, p) => s + getProjectValue(p), 0);
  const collected = projects.reduce((s, p) => s + p.paid, 0);
  const outstanding = totalValue - collected;
  const costTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const activeProjects = projects.filter((p) => p.status !== "Completed").length;
  const activeTimer = timeEntries.find((entry) => !entry.endedAt) ?? null;
  const nav = [
    { group: "OVERVIEW", label: "My Day", target: "Today", icon: "home" },
    { group: "CUSTOMERS", label: "Leads", target: "Leads", icon: "clients" },
    { group: "CUSTOMERS", label: "Clients", target: "Clients", icon: "clients" },
    { group: "CUSTOMERS", label: "Documents", target: "Proposals", icon: "documents" },
    { group: "CUSTOMERS", label: "Activity", target: "History", icon: "documents" },
    { group: "DELIVERY", label: "Projects", target: "Projects", icon: "projects" },
    { group: "DELIVERY", label: "Tasks", target: "Tasks", icon: "tasks" },
    { group: "BUSINESS", label: "Money", target: "Time & Profit", icon: "money" },
    { group: "BUSINESS", label: "Commerce", target: "Commerce", icon: "commerce" },
    { group: "SETUP", label: "More tools", target: "More", icon: "more" },
  ] as const;
  const sectionDescriptions: Record<string, string> = {
    Today: "Your next actions, follow-ups and work that needs attention.",
    Leads: "Track potential customers and move the right opportunities forward.",
    Clients: "Keep customer details, relationships and work history together.",
    History: "See the activity and decisions recorded across this workspace.",
    Projects: "Plan delivery, budgets, milestones and client commitments.",
    Tasks: "Know what needs doing, who owns it and when it is due.",
    "Time & Profit": "Understand time, costs, payments and project contribution.",
    Pricing: "Set a sustainable rate and estimate project pricing.",
    Proposals: "Prepare proposals and quotations, then track client decisions.",
    Commerce: "Manage products, storefront orders, payment records and fulfilment.",
    More: "Manage the tools and settings that support your workspace.",
  };
  const activeNavTarget = section === "Today" ? "Today"
    : section === "Leads" ? "Leads"
    : section === "Clients" ? "Clients"
    : section === "History" ? "History"
    : section === "Projects" ? "Projects"
    : section === "Tasks" ? "Tasks"
    : section === "Time & Profit" || section === "Pricing" ? "Time & Profit"
    : section === "Proposals" ? "Proposals"
    : section === "Commerce" ? "Commerce"
    : "More";
  const mobileNavTarget = ["Today", "Leads", "Clients", "History", "Projects", "Tasks", "Commerce"].includes(section) ? section : "More";
  const entrySeconds = (entry: TimeEntry) => {
    const start = Date.parse(entry.startedAt);
    const end = entry.endedAt ? Date.parse(entry.endedAt) : clockNow;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
    return Math.max(0, Math.floor((end - start) / 1000));
  };
  const projectMetrics = (project: Project) => {
    const entries = timeEntries.filter((entry) => entry.projectId === project.id);
    const seconds = entries.reduce((total, entry) => total + entrySeconds(entry), 0);
    const hours = seconds / 3600;
    const directCosts = expenses
      .filter((expense) => expense.projectId === project.id)
      .reduce((total, expense) => total + expense.amount, 0);
    const economics = calculateProjectContribution({
      projectValue: getProjectValue(project),
      directCosts,
      fallbackHourlyCostRate: hourlyFloor,
      timeEntries: entries.map((entry) => ({
        seconds: entrySeconds(entry),
        hourlyCostRate: entry.hourlyCostRate,
      })),
    });
    return {
      seconds,
      hours,
      directCosts,
      labourCost: economics.labourCost,
      totalCost: economics.totalCost,
      contribution: economics.contribution,
      margin: economics.contributionMargin,
      remainingHours: Math.max(0, getProjectHourBudget(project) - hours),
    };
  };
  const totalTrackedSeconds = timeEntries.reduce((total, entry) => total + entrySeconds(entry), 0);

  const notificationToday = localDateKey();
  const notificationWeekEndDate = new Date(notificationToday + "T12:00:00");
  notificationWeekEndDate.setDate(notificationWeekEndDate.getDate() + 7);
  const notificationWeekEnd = notificationWeekEndDate.getFullYear() + "-" + String(notificationWeekEndDate.getMonth() + 1).padStart(2, "0") + "-" + String(notificationWeekEndDate.getDate()).padStart(2, "0");
  const notificationItems = [
    ...tasks.filter((task) => !task.done && task.due && task.due <= notificationWeekEnd).map((task) => ({
      id: "task-due-" + task.id + "-" + task.due,
      category: "Tasks",
      title: task.due < notificationToday ? "Task overdue" : task.due === notificationToday ? "Task due today" : "Task due soon",
      detail: task.title + (task.assigneeEmail ? " · Assigned to " + task.assigneeEmail : " · Unassigned"),
      target: "Tasks",
      date: task.due,
      priority: task.due < notificationToday ? 0 : 1,
    })),
    ...tasks.filter((task) => !task.done && task.assigneeEmail).map((task) => ({
      id: "task-assigned-" + task.id + "-" + task.assigneeEmail,
      category: "Tasks",
      title: "Task assigned",
      detail: task.title + " · " + task.assigneeEmail,
      target: "Tasks",
      date: "",
      priority: 2,
    })),
    ...leads.filter((lead) => !["Won", "Lost"].includes(lead.status) && lead.nextFollowUp && lead.nextFollowUp <= notificationWeekEnd).map((lead) => ({
      id: "lead-followup-" + lead.id + "-" + lead.nextFollowUp,
      category: "Sales",
      title: lead.nextFollowUp < notificationToday ? "Lead follow-up overdue" : lead.nextFollowUp === notificationToday ? "Lead follow-up today" : "Lead follow-up soon",
      detail: lead.name + (lead.company ? " · " + lead.company : ""),
      target: "Leads",
      date: lead.nextFollowUp,
      priority: lead.nextFollowUp < notificationToday ? 0 : 1,
    })),
    ...projects.filter((project) => project.status !== "Completed" && project.due && project.due <= notificationWeekEnd).map((project) => ({
      id: "project-deadline-" + project.id + "-" + project.due,
      category: "Projects",
      title: project.due < notificationToday ? "Project deadline passed" : project.due === notificationToday ? "Project due today" : "Project deadline soon",
      detail: project.name + " · " + project.client,
      target: "Projects",
      date: project.due,
      priority: project.due < notificationToday ? 0 : 1,
    })),
    ...projects.flatMap((project) => (project.milestones || []).filter((milestone) => !milestone.done && milestone.due && milestone.due <= notificationWeekEnd).map((milestone) => ({
      id: "milestone-due-" + project.id + "-" + milestone.id + "-" + milestone.due,
      category: "Projects",
      title: milestone.due < notificationToday ? "Milestone overdue" : milestone.due === notificationToday ? "Milestone due today" : "Milestone due soon",
      detail: project.name + " · " + milestone.title,
      target: "Projects",
      date: milestone.due,
      priority: milestone.due < notificationToday ? 0 : 1,
    }))),
    ...scopeChanges.filter((change) => change.status === "Proposed").map((change) => ({
      id: "scope-review-" + change.id,
      category: "Projects",
      title: "Scope change awaiting review",
      detail: change.title + " · " + (projects.find((project) => project.id === change.projectId)?.name || "Project"),
      target: "Scope Control",
      date: change.createdAt.slice(0, 10),
      priority: 1,
    })),
    ...projects.filter((project) => project.paymentDue && project.paymentDue < notificationToday && getProjectValue(project) > project.paid).map((project) => ({
      id: "payment-overdue-" + project.id + "-" + project.paymentDue,
      category: "Finance",
      title: "Payment follow-up overdue",
      detail: project.client + " · " + project.name + " · " + money(Math.max(0, getProjectValue(project) - project.paid), currency) + " outstanding",
      target: "Projects",
      date: project.paymentDue || "",
      priority: 0,
    })),
    ...savedProposals.filter((proposal) => proposal.status === "Accepted" && proposal.acceptedAt).map((proposal) => ({
      id: "proposal-accepted-" + proposal.id + "-" + proposal.acceptedAt,
      category: "Proposals",
      title: "Proposal accepted",
      detail: proposal.project + " · " + proposal.client,
      target: "Proposals",
      date: proposal.acceptedAt || "",
      priority: 1,
    })),
    ...savedProposals.filter((proposal) => proposal.status === "Sent" && proposal.sentAt).map((proposal) => ({
      id: "proposal-sent-" + proposal.id + "-" + proposal.sentAt,
      category: "Proposals",
      title: "Proposal marked as sent",
      detail: proposal.project + " · " + proposal.client,
      target: "Proposals",
      date: proposal.sentAt || "",
      priority: 2,
    })),
  ].filter((item) => !mutedNotificationCategories.includes(item.category))
    .sort((a, b) => a.priority - b.priority || (a.date || "").localeCompare(b.date || ""));
  const unreadNotificationCount = notificationItems.filter((item) => !notificationReadIds.includes(item.id)).length;
  const searchTerm = globalSearchQuery.trim().toLowerCase();
  const globalSearchResults = searchTerm ? [
    ...clients.map((item) => ({ id: "client-" + item.id, title: item.name, detail: [item.company, item.email, item.phone].filter(Boolean).join(" · "), target: "Clients" as const, clientId: item.id })),
    ...leads.map((item) => ({ id: "lead-" + item.id, title: item.name, detail: [item.company, item.email, item.status].filter(Boolean).join(" · "), target: "Leads" as const })),
    ...projects.map((item) => ({ id: "project-" + item.id, title: item.name, detail: [item.client, item.status, item.due ? "Due " + item.due : ""].filter(Boolean).join(" · "), target: "Projects" as const })),
    ...savedProposals.map((item) => ({ id: "proposal-" + item.id, title: item.project, detail: [item.client, item.clientEmail, item.status].filter(Boolean).join(" · "), target: "Proposals" as const })),
    ...tasks.map((item) => ({ id: "task-" + item.id, title: item.title, detail: [projects.find((project) => project.id === item.projectId)?.name, item.done ? "Completed" : "Open", item.due ? "Due " + item.due : ""].filter(Boolean).join(" · "), target: "Tasks" as const })),
    ...paymentRecords.map((item) => ({ id: "payment-" + item.id, title: "Payment · " + (projects.find((project) => project.id === item.projectId)?.name || "Project"), detail: [money(item.amount, currency), item.date, item.method, item.note].filter(Boolean).join(" · "), target: "Projects" as const })),
    ...expenses.map((item) => ({ id: "expense-" + item.id, title: item.label, detail: [projects.find((project) => project.id === item.projectId)?.name || "Business overhead", money(item.amount, currency)].join(" · "), target: "Expenses" as const })),
    ...scopeChanges.map((item) => ({ id: "scope-" + item.id, title: item.title, detail: [projects.find((project) => project.id === item.projectId)?.name, item.status, money(item.fee, currency)].filter(Boolean).join(" · "), target: "Scope Control" as const })),
  ].filter((item) => (item.title + " " + item.detail).toLowerCase().includes(searchTerm)).slice(0, 20) : [];


  useEffect(() => {
    if (!activeTimer) return;
    const interval = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [activeTimer]);

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setGlobalSearchOpen(true);
      }
      if (event.key === "Escape") setGlobalSearchOpen(false);
    }
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  function addClient() {
    const name = newClient.name.trim();
    const email = newClient.email.trim();
    const company = newClient.company.trim();
    const phone = newClient.phone.trim();
    if (!name) {
      setNotice("Add a client name first.");
      return;
    }
    const duplicate = clients.find((client) =>
      (email && client.email.trim().toLowerCase() === email.toLowerCase()) ||
      (client.name.trim().toLowerCase() === name.toLowerCase() && client.company.trim().toLowerCase() === company.toLowerCase()),
    );
    if (duplicate) {
      setSelectedClientId(duplicate.id);
      if (
        duplicate.name.trim().toLowerCase() === name.toLowerCase() &&
        duplicate.company.trim().toLowerCase() === company.toLowerCase() &&
        (!duplicate.email || !email || duplicate.email.trim().toLowerCase() === email.toLowerCase()) &&
        (!duplicate.phone || !phone || duplicate.phone.trim() === phone)
      ) {
        setClients((items) => items.map((item) => item.id === duplicate.id ? { ...item, email: item.email || email, phone: item.phone || phone } : item));
        setNotice("A matching client already exists. The existing profile was updated instead of creating a duplicate.");
      } else {
        setNotice("A possible duplicate was found. Review the existing profile before creating another contact.");
      }
      return;
    }
    const id = Math.max(Date.now(), ...clients.map((client) => client.id + 1));
    setClients((items) => [...items, { id, name, email, company, phone, notes: "" }]);
    setSelectedClientId(id);
    setNewClient({ name: "", email: "", company: "", phone: "" });
    setNotice("Client added. Their profile is ready.");
  }

  function updateClientDetails(id: number, patch: Partial<Pick<Client, "phone" | "notes">>) {
    setClients((items) => items.map((client) => client.id === id ? { ...client, ...patch } : client));
  }

  function mergeClientDuplicates(primaryId: number, duplicateId: number) {
    const primary = clients.find((client) => client.id === primaryId);
    const duplicate = clients.find((client) => client.id === duplicateId);
    if (!primary || !duplicate) return;
    const sameIdentity = primary.name.trim().toLowerCase() === duplicate.name.trim().toLowerCase() &&
      primary.company.trim().toLowerCase() === duplicate.company.trim().toLowerCase();
    const emailConflict = primary.email && duplicate.email && primary.email.trim().toLowerCase() !== duplicate.email.trim().toLowerCase();
    const phoneConflict = primary.phone && duplicate.phone && primary.phone.trim() !== duplicate.phone.trim();
    if (!sameIdentity || emailConflict || phoneConflict) {
      setNotice("These contacts have conflicting details and cannot be merged automatically. Review them manually first.");
      return;
    }
    setClients((items) => items.filter((client) => client.id !== duplicateId).map((client) => client.id === primaryId ? {
      ...client,
      email: client.email || duplicate.email,
      phone: client.phone || duplicate.phone,
      notes: [client.notes, duplicate.notes].filter(Boolean).join("\n\n"),
    } : client));
    setLeads((items) => items.map((lead) => lead.clientId === duplicateId ? { ...lead, clientId: primaryId } : lead));
    setSavedProposals((items) => items.map((record) => record.clientId === duplicateId ? { ...record, clientId: primaryId } : record));
    setProjects((items) => items.map((project) => project.clientId === duplicateId ? { ...project, clientId: primaryId } : project));
    setSelectedClientId(primaryId);
    setNotice("Client profiles merged. Leads, proposals and projects now point to the retained profile.");
  }
  function addProject() {
    if (!newProject.name.trim() || !newProject.value || Number(newProject.value) <= 0) {
      setNotice("Enter a project name and a value greater than zero.");
      return;
    }
    const projectClientName = newProject.client.trim();
    const linkedClient = clients.find((client) => projectClientName && (
      client.company.trim().toLowerCase() === projectClientName.toLowerCase() ||
      client.name.trim().toLowerCase() === projectClientName.toLowerCase()
    ));
    setProjects((v) => [
      ...v,
      {
        id: Date.now(),
        name: newProject.name,
        client: newProject.client || "Unassigned",
        ...(linkedClient ? { clientId: linkedClient.id } : {}),
        status: "Discovery",
        value: Number(newProject.value),
        due: newProject.due,
        paymentDue: newProject.paymentDue,
        paid: 0,
        estimatedHours: Math.max(0, Number(newProject.estimatedHours) || 0),
        scopeSummary: newProject.scopeSummary.trim(),
        includedRevisions: Math.max(0, Math.floor(Number(newProject.includedRevisions) || 0)),
        usedRevisions: 0,
        milestones: [],
      },
    ]);
    setNewProject({
      name: "",
      client: "",
      value: "",
      due: "",
      paymentDue: "",
      estimatedHours: "",
      scopeSummary: "",
      includedRevisions: "2",
    });
    setNotice("Project created.");
  }
  function addTask() {
    if (!taskInput.title.trim()) {
      setNotice("Give the task a name before adding it.");
      return;
    }
    if (taskInput.recurrence && !taskInput.due) {
      setNotice("Choose a due date for a recurring task.");
      return;
    }
    const projectId = taskInput.projectId ? Number(taskInput.projectId) : null;
    const dependencyId = taskInput.dependsOnTaskId ? Number(taskInput.dependsOnTaskId) : null;
    if (dependencyId && !tasks.some((task) => task.id === dependencyId && task.projectId === projectId)) {
      setNotice("Choose a dependency from the same project.");
      return;
    }
    setTasks((items) => [
      ...items,
      {
        id: Math.max(Date.now(), ...items.map((task) => task.id + 1)),
        title: taskInput.title.trim(),
        projectId,
        due: taskInput.due,
        done: false,
        priority: taskInput.priority,
        dependsOnTaskId: dependencyId,
        ...(taskInput.recurrence ? { recurrence: taskInput.recurrence } : {}),
        ...(taskInput.assigneeEmail ? { assigneeEmail: taskInput.assigneeEmail } : {}),
      },
    ]);
    setTaskInput({ title: "", projectId: "", due: "", assigneeEmail: "", priority: "Normal", dependsOnTaskId: "", recurrence: "" });
    setNotice("Task added to your work list.");
  }

  function addProjectMilestone(projectId: number) {
    const input = milestoneInputs[projectId] || { title: "", due: "" };
    if (!input.title.trim()) {
      setNotice("Give the milestone a name first.");
      return;
    }
    setProjects((items) => items.map((project) => project.id === projectId ? {
      ...project,
      milestones: [...(project.milestones || []), { id: Math.max(Date.now(), ...(project.milestones || []).map((item) => item.id + 1)), title: input.title.trim(), due: input.due, done: false }],
    } : project));
    setMilestoneInputs((items) => ({ ...items, [projectId]: { title: "", due: "" } }));
    setNotice("Project milestone added.");
  }

  function toggleProjectMilestone(projectId: number, milestoneId: number, done: boolean) {
    setProjects((items) => items.map((project) => project.id === projectId ? {
      ...project,
      milestones: (project.milestones || []).map((milestone) => milestone.id === milestoneId ? { ...milestone, done } : milestone),
    } : project));
  }

  function toggleTaskCompletion(taskId: number, done: boolean) {
    const task = tasks.find((item) => item.id === taskId);
    if (done && task?.dependsOnTaskId) {
      const dependency = tasks.find((item) => item.id === task.dependsOnTaskId);
      if (dependency && !dependency.done) {
        setNotice("Complete the blocking task first: " + dependency.title);
        return;
      }
    }
    let nextOccurrence: Task | null = null;
    if (done && task && !task.done && task.recurrence && task.due) {
      const nextDue = new Date(task.due + "T12:00:00");
      if (task.recurrence === "Weekly") nextDue.setDate(nextDue.getDate() + 7);
      if (task.recurrence === "Monthly") {
        const originalDay = nextDue.getDate();
        nextDue.setMonth(nextDue.getMonth() + 1);
        if (nextDue.getDate() !== originalDay) nextDue.setDate(0);
      }
      nextOccurrence = {
        ...task,
        id: Math.max(Date.now(), ...tasks.map((item) => item.id + 1)),
        due: localDateKey(nextDue),
        done: false,
        dependsOnTaskId: task.dependsOnTaskId ?? null,
      };
    }
    setTasks((items) => [...items.map((item) => item.id === taskId ? { ...item, done } : item), ...(nextOccurrence ? [nextOccurrence] : [])]);
    if (nextOccurrence) setNotice("Task completed. The next " + nextOccurrence.recurrence?.toLowerCase() + " occurrence was added for " + nextOccurrence.due + ".");
  }

  function addExpense() {
    if (!expenseInput.label.trim() || !expenseInput.amount || Number(expenseInput.amount) <= 0) {
      setNotice("Enter an expense name and an amount greater than zero.");
      return;
    }
    setExpenses((v) => [
      ...v,
      {
        id: Date.now(),
        label: expenseInput.label,
        amount: Number(expenseInput.amount),
        projectId: expenseInput.projectId ? Number(expenseInput.projectId) : null,
      },
    ]);
    setExpenseInput({ label: "", amount: "", projectId: "" });
    setNotice("Expense recorded. Project-linked costs will appear in profitability reports.");
  }
  function startTimer() {
    if (!timeInput.projectId) {
      setNotice("Choose a project before starting a timer.");
      return;
    }
    if (activeTimer) {
      setNotice("Stop the running timer before starting another session.");
      return;
    }
    setTimeEntries((entries) => [
      ...entries,
      {
        id: Date.now(),
        projectId: Number(timeInput.projectId),
        description: timeInput.description.trim() || "Work session",
        startedAt: new Date().toISOString(),
        endedAt: null,
        hourlyCostRate: hourlyFloor,
      },
    ]);
    setNotice("Timer started.");
  }
  function stopTimer() {
    if (!activeTimer) return;
    setTimeEntries((entries) =>
      entries.map((entry) =>
        entry.id === activeTimer.id ? { ...entry, endedAt: new Date().toISOString() } : entry,
      ),
    );
    setNotice("Time entry saved.");
  }
  function addScopeChange() {
    if (!scopeChangeInput.projectId || !scopeChangeInput.title.trim()) {
      setNotice("Choose a project and name the requested change.");
      return;
    }
    if (Number(scopeChangeInput.fee) < 0 || Number(scopeChangeInput.hours) < 0) {
      setNotice("Additional fees and hours cannot be negative.");
      return;
    }
    if (
      !scopeChangeInput.description.trim() ||
      (Number(scopeChangeInput.fee) <= 0 && Number(scopeChangeInput.hours) <= 0)
    ) {
      setNotice("Describe the extra work and enter an additional fee or time estimate.");
      return;
    }
    setScopeChanges((changes) => [
      ...changes,
      {
        id: Date.now(),
        projectId: Number(scopeChangeInput.projectId),
        title: scopeChangeInput.title.trim(),
        description: scopeChangeInput.description.trim(),
        fee: Number(scopeChangeInput.fee) || 0,
        hours: Number(scopeChangeInput.hours) || 0,
        status: "Proposed",
        clientApprovalReference: "",
        createdAt: new Date().toISOString(),
        approvedAt: null,
      },
    ]);
    setScopeChangeInput({ projectId: "", title: "", description: "", fee: "", hours: "" });
    setNotice(
      "Change request recorded as proposed. Do not start the extra work until the client approves it.",
    );
  }
  function updateScopeChange(change: ScopeChange, status: "Approved" | "Declined", evidence = "") {
    if (status === "Approved" && !evidence.trim()) {
      setNotice("Record where the client's approval is documented before approving this change.");
      return;
    }
    setScopeChanges((changes) =>
      changes.map((item) =>
        item.id === change.id
          ? {
              ...item,
              status,
              clientApprovalReference: status === "Approved" ? evidence.trim().slice(0, 300) : "",
              approvedAt: status === "Approved" ? new Date().toISOString() : null,
            }
          : item,
      ),
    );
    setApprovalEvidence((items) => {
      const next = { ...items };
      delete next[change.id];
      return next;
    });
    setNotice(
      status === "Approved"
        ? "Client approval reference saved. The approved change is now included in project value and time budget."
        : "Change request marked as declined. It is excluded from project value and time budget.",
    );
  }
  function exportWorkspace() {
    if (!localDataValid && account) {
      const raw = localStorage.getItem(workspaceStorageKey());
      if (raw) {
        const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `core-device-recovery-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        setBackupExported(true);
        setNotice("A raw copy of the unreadable device data was downloaded. Keep it private; it may need recovery before it can be imported.");
        return;
      }
    }
    const backup = {
      format: "core-workspace-backup",
      version: 2,
      exportedAt: new Date().toISOString(),
      data: {
        clients,
        leads,
        savedProposals,
        projects,
        expenses,
        tasks,
        timeEntries,
        scopeChanges,
        paymentRecords,
        digitalProducts,
        notificationReadIds,
        mutedNotificationCategories,
        currency,
        rateInputs,
        proposal,
      },
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `core-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupExported(true);
    setNotice("Workspace backup downloaded. Keep it somewhere private and secure.");
  }

  async function keepDeviceWorkspace() {
    if (!cloudConflict || !backupExported || !localDataValid || !account) return;
    if (!confirm("Replace the cloud workspace with the copy saved on this device? Other device changes may be overwritten. Download a backup first.")) return;
    try {
      const latest = await fetch(`/api/workspace?organizationId=${encodeURIComponent(activeOrganizationId)}`, { cache: "no-store" });
      if (!latest.ok) throw new Error("Could not check the latest cloud version.");
      const current = await latest.json();
      const response = await fetch("/api/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrganizationId,
          expectedVersion: current.version ?? null,
          data: { clients, leads, savedProposals, projects, expenses, tasks, timeEntries, scopeChanges, paymentRecords, digitalProducts, notificationReadIds, mutedNotificationCategories, currency, rateInputs, proposal },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this device's copy.");
      cloudVersionRef.current = result.version;
      setCloudConflict(false);
      setCloudReady(true);
      setCloudStatus("Cloud workspace connected · This device's copy is now saved.");
      setNotice("Your device copy replaced the previous cloud version.");
    } catch (error) {
      setCloudStatus(error instanceof Error ? error.message : "Could not resolve the workspace conflict.");
    }
  }

  function useCloudWorkspace() {
    if (!cloudConflict || !backupExported || !account) return;
    localStorage.removeItem(workspaceStorageKey());
    if (activeOrganization?.isPersonal && account) localStorage.removeItem(`core-workspace-v2:${account.id}`);
    localStorage.removeItem("core-workspace-v2");
    window.location.reload();
  }

  async function importWorkspace(file?: File) {
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Backup files must be 5 MB or smaller.");
      }
      const parsed = JSON.parse(await file.text());
      const data = parsed?.data ?? parsed;
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !validWorkspaceData(data as Record<string, unknown>)
      ) {
        throw new Error("This backup contains invalid or unsupported workspace records.");
      }
      if (
        !confirm(
          "Import this backup and replace your account workspace? Your connected cloud workspace will also be updated from this restored backup. Download a backup first if you want to keep the current records.",
        )
      )
        return;
      setLocalDataValid(true);
      setCloudConflict(false);
      if (account) setCloudReady(true);
      setClients(data.clients);
      setLeads(Array.isArray(data.leads) ? data.leads : []);
        setSavedProposals(Array.isArray(data.savedProposals) ? data.savedProposals : []);
      setProjects(data.projects);
      setExpenses(data.expenses);
      setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      setTimeEntries(Array.isArray(data.timeEntries) ? data.timeEntries : []);
      setScopeChanges(Array.isArray(data.scopeChanges) ? data.scopeChanges : []);
      setPaymentRecords(Array.isArray(data.paymentRecords) ? data.paymentRecords : []);
      setDigitalProducts(Array.isArray(data.digitalProducts) ? data.digitalProducts : []);
      setNotificationReadIds(Array.isArray(data.notificationReadIds) ? data.notificationReadIds : []);
      setMutedNotificationCategories(Array.isArray(data.mutedNotificationCategories) ? data.mutedNotificationCategories : []);
      if (data.currency) setCurrency(data.currency);
      if (data.rateInputs && typeof data.rateInputs === "object") setRateInputs(data.rateInputs);
      if (data.proposal && typeof data.proposal === "object") setProposal(data.proposal);
      setNotice("Backup imported.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import this backup.");
    }
  }

  function addDigitalProduct() {
    const name = productInput.name.trim();
    const price = Number(productInput.price);
    if (!name || productInput.price.trim() === "" || !Number.isFinite(price) || price < 0) {
      setNotice("Add a product name and a valid price (zero is allowed for free products).");
      return;
    }
    if (editingProductId === null && digitalProducts.length >= 500) {
      setNotice("This workspace has reached the 500-product catalog limit.");
      return;
    }
    if (editingProductId !== null) {
      setDigitalProducts((items) => items.map((item) => item.id === editingProductId
        ? { ...item, name, description: productInput.description.trim(), category: productInput.category.trim(), kind: productInput.kind, price, currency }
        : item));
      setNotice("Product details updated.");
    } else {
      const product: DigitalProduct = {
        id: Math.max(Date.now(), ...digitalProducts.map((item) => item.id + 1)),
        name, description: productInput.description.trim(), category: productInput.category.trim(),
        kind: productInput.kind, price, currency, status: "Draft", createdAt: new Date().toISOString(),
      };
      setDigitalProducts((items) => [...items, product]);
      setNotice("Product added to your private catalog as a draft.");
    }
    setProductInput({ name: "", description: "", category: "", kind: "Download", price: "" });
    setEditingProductId(null);
  }

  useEffect(() => {
    if (section !== "Commerce" || !activeOrganizationId) return;
    let active = true;
    setOrdersLoading(true);
    fetch("/api/storefront/orders?organizationId=" + encodeURIComponent(activeOrganizationId), { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Orders could not be loaded.");
        if (active) setCommerceOrders(Array.isArray(payload.orders) ? payload.orders : []);
      })
      .catch((error) => { if (active) setNotice(error instanceof Error ? error.message : "Orders could not be loaded."); })
      .finally(() => { if (active) setOrdersLoading(false); });
    return () => { active = false; };
  }, [section, activeOrganizationId]);

  async function updateCommerceOrder(order: CommerceOrder, update: { paymentStatus?: "unpaid" | "confirmed"; fulfillmentStatus?: "pending" | "fulfilled" | "cancelled"; paymentReference?: string; linkCustomer?: boolean }) {
    if (!activeOrganizationId) return;
    setOrderActionBusyId(order.id);
    try {
      const response = await fetch("/api/storefront/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, orderId: order.id, ...update }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Order could not be updated.");
      setCommerceOrders((items) => items.map((item) => item.id === order.id ? {
        ...item,
        ...(update.paymentStatus ? { payment_status: update.paymentStatus } : {}),
        ...(update.paymentReference !== undefined ? { payment_reference: update.paymentReference } : {}),
        ...(update.fulfillmentStatus ? { fulfillment_status: update.fulfillmentStatus } : {}),
        ...(typeof payload.clientId === "number" ? { client_id: payload.clientId } : {}),
      } : item));
      if (update.linkCustomer && payload.clientCreated && payload.client && typeof payload.client.id === "number") {
        setClients((items) => items.some((client) => client.id === payload.client.id) ? items : [...items, payload.client as Client]);
      }
      setNotice(update.linkCustomer ? (payload.clientCreated ? "Customer added to Clients and linked to this order." : "Order linked to the existing client record.") : "Order updated.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Order could not be updated.");
    } finally {
      setOrderActionBusyId("");
    }
  }

  async function uploadDigitalProductFile(product: DigitalProduct, file: File) {
    if (!activeOrganizationId) { setNotice("Select a saved organization workspace before uploading product files."); return; }
    if (!file.size || file.size > 25 * 1024 * 1024) { setNotice("Choose a file between 1 byte and 25 MB."); return; }
    setProductFileBusyId(product.id);
    try {
      const response = await fetch("/api/commerce/files", { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "X-Core-Organization": activeOrganizationId, "X-Core-Product": String(product.id), "X-Core-File-Name": encodeURIComponent(file.name) }, body: file });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "The product file could not be uploaded.");
      setDigitalProducts((items) => items.map((item) => item.id === product.id ? { ...item, file: payload.file } : item));
      setNotice("Private product file uploaded for " + product.name + ".");
    } catch (error) { setNotice(error instanceof Error ? error.message : "The product file could not be uploaded."); }
    finally { setProductFileBusyId(null); }
  }

  async function downloadDigitalProductFile(product: DigitalProduct) {
    if (!activeOrganizationId || !product.file) return;
    try {
      const query = new URLSearchParams({ organizationId: activeOrganizationId, productId: String(product.id) });
      const response = await fetch("/api/commerce/files?" + query.toString());
      if (!response.ok) { const payload = await response.json().catch(() => ({})); throw new Error(payload.error || "The product file could not be downloaded."); }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = product.file.name; link.click(); URL.revokeObjectURL(url);
      setNotice("Private product file downloaded.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "The product file could not be downloaded."); }
  }
  function recordPayment(project: Project) {
    const input = paymentInputs[project.id] || { amount: "", date: localDateKey(), method: "Bank transfer", note: "" };
    const amount = Number(input.amount);
    const balance = Math.max(0, getProjectValue(project) - project.paid);
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
      setNotice(`Enter a payment greater than zero and no more than the remaining ${money(balance, currency)}.`);
      return;
    }
    const record: PaymentRecord = { id: Date.now(), projectId: project.id, amount, date: input.date || localDateKey(), method: input.method || "Other", note: input.note.trim() };
    setPaymentRecords((items) => [...items, record]);
    setProjects((items) => items.map((item) => item.id === project.id ? { ...item, paid: Math.min(getProjectValue(item), item.paid + amount) } : item));
    setPaymentInputs((items) => ({ ...items, [project.id]: { amount: "", date: localDateKey(), method: "Bank transfer", note: "" } }));
    setNotice(`${money(amount, currency)} payment recorded for ${project.name}.`);
  }

  async function copyPaymentFollowUp(project: Project) {
    const balance = Math.max(0, getProjectValue(project) - project.paid);
    const due = project.paymentDue ? ` The agreed payment date was ${project.paymentDue}.` : "";
    const greeting = project.client === "Unassigned" ? "Hello," : `Hello ${project.client},`;
    const message = `${greeting}\n\nI hope you are well. I am following up on the outstanding balance of ${money(balance, currency)} for ${project.name}.${due} Please let me know when I can expect the payment, or if you need me to resend the invoice.\n\nThank you.`;
    try {
      await navigator.clipboard.writeText(message);
      setNotice("Payment follow-up copied. Review it and send it through your usual channel.");
    } catch {
      setNotice("Clipboard access is unavailable in this browser. Use the invoice details to follow up.");
    }
  }



  async function revokeProposalShare(proposalId: number) {
    if (!activeOrganizationId) return;
    setProposalShareError("");
    try {
      const response = await fetch("/api/proposals/share", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, proposalId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "The proposal link could not be revoked.");
      setProposalShareStatuses((current) => current[proposalId] ? { ...current, [proposalId]: { ...current[proposalId], revoked: true } } : current);
      setProposalShareInfo((current) => { const next = { ...current }; delete next[proposalId]; return next; });
      setNotice("Pending proposal links revoked.");
    } catch (error) {
      setProposalShareError(error instanceof Error ? error.message : "The proposal link could not be revoked.");
    }
  }

  async function createProposalShare(record: SavedProposal, sendEmail: boolean) {
    if (!activeOrganizationId || proposalShareBusyId !== null) return;
    setProposalShareBusyId(record.id);
    setProposalShareError("");
    try {
      const response = await fetch("/api/proposals/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: activeOrganizationId, proposalId: record.id, sendEmail }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "A proposal link could not be created.");
      setProposalShareInfo((current) => ({ ...current, [record.id]: { url: payload.shareUrl, expiresAt: payload.expiresAt, emailSent: Boolean(payload.emailSent), statusUpdated: Boolean(payload.statusUpdated) } }));
      setProposalShareStatuses((current) => ({ ...current, [record.id]: { expiresAt: payload.expiresAt, viewCount: 0, responseStatus: null, revoked: false, expired: false } }));
      if (payload.emailSent && payload.statusUpdated) {
        if (Number.isSafeInteger(payload.workspaceVersion)) cloudVersionRef.current = payload.workspaceVersion;
        setSavedProposals((items) => items.map((item) => item.id === record.id ? { ...item, status: "Sent", sentAt: payload.sentAt || new Date().toISOString() } : item));
        if (record.leadId) setLeads((items) => items.map((lead) => lead.id === record.leadId ? { ...lead, status: "Proposal" } : lead));
      }
      try {
        await navigator.clipboard.writeText(payload.shareUrl);
        setNotice(payload.emailSent ? (payload.statusUpdated ? "Proposal link emailed and copied. The proposal is marked sent." : "Proposal email delivered and link copied. Refresh the workspace to reconcile its sent status.") : "Private proposal link created and copied. Share it with the client.");
      } catch {
        setNotice(payload.emailSent ? "Proposal email delivered. Copy the private link from the proposal card." : "Private proposal link created. Copy it from the proposal card.");
      }
      if (payload.emailSent && !payload.statusUpdated) setProposalShareError("The email was delivered, but another workspace update prevented the proposal status from being updated. Refresh before making further changes.");
    } catch (error) {
      setProposalShareError(error instanceof Error ? error.message : "A proposal link could not be created.");
    } finally {
      setProposalShareBusyId(null);
    }
  }

  function createQuotationInvoice(record: SavedProposal) {
    if (record.documentType !== "quotation" || record.status !== "Accepted" || !record.projectId) {
      setNotice("Only an accepted quotation linked to a project can be invoiced.");
      return;
    }
    if (!record.lineItems?.length || record.amount <= 0) {
      setNotice("This quotation does not contain invoiceable line items.");
      return;
    }
    const invoiceNumber = record.invoiceNumber || `INV-${new Date().getFullYear()}-${String(record.id).slice(-6)}`;
    const issuedAt = record.invoiceCreatedAt || new Date().toISOString();
    const updated = { ...record, invoiceNumber, invoiceCreatedAt: issuedAt };
    setSavedProposals((items) => items.map((item) => item.id === record.id ? updated : item));
    const html = buildQuotationInvoiceHtml(updated, invoiceNumber, issuedAt);
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.onload = () => printWindow.print();
      printWindow.focus();
      setNotice(`Draft invoice ${invoiceNumber} opened. Review it and choose Save as PDF or print.`);
      return;
    }
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoiceNumber.toLowerCase()}.html`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(`Draft invoice ${invoiceNumber} was prepared as a print-ready file.`);
  }

  function saveProposalRecord() {
    const isQuotation = proposal.documentType === "quotation";
    const calculation = calculateQuotationTotals(proposal.lineItems || [], proposal.discountPercent || 0, proposal.taxPercent || 0, ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2);
    const lineItems = calculation.lineItems;
    const subtotal = calculation.subtotal;
    const discountAmount = calculation.discountAmount;
    const taxAmount = calculation.taxAmount;
    const total = calculation.total;
    const amount = isQuotation ? total : Number(proposal.amount);
    const validQuoteItems = calculation.valid;
    if (!proposal.client.trim() || !proposal.project.trim() ||
      (isQuotation ? !validQuoteItems || amount <= 0 : !proposal.deliverables.trim() || !proposal.amount || !Number.isFinite(amount) || amount <= 0)) {
      setNotice(isQuotation
        ? "Add a client, description, quantity and valid unit price for at least one quotation item."
        : "Add a client, project title, deliverables and a valid investment before saving.");
      setSection("Proposals");
      return;
    }
    const linkedLead = proposal.leadId ? leads.find((lead) => lead.id === Number(proposal.leadId)) : undefined;
    const normalizedClientEmail = String(proposal.clientEmail || "").trim().toLowerCase();
    const matchingClient = clients.find((client) =>
      (normalizedClientEmail && client.email.trim().toLowerCase() === normalizedClientEmail) ||
      client.name.trim().toLowerCase() === proposal.client.trim().toLowerCase() ||
      (client.company.trim() && client.company.trim().toLowerCase() === proposal.client.trim().toLowerCase()),
    );
    const id = Math.max(Date.now(), ...savedProposals.map((item) => item.id + 1));
    const record: SavedProposal = {
      id,
      leadId: linkedLead?.id ?? null,
      clientId: proposal.clientId ? Number(proposal.clientId) : linkedLead?.clientId ?? matchingClient?.id,
      client: proposal.client.trim(),
      clientEmail: String(proposal.clientEmail || "").trim() || linkedLead?.email || matchingClient?.email || "",
      clientCompany: matchingClient?.company || linkedLead?.company || "",
      contactName: matchingClient?.name || linkedLead?.name || proposal.client.trim(),
      project: proposal.project.trim(),
      deliverables: isQuotation
        ? lineItems.map((item) => `${item.description} — ${item.quantity} × ${money(item.unitPrice, currency)}`).join("\n")
        : proposal.deliverables.trim(),
      timeline: proposal.timeline.trim(),
      amount,
      terms: proposal.terms.trim(),
      currency,
      status: "Draft",
      createdAt: new Date().toISOString(),
      documentType: isQuotation ? "quotation" : "proposal",
      ...(isQuotation ? {
        quoteNumber: `QT-${new Date().getFullYear()}-${String(id).slice(-6)}`,
        lineItems,
        subtotal,
        discountAmount,
        taxAmount,
        validUntil: proposal.validUntil || undefined,
      } : {}),
    };
    setSavedProposals((items) => [record, ...items]);
    if (isQuotation) setProposal((current) => ({ ...current, quoteNumber: record.quoteNumber || "" }));
    if (linkedLead) setLeads((items) => items.map((lead) => lead.id === linkedLead.id ? { ...lead, status: "Proposal" } : lead));
    setNotice(isQuotation
      ? `Quotation ${record.quoteNumber} saved with a total of ${money(amount, currency)}.`
      : "Proposal saved. You can now track whether it is sent, accepted or declined.");
  }

  function updateSavedProposalStatus(id: number, status: SavedProposal["status"]) {
    const record = savedProposals.find((item) => item.id === id);
    setSavedProposals((items) => items.map((item) => item.id === id ? { ...item, status, ...(status === "Sent" ? { sentAt: new Date().toISOString() } : {}) } : item));
    if (record?.leadId) {
      const leadStatus: Lead["status"] = status === "Declined" ? "Qualified" : "Proposal";
      setLeads((items) => items.map((lead) => lead.id === record.leadId ? { ...lead, status: leadStatus } : lead));
    }
    setNotice(status === "Sent" ? "Proposal marked as sent." : "Proposal status updated.");
  }

  function startProposalForClient(client: Client) {
    setProposal({
      documentType: "proposal",
      client: client.company || client.name,
      clientEmail: client.email,
      clientId: String(client.id),
      project: "",
      deliverables: "",
      timeline: "",
      amount: "",
      terms: "",
      leadId: "",
      lineItems: [{ id: 1, description: "", quantity: "1", unitPrice: "" }],
      discountPercent: "0",
      taxPercent: "0",
      validUntil: "",
      quoteNumber: "",
    });
    setSection("Proposals");
    setNotice("Proposal builder opened with " + client.name + "'s details. Complete the scope and price before saving.");
  }

  function acceptSavedProposal(record: SavedProposal) {
    if (record.currency !== currency) {
      setNotice(`This proposal is in ${record.currency}. Change the workspace currency to ${record.currency} before converting it, so the project and invoice values are labelled correctly.`);
      return;
    }
    if (record.status === "Accepted" || record.projectId) {
      setNotice("This proposal already has a project linked to it.");
      return;
    }
    if (record.status === "Declined") {
      setNotice("A declined proposal cannot be converted. Change its status first if the client has reconsidered.");
      return;
    }
    const linkedLead = record.leadId ? leads.find((lead) => lead.id === record.leadId) : undefined;
    const clientName = linkedLead?.name || record.contactName || record.client;
    const clientCompany = linkedLead?.company || record.clientCompany || "";
    const clientEmail = linkedLead?.email || record.clientEmail || "";
    const existingClient = (record.clientId ? clients.find((client) => client.id === record.clientId) : undefined) || clients.find((client) =>
      (clientEmail && client.email.trim().toLowerCase() === clientEmail.trim().toLowerCase()) ||
      (client.name.trim().toLowerCase() === clientName.trim().toLowerCase() && client.company.trim().toLowerCase() === clientCompany.trim().toLowerCase()),
    );
    const resolvedClient = existingClient || { id: Math.max(Date.now(), ...clients.map((item) => item.id + 1)), name: clientName, email: clientEmail, company: clientCompany };
    if (!existingClient) setClients((items) => [...items, resolvedClient]);
    const projectId = Math.max(Date.now(), ...projects.map((project) => project.id + 1));
    const taskId = Math.max(Date.now() + 1, ...tasks.map((task) => task.id + 1));
    setProjects((items) => [...items, {
      id: projectId,
      name: record.project,
      client: clientCompany || record.client,
      clientId: resolvedClient.id,
      status: "Discovery",
      value: record.amount,
      due: "",
      paymentDue: "",
      paid: 0,
      estimatedHours: 0,
      scopeSummary: record.deliverables,
      includedRevisions: 2,
      usedRevisions: 0,
    }]);
    setTasks((items) => [...items, { id: taskId, title: "Confirm project kickoff and delivery plan", projectId, due: "", done: false }]);
    setSavedProposals((items) => items.map((item) => item.id === record.id ? { ...item, clientId: resolvedClient.id, status: "Accepted", acceptedAt: new Date().toISOString(), projectId } : item));
    if (linkedLead) setLeads((items) => items.map((lead) => lead.id === linkedLead.id ? { ...lead, clientId: resolvedClient.id, status: "Won" } : lead));
    setSection("Projects");
    setNotice("Accepted proposal converted into a project. The client record is linked and a kickoff task has been created.");
  }
  function downloadProposal() {
    const isQuotation = proposal.documentType === "quotation";
    const calculation = calculateQuotationTotals(proposal.lineItems || [], proposal.discountPercent || 0, proposal.taxPercent || 0, ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2);
    const items = calculation.lineItems;
    const subtotal = calculation.subtotal;
    const discount = calculation.discountAmount;
    const tax = calculation.taxAmount;
    const total = calculation.total;
    if (!proposal.client.trim() || !proposal.project.trim() ||
      (isQuotation ? (!calculation.valid || total <= 0) :
        !proposal.deliverables.trim() || !proposal.amount || Number(proposal.amount) <= 0)) {
      setNotice(isQuotation
        ? "Add a client, title and at least one valid quotation item before downloading."
        : "Add the client, project, deliverables and a valid investment before downloading the proposal.");
      setSection("Proposals");
      return;
    }
    const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] || character,
    );
    const title = isQuotation ? "Quotation" : "Project proposal";
    const amount = isQuotation ? total : Number(proposal.amount);
    const quoteNumber = escapeHtml(proposal.quoteNumber || `QT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`);
    const rows = items.map((item) =>
      `<tr><td>${escapeHtml(item.description)}</td><td class="right">${escapeHtml(String(item.quantity))}</td><td class="right">${escapeHtml(money(item.unitPrice, currency))}</td><td class="right">${escapeHtml(money(item.total, currency))}</td></tr>`,
    ).join("");
    const quotationTable = `<table><thead><tr><th>Description</th><th class="right">Qty</th><th class="right">Unit price</th><th class="right">Total</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div><span>Subtotal</span><strong>${escapeHtml(money(subtotal, currency))}</strong></div><div><span>Discount</span><strong>−${escapeHtml(money(discount, currency))}</strong></div><div><span>Tax</span><strong>${escapeHtml(money(tax, currency))}</strong></div><div class="grand"><span>Total</span><strong>${escapeHtml(money(total, currency))}</strong></div></div><p class="muted">Quotation number: ${quoteNumber}${proposal.validUntil ? " · Valid until " + escapeHtml(proposal.validUntil) : ""}</p>`;
    const proposalContent = `<section><h2>Scope & deliverables</h2><p>${escapeHtml(proposal.deliverables)}</p></section><section><h2>Timeline</h2><p>${escapeHtml(proposal.timeline || "To be agreed")}</p></section><section><h2>Project investment</h2><p class="investment">${escapeHtml(money(amount, currency))}</p></section>`;
    const content = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(proposal.project)} — ${title}</title><style>*{box-sizing:border-box}body{margin:0;padding:48px;background:#F8F8F6;color:#090A0C;font:15px/1.65 'Archivo',sans-serif}.sheet{max-width:780px;margin:0 auto;padding:64px;background:white}header{border-bottom:2px solid #090A0C;padding-bottom:28px}.eyebrow{font-size:11px;letter-spacing:.2em;font-weight:700;color:#059669}h1{font-size:38px;line-height:1.12;letter-spacing:-.04em;margin:22px 0 8px}.muted{color:#62635F}section{margin-top:34px}h2{font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#62635F}p{white-space:pre-wrap}.investment{font-size:32px;font-weight:700}table{width:100%;border-collapse:collapse;margin-top:32px}th,td{padding:12px 8px;border-bottom:1px solid #E2E1DC;text-align:left;font-size:13px}.right{text-align:right}.totals{margin:24px 0 0 auto;max-width:320px}.totals div{display:flex;justify-content:space-between;padding:6px 0}.grand{border-top:2px solid #090A0C;margin-top:8px;padding-top:14px!important;font-size:18px}.footer{margin-top:56px;padding-top:18px;border-top:1px solid #ddd;color:#777;font-size:11px}@media print{body{padding:0;background:white}.sheet{max-width:none;padding:0;box-shadow:none}@page{margin:18mm}}</style></head><body><main class="sheet"><header><div class="eyebrow">Core / ${isQuotation ? "QUOTATION" : "PROJECT PROPOSAL"}</div><h1>${escapeHtml(proposal.project)}</h1><div class="muted">Prepared for ${escapeHtml(proposal.client)}</div></header>${isQuotation ? quotationTable : proposalContent}${proposal.terms.trim() ? `<section><h2>Terms & notes</h2><p>${escapeHtml(proposal.terms)}</p></section>` : ""}<div class="footer">Prepared with Core · ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div></main></body></html>`;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.onload = () => printWindow.print();
      printWindow.document.open();
      printWindow.document.write(content);
      printWindow.document.close();
      printWindow.focus();
      setNotice("Print view opened. Choose Save as PDF in the print dialog.");
      return;
    }
    const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = isQuotation ? "core-quotation.html" : "project-proposal.html";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Your browser blocked the print window, so a print-ready HTML copy was downloaded.");
  }

  function downloadInvoice(project: Project) {
    const escapeHtml = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (character) =>
          ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ||
          character,
      );
    const invoiceNo = `FO-${String(project.id).slice(-7)}`;
    const invoiceValue = getProjectValue(project);
    const approvedChanges = scopeChanges.filter(
      (change) => change.projectId === project.id && change.status === "Approved",
    );
    const changeRows = approvedChanges
      .map(
        (change) =>
          `<tr><td>Approved change: ${escapeHtml(change.title)}</td><td class="right">${escapeHtml(money(change.fee, currency))}</td></tr>`,
      )
      .join("");
    const balance = Math.max(0, invoiceValue - project.paid);
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invoice ${invoiceNo}</title><style>*{box-sizing:border-box}body{margin:0;padding:40px;background:#F8F8F6;color:#090A0C;font:14px/1.6 'Archivo',sans-serif}.sheet{max-width:760px;margin:auto;background:white;padding:58px}header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #090A0C;padding-bottom:28px}.eyebrow{font-size:11px;letter-spacing:.18em;font-weight:700;color:#059669}h1{font-size:38px;letter-spacing:-.04em;margin:12px 0}.muted{color:#62635F}.meta{text-align:right}.details{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:34px 0}.label{font-size:10px;letter-spacing:.14em;color:#777;text-transform:uppercase}table{width:100%;border-collapse:collapse;margin-top:28px}td{padding:15px 0;border-bottom:1px solid #ddd}.right{text-align:right}.total{margin:28px 0 0 auto;max-width:280px}.total div{display:flex;justify-content:space-between;padding:8px 0}.balance{font-size:24px;font-weight:700;border-top:2px solid #090A0C;margin-top:8px;padding-top:14px!important}.note{margin-top:44px;padding-top:20px;border-top:1px solid #ddd;color:#777;font-size:12px}@media print{body{padding:0;background:white}.sheet{padding:0;max-width:none}@page{margin:18mm}}</style></head><body><main class="sheet"><header><div><div class="eyebrow">INVOICE</div><h1>${escapeHtml(project.name)}</h1><div class="muted">Invoice ${invoiceNo}</div></div><div class="meta"><div class="label">Issue date</div><strong>${new Date().toLocaleDateString()}</strong><div class="label" style="margin-top:12px">Payment status</div><strong>${balance <= 0 ? "Paid" : project.paid > 0 ? "Partially paid" : "Payment due"}</strong></div></header><div class="details"><div><div class="label">Bill to</div><strong>${escapeHtml(project.client)}</strong></div><div><div class="label">Project due date</div><strong>${escapeHtml(project.due || "As agreed")}</strong></div></div><table><tr><td><strong>Description</strong></td><td class="right"><strong>Amount</strong></td></tr><tr><td>Original scope: ${escapeHtml(project.name)}</td><td class="right">${escapeHtml(money(project.value, currency))}</td></tr>${changeRows}</table><div class="total"><div><span>Invoice total</span><strong>${escapeHtml(money(invoiceValue, currency))}</strong></div><div><span>Payment recorded</span><strong>${escapeHtml(money(project.paid, currency))}</strong></div><div class="balance"><span>Balance due</span><strong>${escapeHtml(money(balance, currency))}</strong></div></div><div class="note">Payment instructions and applicable tax details should be added and verified before sending. This document is a billing template; it does not issue a tax invoice or collect payment. Prepared with Core.</div></main></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice-${invoiceNo}.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(
      `Invoice ${invoiceNo} downloaded. Review tax details and payment instructions before sending.`,
    );
  }

  if (!accessChecked || !ready || !cloudResolved || authError) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F8F8F6] px-5 text-[#090A0C]">
        <section className="fos-card w-full max-w-md rounded-3xl p-7 text-center">
          <BrandLogo markSize={38} />
          <h1 className="mt-6 text-xl font-semibold">{authError ? "Account verification unavailable" : !accessChecked ? "Checking your account…" : "Loading your private workspace…"}</h1>
          <p className="mt-3 text-sm leading-6 text-[#62635F]">{authError || (!accessChecked ? "Your private workspace will open after we confirm your sign-in." : "We are securely loading your account records.")}</p>
          {authError && <a href="/account?next=/app" className="fos-primary-button mt-5 inline-flex rounded-full px-5 py-3 text-sm font-bold">Go to sign in</a>}
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#F8F8F6] text-[#090A0C]">
      <a href="#workspace-content" className="sr-only z-50 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-[#090A0C] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to workspace content</a>
      <div className="flex min-h-dvh">
        <aside className="workspace-sidebar sticky top-0 hidden h-dvh w-[252px] shrink-0 border-r border-[#E2E1DC] bg-white px-4 py-6 lg:flex lg:flex-col">
          <a href="/app" className="mb-10 px-3 transition-opacity hover:opacity-80" aria-label="Go to workspace home">
            <BrandLogo markSize={38} />
          </a>
          <div className="mb-3 px-3 text-xs font-bold uppercase tracking-[.16em] text-[#65758B]">WORKSPACE</div>
          <nav className="space-y-3" aria-label="Workspace navigation">
            {nav.map((item, index) => (
              <div key={item.target}>
                {(index === 0 || nav[index - 1].group !== item.group) && (
                  <div className={`px-3 pb-1.5 text-[10px] font-bold tracking-[.14em] text-[#9AA5B5] ${index === 0 ? "" : "pt-2"}`}>{item.group}</div>
                )}
                <button onClick={() => setSection(item.target)} aria-current={activeNavTarget === item.target ? "page" : undefined}
                  className={`group flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors ${activeNavTarget === item.target ? "bg-[#E6F4EF] font-semibold text-[#047857]" : "text-[#62635F] hover:bg-[#F8F8F6] hover:text-[#090A0C]"}`}>
                  <span className={`grid h-8 w-8 place-items-center rounded-lg ${activeNavTarget === item.target ? "bg-white text-[#059669] shadow-sm" : "bg-[#F8F8F6] text-[#62635F] group-hover:bg-white"}`}><WorkspaceIcon name={item.icon} /></span>
                  {item.label}
                  {activeNavTarget === item.target && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#059669]" />}
                </button>
              </div>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl border border-[#E2E1DC] bg-[#F8F8F6] p-4">
            <div className="text-xs font-semibold text-[#090A0C]">Your account</div>
            {account && <p className="mt-2 break-all text-xs leading-5 text-[#62635F]">{account.email}</p>}
            {accountServices && <a href="/account" className="mt-3 inline-block text-xs font-semibold text-[#059669] hover:underline">Account settings ↗</a>}
          </div>
        </aside>
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between border-b border-[#E2E1DC] bg-white/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
            <div className="min-w-0">
              <a href="/app" className="mb-1 inline-flex lg:hidden" aria-label="Go to workspace home"><BrandLogo markSize={27} /></a>
              <h1 className="fos-type-section">{nav.find((item) => item.target === section)?.label ?? section}</h1>
              <p className="mt-0.5 hidden text-xs text-[#65758B] sm:block">{sectionDescriptions[section] || "A connected view of your business workspace."}</p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button type="button" onClick={() => { setGlobalSearchQuery(""); setGlobalSearchOpen(true); }} aria-label="Search workspace" className="flex h-10 items-center gap-2 rounded-xl border border-[#E2E1DC] bg-white px-3 text-xs font-semibold text-[#40516A] hover:bg-[#F8F8F6]"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><span className="hidden sm:inline">Search</span><kbd className="hidden rounded border border-[#E7ECF3] px-1.5 py-0.5 text-[10px] font-normal text-[#62635F] md:inline">⌘K</kbd></button>
              <button onClick={() => { setOrganizationError(""); setOrganizationModalOpen(true); }} className="min-h-10 rounded-xl border border-[#E2E1DC] bg-white px-3 text-xs font-semibold text-[#40516A] hover:bg-[#F8F8F6]">{activeOrganization?.name || "Organizations"}{organizations.length > 1 ? " · " + organizations.length : ""}</button>
              <div className="relative">
                <button type="button" onClick={() => setNotificationCenterOpen((open) => !open)} aria-label={"Notifications, " + unreadNotificationCount + " unread"} aria-expanded={notificationCenterOpen} className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#E2E1DC] bg-white text-[#40516A] hover:bg-[#F8F8F6]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
                  {unreadNotificationCount > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#B54747] px-1 text-[10px] font-bold text-white">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}
                </button>
                {notificationCenterOpen && <section role="dialog" aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[min(92vw,390px)] rounded-2xl border border-[#E2E1DC] bg-white p-4 shadow-2xl">
                  <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-1 text-xs text-[#62635F]">{unreadNotificationCount} unread · {notificationItems.length} active</p></div><button type="button" onClick={() => setNotificationCenterOpen(false)} aria-label="Close notifications" className="h-8 w-8 rounded-lg border border-[#E2E1DC] text-[#62635F]">×</button></div>
                  {unreadNotificationCount > 0 && <button type="button" onClick={() => setNotificationReadIds((current) => [...new Set([...current, ...notificationItems.map((item) => item.id)])].slice(-5000))} className="mt-3 text-xs font-semibold text-[#059669]">Mark all as read</button>}
                  <div className="mt-3 max-h-[52vh] space-y-2 overflow-y-auto">
                    {notificationItems.slice(0, 30).map((item) => {
                      const isRead = notificationReadIds.includes(item.id);
                      return <button type="button" key={item.id} onClick={() => { setNotificationReadIds((current) => current.includes(item.id) ? current : [...current, item.id].slice(-5000)); setSection(item.target); setNotificationCenterOpen(false); }} className={"block w-full rounded-xl p-3 text-left transition " + (isRead ? "bg-[#F8F8F6]" : "bg-[#E6F4EF] hover:bg-[#E6F4EF]")}>
                        <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-[.12em] text-[#059669]">{item.category}</span><span className="text-[10px] text-[#62635F]">{item.date || "Action needed"}</span></div>
                        <p className="mt-1 text-xs font-semibold text-[#090A0C]">{item.title}</p><p className="mt-1 text-xs leading-5 text-[#62635F]">{item.detail}</p>
                      </button>;
                    })}
                    {!notificationItems.length && <p className="rounded-xl bg-[#F8F8F6] p-4 text-xs leading-5 text-[#62635F]">You are all caught up. New reminders will appear here when saved records need attention.</p>}
                  </div>
                  <details className="mt-3 border-t border-[#E7ECF3] pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-[#62635F]">Notification preferences</summary>
                    <p className="mt-2 text-[11px] leading-5 text-[#62635F]">Choose which in-app reminders appear in this workspace.</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {["Tasks", "Sales", "Projects", "Finance", "Proposals"].map((category) => <label key={category} className="flex items-center gap-2 text-xs text-[#40516A]"><input type="checkbox" checked={!mutedNotificationCategories.includes(category)} onChange={(event) => setMutedNotificationCategories((current) => event.target.checked ? current.filter((item) => item !== category) : [...new Set([...current, category])])} />{category}</label>)}
                    </div>
                  </details>
                  <p className="mt-3 text-[10px] leading-4 text-[#62635F]">In-app reminders update while Core is open. Email and push notifications are not enabled.</p>
                </section>}
              </div>
              {section !== "More" && <button
                type="button"
                onClick={() => setSection(({
                  Today: "Tasks",
                  Leads: "Leads",
                  Clients: "Clients",
                  History: "Clients",
                  Projects: "Projects",
                  Tasks: "Tasks",
                  "Time & Profit": "Time & Profit",
                  Pricing: "Pricing",
                  Proposals: "Proposals",
                  Commerce: "Commerce",
                } as Record<string, string>)[section] || "Today")}
                className="fos-primary-button min-h-10 rounded-xl px-4 text-xs"
              >
                <span aria-hidden="true" className="text-base leading-none">+</span>
                <span className="hidden sm:inline">{({
                  Today: "New task",
                  Leads: "Add lead",
                  Clients: "Add client",
                  History: "Add client",
                  Projects: "New project",
                  Tasks: "New task",
                  "Time & Profit": "Record payment",
                  Pricing: "Set pricing",
                  Proposals: "New document",
                  Commerce: "Add product",
                } as Record<string, string>)[section] || "Create"}</span>
                <span className="sm:hidden">New</span>
              </button>}
              {accountServices && <a href="/account" aria-label="Account settings" className="grid h-10 w-10 place-items-center rounded-xl border border-[#E2E1DC] bg-white text-xs font-semibold text-[#62635F] hover:bg-[#F8F8F6]">{account ? account.email.slice(0,1).toUpperCase() : "A"}</a>}
            </div>
          </header>
          {organizationModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14161B]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setOrganizationModalOpen(false); }}>
              <section role="dialog" aria-modal="true" aria-labelledby="organization-dialog-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-4"><div><h2 id="organization-dialog-title" className="text-lg font-semibold">Organizations</h2><p className="mt-1 text-xs text-[#65758B]">Separate spaces for the businesses and teams you manage.</p></div><button onClick={() => setOrganizationModalOpen(false)} className="h-9 w-9 rounded-lg border border-[#E2E1DC]" aria-label="Close">×</button></div>
                <div className="mt-5 space-y-2">{organizations.map((org) => <button type="button" key={org.id} onClick={() => switchOrganization(org.id)} aria-pressed={activeOrganizationId === org.id} className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${activeOrganizationId === org.id ? "border-[#059669] bg-[#E6F4EF]" : "border-[#E4EAF2] hover:bg-[#F8F8F6]"}`}><div><p className="text-sm font-semibold">{org.name}</p><p className="mt-0.5 text-xs capitalize text-[#65758B]">{org.isPersonal ? "Personal workspace" : org.type.replace("-", " ")} · {org.role}</p></div><span className="flex items-center gap-2">{activeOrganizationId === org.id && <span className="text-[10px] font-semibold text-[#059669]">Active</span>}{org.isPersonal && <span className="rounded-full bg-[#E6F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#059669]">Personal</span>}</span></button>)}</div>
                {activeOrganization && !activeOrganization.isPersonal && (
                  <section className="mt-6 border-t border-[#E4EAF2] pt-5">
                    <h3 className="text-sm font-semibold">Team access</h3>
                    <p className="mt-1 text-xs leading-5 text-[#65758B]">Members and their access to this organization.</p>
                    {memberError && <p role="alert" className="mt-3 text-xs text-[#B54747]">{memberError}</p>}
                    <div className="mt-4 space-y-2">
                      {members.map((member) => (
                        <div key={member.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4EAF2] px-3 py-3">
                          <div className="min-w-0"><p className="truncate text-xs font-semibold">{member.email}</p><p className="mt-1 text-[11px] text-[#65758B]">Joined {new Date(member.joinedAt).toLocaleDateString()}</p></div>
                          <div className="flex items-center gap-2">
                            {member.role === "owner" ? <span className="rounded-full bg-[#E6F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#059669]">Owner</span>
                              : activeOrganization.role === "owner" ? (
                                <select aria-label={`Role for ${member.email}`} value={member.role} disabled={memberBusyId === member.userId} onChange={(event) => void updateMemberRole(member, event.target.value as "admin" | "member")} className="fos-field min-h-8 py-1 text-xs">
                                  <option value="member">Member</option>
                                  {activeOrganization.role === "owner" && <option value="admin">Admin</option>}
                                </select>
                              ) : <span className="text-xs capitalize text-[#65758B]">{member.role}</span>}
                            {["owner", "admin"].includes(activeOrganization.role) && member.role !== "owner" && (
                              <button type="button" disabled={memberBusyId === member.userId || (activeOrganization.role === "admin" && member.role !== "member")} onClick={() => void removeOrganizationMember(member)} className="text-xs font-semibold text-[#9F4545] disabled:opacity-40">Remove</button>
                            )}
                          </div>
                        </div>
                      ))}
                      {!members.length && <p className="rounded-xl bg-[#F8F8F6] p-3 text-xs text-[#65758B]">No members are listed yet.</p>}
                    </div>
                    {["owner", "admin"].includes(activeOrganization.role) && (
                      <div className="mt-5 border-t border-[#E4EAF2] pt-5">
                        <h4 className="text-sm font-semibold">Invite a team member</h4>
                        <p className="mt-1 text-xs leading-5 text-[#65758B]">Invitations are tied to the invited email address and expire after seven days.</p>
                        <form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); void inviteMember(); }}>
                          <label className="block text-xs font-medium text-[#62635F]">Email address
                            <input type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} maxLength={254} placeholder="name@company.com" className="fos-field mt-1 w-full" />
                          </label>
                          <div className="flex flex-wrap items-end gap-3">
                            <label className="min-w-0 flex-1 text-xs font-medium text-[#62635F]">Role
                              <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as "admin" | "member")} className="fos-field mt-1 w-full">
                                <option value="member">Member</option>
                                {activeOrganization.role === "owner" && <option value="admin">Admin</option>}
                              </select>
                            </label>
                            <button type="submit" disabled={inviteSaving || !inviteEmail.trim()} className="fos-primary-button min-h-10 rounded-xl px-4 text-xs disabled:opacity-50">{inviteSaving ? "Sending…" : "Invite member"}</button>
                          </div>
                        </form>
                        {inviteError && <p role="alert" className="mt-3 text-xs text-[#B54747]">{inviteError}</p>}
                        {inviteLink && (
                          <div className="mt-4 rounded-xl bg-[#F2F5FA] p-3">
                            <p className="text-xs font-semibold">{inviteEmailSent ? "Invitation email sent" : "Email could not be sent automatically"}</p>
                            <p className="mt-1 text-xs text-[#65758B]">Share this single-use invitation link directly.</p>
                            <div className="mt-2 flex gap-2">
                              <input readOnly value={inviteLink} aria-label="Invitation link" className="fos-field min-w-0 flex-1 text-xs" />
                              <button type="button" onClick={() => void inviteMemberCopyLink()} className="min-h-10 rounded-xl border border-[#E2E1DC] bg-white px-3 text-xs font-semibold">Copy</button>
                            </div>
                          </div>
                        )}
                        {invitations.length > 0 && (
                          <div className="mt-5 space-y-2">
                            <p className="text-xs font-semibold text-[#62635F]">Pending invitations</p>
                            {invitations.map((invitation) => (
                              <div key={invitation.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#E4EAF2] px-3 py-3">
                                <div className="min-w-0"><p className="truncate text-xs font-semibold">{invitation.email}</p><p className="mt-1 text-[11px] capitalize text-[#65758B]">{invitation.role} · Expires {new Date(invitation.expires_at * 1000).toLocaleDateString()}</p></div>
                                <button type="button" onClick={() => void revokeInvitation(invitation.id)} className="shrink-0 text-xs font-semibold text-[#9F4545]">Revoke</button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}
                <div className="mt-6 border-t border-[#E4EAF2] pt-5"><h3 className="text-sm font-semibold">Create an organization</h3>
                  <label className="mt-3 block text-xs font-medium text-[#62635F]">Name<input value={newOrganization.name} onChange={(event) => setNewOrganization((v) => ({ ...v, name: event.target.value }))} maxLength={80} placeholder="e.g. Acme Studio" className="fos-field mt-1 w-full" /></label>
                  <div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs font-medium text-[#62635F]">Type<select value={newOrganization.type} onChange={(event) => setNewOrganization((v) => ({ ...v, type: event.target.value }))} className="fos-field mt-1 w-full"><option value="business">Business</option><option value="agency">Agency</option><option value="nonprofit">Nonprofit</option><option value="education">Education</option><option value="public-sector">Public sector</option><option value="team">Team</option></select></label><label className="text-xs font-medium text-[#62635F]">Industry<input value={newOrganization.industry} onChange={(event) => setNewOrganization((v) => ({ ...v, industry: event.target.value }))} maxLength={80} placeholder="Optional" className="fos-field mt-1 w-full" /></label></div>
                  {organizationError && <p role="alert" className="mt-3 text-xs text-[#B54747]">{organizationError}</p>}
                  <div className="mt-4 flex justify-end"><button onClick={() => void createOrganization()} disabled={organizationSaving || newOrganization.name.trim().length < 2} className="fos-primary-button min-h-10 rounded-xl px-4 text-xs disabled:opacity-50">{organizationSaving ? "Creating…" : "Create organization"}</button></div>
                </div>
              </section>
            </div>
          )}
          <div id="workspace-content" className="mx-auto max-w-[1320px] px-5 py-7 pb-28 sm:px-8 lg:px-10 lg:py-9 lg:pb-12">
            {cloudConflict && (
              <section role="alert" className="mb-6 rounded-2xl border border-[#D8A34A]/50 bg-[#FFF9ED] p-4 sm:p-5">
                <h2 className="text-sm font-semibold text-[#68450C]">Another device saved newer changes</h2>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-[#765B2D]">{localDataValid ? "Your changes on this device have not been uploaded because a newer cloud version exists. Download a backup before choosing which copy to keep." : "The local copy could not be validated. Download a recovery copy before restoring the latest cloud version."}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={exportWorkspace} className="min-h-10 rounded-xl border border-[#D8A34A]/60 bg-white px-4 text-xs font-semibold text-[#68450C]">Download device backup</button>
                  <button onClick={() => void keepDeviceWorkspace()} disabled={!localDataValid || !backupExported} className="min-h-10 rounded-xl bg-[#68450C] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45">Keep this device's changes</button>
                  <button onClick={useCloudWorkspace} disabled={!backupExported} className="min-h-10 rounded-xl border border-[#D8A34A]/60 bg-white px-4 text-xs font-semibold text-[#68450C] disabled:cursor-not-allowed disabled:opacity-45">Restore latest cloud version</button>
                </div>
                {!backupExported && <p className="mt-2 text-[11px] text-[#765B2D]">Download the device backup before loading the cloud version.</p>}
              </section>
            )}
            <section role="status" aria-live="polite" className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${!networkOnline || syncFailed || localRecoveryFailed ? "border-[#E6C7A1] bg-[#FFF9ED] text-[#765B2D]" : cloudReady ? "border-[#CDE4D7] bg-[#F1F8F3] text-[#315E43]" : "border-[#E2E1DC] bg-white text-[#62635F]"}`}>
              <div className="min-w-0">
                <p className="font-semibold">{!networkOnline ? "Offline" : syncFailed || localRecoveryFailed ? "Sync needs attention" : cloudReady ? "Cloud sync active" : "Connecting to cloud"}</p>
                <p className="mt-1 leading-5">{cloudStatus}</p>
                {localRecoveryFailed && <p className="mt-1 font-semibold">Local recovery copy unavailable. Cloud sync status does not change this warning.</p>}
              </div>
              <button type="button" onClick={() => { if (cloudReady) setSyncRetryNonce((value) => value + 1); else setConnectionRetryNonce((value) => value + 1); }} disabled={!networkOnline || cloudConflict} className="min-h-9 shrink-0 rounded-lg border border-current/25 bg-white/70 px-3 font-semibold disabled:cursor-not-allowed disabled:opacity-45">Retry sync</button>
            </section>
            {globalSearchOpen && <div className="fixed inset-0 z-[80] flex items-start justify-center bg-[#14161B]/35 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setGlobalSearchOpen(false); }}>
              <section role="dialog" aria-modal="true" aria-label="Search workspace" className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E1DC] bg-white shadow-2xl">
                <div className="flex items-center gap-3 border-b border-[#E7ECF3] px-4">
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
                  <input autoFocus value={globalSearchQuery} onChange={(event) => setGlobalSearchQuery(event.target.value.slice(0, 120))} placeholder="Search clients, leads, projects, tasks, proposals…" aria-label="Search all workspace records" className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9AA5B4]" />
                  <button type="button" onClick={() => setGlobalSearchOpen(false)} className="rounded-lg border border-[#E2E1DC] px-2 py-1 text-[11px] text-[#62635F]">Esc</button>
                </div>
                <div className="max-h-[55vh] overflow-y-auto p-2">
                  {!searchTerm ? <p className="px-3 py-8 text-center text-sm text-[#62635F]">Search across customers, sales, projects, tasks and financial records.</p> : globalSearchResults.length ? globalSearchResults.map((item) => <button key={item.id} type="button" onClick={() => { if ("clientId" in item) setSelectedClientId(item.clientId); setSection(item.target); setGlobalSearchOpen(false); }} className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3 text-left hover:bg-[#F8F8F6] focus:bg-[#F8F8F6]">
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[#090A0C]">{item.title}</span><span className="mt-1 block truncate text-xs text-[#62635F]">{item.detail || "No additional details"}</span></span>
                    <span className="shrink-0 rounded-full bg-[#F0F3F8] px-2 py-1 text-[10px] font-semibold text-[#62635F]">{item.target}</span>
                  </button>) : <p className="px-3 py-8 text-center text-sm text-[#62635F]">No matching records found.</p>}
                </div>
                <div className="border-t border-[#E7ECF3] px-4 py-2 text-[10px] text-[#62635F]">Search is limited to records in the currently selected workspace.</div>
              </section>
            </div>}
            {notice && <div role="status" aria-live="polite" className="mb-5 text-xs leading-5 text-[#62635F]">{notice}</div>}

            {section === "Overview" && (() => {
              const today = localDateKey();
              const activeLeads = leads.filter((lead) => !["Won", "Lost"].includes(lead.status));
              const pipelineValue = activeLeads.reduce((sum, lead) => sum + Math.max(0, lead.value || 0), 0);
              const proposalPipeline = savedProposals.filter((proposal) => ["Draft", "Sent"].includes(proposal.status));
              const proposalValue = proposalPipeline.reduce((sum, proposal) => sum + Math.max(0, proposal.amount || 0), 0);
              const activeProjects = projects.filter((project) => project.status !== "Completed");
              const openTasks = tasks.filter((task) => !task.done);
              const overdueTasks = openTasks.filter((task) => task.due && task.due < today);
              const overdueProjects = activeProjects.filter((project) => project.due && project.due < today);
              const outstanding = projects.reduce((sum, project) => sum + Math.max(0, getProjectValue(project) - project.paid), 0);
              const recordedPayments = paymentRecords.reduce((sum, payment) => sum + Math.max(0, payment.amount || 0), 0);
              const recordedExpenses = expenses.reduce((sum, expense) => sum + Math.max(0, expense.amount || 0), 0);
              const contribution = activeProjects.reduce((sum, project) => sum + projectMetrics(project).contribution, 0);
              const assignments = new Map<string, { open: number; overdue: number; done: number }>();
              tasks.forEach((task) => {
                const owner = task.assigneeEmail?.trim() || "Unassigned";
                const current = assignments.get(owner) || { open: 0, overdue: 0, done: 0 };
                if (task.done) current.done += 1;
                else {
                  current.open += 1;
                  if (task.due && task.due < today) current.overdue += 1;
                }
                assignments.set(owner, current);
              });
              const teamWorkload = [...assignments.entries()].sort((a, b) => b[1].open - a[1].open);
              const stageCounts = (["New", "Qualified", "Proposal", "Won", "Lost"] as const).map((stage) => ({
                stage,
                count: leads.filter((lead) => lead.status === stage).length,
                value: leads.filter((lead) => lead.status === stage).reduce((sum, lead) => sum + Math.max(0, lead.value || 0), 0),
              }));
              const needsAttention = overdueTasks.length + overdueProjects.length + leads.filter((lead) => !["Won", "Lost"].includes(lead.status) && lead.nextFollowUp && lead.nextFollowUp < today).length;
              return (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">MANAGEMENT OVERVIEW</p>
                      <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">See how the work is moving.</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#62635F]">A live summary of this workspace, calculated from its saved leads, proposals, projects, tasks and payment records.</p>
                    </div>
                    <button onClick={() => setSection("Today")} className="fos-secondary-button rounded-full px-4 py-2.5 text-xs font-semibold">Back to My Day</button>
                  </div>
                  <details className="rounded-2xl border border-[#E2E1DC] bg-white px-4 py-3">
                    <summary className="cursor-pointer text-sm font-semibold text-[#40516A]">Export workspace reports · CSV</summary>
                    <p className="mt-2 text-xs leading-5 text-[#62635F]">Download individual reports for use in spreadsheets. Exports include only records in the selected workspace and the current currency context.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => downloadCsv("core-leads.csv", ["ID", "Name", "Email", "Company", "Source", "Value", "Currency", "Stage", "Next follow-up", "Owner"], leads.map((item) => [item.id, item.name, item.email, item.company, item.source, item.value, currency, item.status, item.nextFollowUp, item.assigneeEmail || ""]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Leads · {leads.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-clients.csv", ["ID", "Name", "Company", "Email", "Phone", "Notes"], clients.map((item) => [item.id, item.name, item.company, item.email, item.phone || "", item.notes || ""]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Clients · {clients.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-projects.csv", ["ID", "Project", "Client", "Status", "Value", "Currency", "Paid", "Outstanding", "Delivery date", "Payment due", "Estimated hours"], projects.map((item) => [item.id, item.name, item.client, item.status, getProjectValue(item), currency, item.paid, Math.max(0, getProjectValue(item) - item.paid), item.due, item.paymentDue || "", item.estimatedHours ?? ""]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Projects · {projects.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-tasks.csv", ["ID", "Task", "Project", "Status", "Due date", "Assignee", "Priority", "Blocked by", "Recurrence"], tasks.map((item) => [item.id, item.title, projects.find((project) => project.id === item.projectId)?.name || "", item.done ? "Completed" : "Open", item.due, item.assigneeEmail || "", item.priority || "Normal", tasks.find((task) => task.id === item.dependsOnTaskId)?.title || "", item.recurrence || ""]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Tasks · {tasks.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-proposals.csv", ["ID", "Project", "Client", "Contact email", "Amount", "Currency", "Status", "Created", "Sent", "Accepted"], savedProposals.map((item) => [item.id, item.project, item.client, item.clientEmail, item.amount, item.currency, item.status, item.createdAt, item.sentAt || "", item.acceptedAt || ""]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Proposals · {savedProposals.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-payments.csv", ["ID", "Project", "Amount", "Currency", "Date", "Method", "Reference"], paymentRecords.map((item) => [item.id, projects.find((project) => project.id === item.projectId)?.name || "", item.amount, currency, item.date, item.method, item.note]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Payments · {paymentRecords.length}</button>
                      <button type="button" onClick={() => downloadCsv("core-expenses.csv", ["ID", "Expense", "Project", "Amount", "Currency"], expenses.map((item) => [item.id, item.label, projects.find((project) => project.id === item.projectId)?.name || "Business overhead", item.amount, currency]))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Expenses · {expenses.length}</button>
                    </div>
                  </details>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { label: "Active opportunities", value: String(activeLeads.length), detail: money(pipelineValue, currency), target: "Leads" },
                      { label: "Proposals in progress", value: String(proposalPipeline.length), detail: money(proposalValue, currency), target: "Proposals" },
                      { label: "Active projects", value: String(activeProjects.length), detail: openTasks.length + " open tasks", target: "Projects" },
                      { label: "Outstanding balance", value: money(outstanding, currency), detail: projects.filter((project) => getProjectValue(project) > project.paid).length + " projects with a balance", target: "Projects" },
                    ].map((item) => (
                      <button key={item.label} onClick={() => setSection(item.target)} className="fos-card p-5 text-left transition hover:border-[#059669]/40">
                        <span className="block text-xs text-[#62635F]">{item.label}</span>
                        <span className="mt-2 block text-2xl font-semibold tracking-tight text-[#090A0C]">{item.value}</span>
                        <span className="mt-1 block text-xs text-[#62635F]">{item.detail}</span>
                      </button>
                    ))}
                  </div>
                  <div className="grid items-start gap-5 xl:grid-cols-2">
                    <section className={panelClass}>
                      <div className="flex items-center justify-between gap-3">
                        <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">SALES PIPELINE</p><h3 className="mt-2 text-lg font-semibold">Opportunities by stage</h3></div>
                        <button onClick={() => setSection("Leads")} className="text-xs font-semibold text-[#059669]">Open leads ↗</button>
                      </div>
                      <div className="mt-5 space-y-4">
                        {stageCounts.map((item) => {
                          const width = leads.length ? Math.round((item.count / leads.length) * 100) : 0;
                          return <div key={item.stage}>
                            <div className="flex items-center justify-between gap-3 text-xs"><span className="font-medium">{item.stage}</span><span className="text-[#62635F]">{item.count} · {money(item.value, currency)}</span></div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F0F0EC]"><div className="h-full rounded-full bg-[#059669]" style={{ width: width + "%" }} /></div>
                          </div>;
                        })}
                        {!leads.length && <p className="text-sm text-[#62635F]">Your lead pipeline will appear here when you record an opportunity.</p>}
                      </div>
                    </section>
                    <section className={panelClass}>
                      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">DELIVERY HEALTH</p><h3 className="mt-2 text-lg font-semibold">Projects requiring attention</h3></div><button onClick={() => setSection("Projects")} className="text-xs font-semibold text-[#059669]">Open projects ↗</button></div>
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-[#F8F8F6] p-4"><p className="text-xs text-[#62635F]">Overdue tasks</p><p className="mt-2 text-2xl font-semibold">{overdueTasks.length}</p></div>
                        <div className="rounded-xl bg-[#F8F8F6] p-4"><p className="text-xs text-[#62635F]">Past-due projects</p><p className="mt-2 text-2xl font-semibold">{overdueProjects.length}</p></div>
                        <div className="rounded-xl bg-[#F8F8F6] p-4"><p className="text-xs text-[#62635F]">Recorded payments</p><p className="mt-2 text-lg font-semibold">{money(recordedPayments, currency)}</p></div>
                        <div className="rounded-xl bg-[#F8F8F6] p-4"><p className="text-xs text-[#62635F]">Recorded expenses</p><p className="mt-2 text-lg font-semibold">{money(recordedExpenses, currency)}</p></div>
                      </div>
                      <p className="mt-4 text-xs leading-5 text-[#62635F]">{needsAttention ? needsAttention + " overdue item(s) need review." : "No overdue tasks, projects or lead follow-ups are recorded."} Financial totals reflect saved records, not bank reconciliation.</p>
                    </section>
                  </div>
                  <div className="grid items-start gap-5 xl:grid-cols-2">
                    <section className={panelClass}>
                      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">TEAM CAPACITY</p><h3 className="mt-2 text-lg font-semibold">Assigned work</h3></div><button onClick={() => setSection("Tasks")} className="text-xs font-semibold text-[#059669]">Open tasks ↗</button></div>
                      <div className="mt-4 divide-y divide-[#E7ECF3]">
                        {teamWorkload.map(([owner, workload]) => <div key={owner} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{owner}</p><p className="mt-1 text-xs text-[#62635F]">{workload.done} completed · {workload.open} open</p></div><span className={"shrink-0 text-xs font-semibold " + (workload.overdue ? "text-[#B54747]" : "text-[#62635F]")}>{workload.overdue} overdue</span></div>)}
                        {!teamWorkload.length && <p className="py-5 text-sm text-[#62635F]">Assign tasks to team members to see workload distribution.</p>}
                      </div>
                    </section>
                    <section className={panelClass}>
                      <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">PROJECT ECONOMICS</p><h3 className="mt-2 text-lg font-semibold">Financial snapshot</h3></div>
                      <div className="mt-5 space-y-3">
                        <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#62635F]">Outstanding balance</span><strong className="text-sm">{money(outstanding, currency)}</strong></div>
                        <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#62635F]">Payments recorded</span><strong className="text-sm">{money(recordedPayments, currency)}</strong></div>
                        <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#62635F]">Project expenses</span><strong className="text-sm">{money(recordedExpenses, currency)}</strong></div>
                        <div className="border-t border-[#E7ECF3] pt-3"><div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">Estimated contribution · active projects</span><strong className="text-sm">{money(contribution, currency)}</strong></div><p className="mt-2 text-[11px] leading-5 text-[#62635F]">Estimate based on recorded project value, direct expenses and tracked time. This is not audited profit or accounting output.</p></div>
                      </div>
                    </section>
                  </div>
                  <p className="text-[11px] leading-5 text-[#62635F]">All figures are derived from the active workspace. Lead values are potential opportunity values; proposal values are draft/sent proposals; payment totals use manually recorded payments. No external bank, accounting or email data is included.</p>
                </div>
              );
            })()}
            {section === "Today" && (() => {
              const today = localDateKey();
              const addDays = (key: string, days: number) => {
                const date = new Date(`${key}T12:00:00`);
                date.setDate(date.getDate() + days);
                return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              };
              const weekEnd = addDays(today, 7);
              const openTasks = tasks.filter((task) => !task.done);
              const leadsDue = leads.filter((lead) => lead.status !== "Won" && lead.status !== "Lost" && lead.nextFollowUp && lead.nextFollowUp <= weekEnd).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp) || a.name.localeCompare(b.name) || a.id - b.id);
              const overdueTasks = openTasks.filter((task) => task.due && task.due < today);
              const proposedChanges = scopeChanges.filter((change) => change.status === "Proposed");
              const unpaidProjects = projects.filter((project) => getProjectValue(project) > project.paid);
              const paymentOverdue = unpaidProjects.filter((project) => project.paymentDue && project.paymentDue < today);
              const actions = buildMyDayActions({
                today,
                weekEnd,
                tasks,
                projects,
                scopeChanges,
                getProjectValue,
                formatMoney: (amount) => money(amount, currency),
              });
              const active = projects.filter((project) => project.status !== "Completed");
              const totalOutstanding = unpaidProjects.reduce((sum, project) => sum + getProjectValue(project) - project.paid, 0);
              const hasRecords = clients.length > 0 || leads.length > 0 || savedProposals.length > 0 || projects.length > 0 || tasks.length > 0 || scopeChanges.length > 0 || expenses.length > 0 || timeEntries.length > 0 || paymentRecords.length > 0;
              return (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">YOUR BUSINESS COMMAND CENTER</p>
                      <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Good work starts with clarity.</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#62635F]">Your priorities, commitments and money that needs attention—built from the records in this workspace.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setSection("Overview")} className="fos-secondary-button rounded-full px-4 py-2.5 text-xs font-semibold">Management overview ↗</button>
                      <div className="rounded-full border border-[#E2E1DC] bg-white px-4 py-2 text-xs text-[#62635F]">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
                    </div>
                  </div>
                  {(() => {
                    const steps = [
                      { title: "Add a client", description: "Save the people and organizations you work with.", done: clients.length > 0, target: "Clients", action: "Add client" },
                      { title: "Create a proposal or quotation", description: "Set out the scope, deliverables and agreed price.", done: savedProposals.length > 0, target: "Proposals", action: "Create document" },
                      { title: "Start a project", description: "Turn agreed work into a project your team can deliver.", done: projects.length > 0, target: "Projects", action: "Open projects" },
                      { title: "Assign the next task", description: "Give the work an owner and a clear next action.", done: tasks.length > 0, target: "Tasks", action: "Add task" },
                      { title: "Record a payment", description: "Keep received payments connected to project value.", done: paymentRecords.length > 0, target: "Projects", action: "Record payment" },
                    ];
                    const completed = steps.filter((step) => step.done).length;
                    if (completed === steps.length) return null;
                    return (
                      <section aria-label="Getting started with Core" className="fos-card p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#059669]">GETTING STARTED</p>
                            <h3 className="mt-2 text-xl font-semibold">Build your first connected workflow.</h3>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#62635F]">Start with the records you need. Core keeps the client, agreement, delivery and payment context connected as your work moves forward.</p>
                          </div>
                          <div className="min-w-[112px] rounded-xl bg-[#F8F8F6] px-4 py-3 text-right">
                            <p className="text-2xl font-semibold text-[#090A0C]">{completed}/{steps.length}</p>
                            <p className="text-[11px] text-[#62635F]">steps complete</p>
                          </div>
                        </div>
                        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[#F0F0EC]" role="progressbar" aria-label="Getting started progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completed}>
                          <div className="h-full rounded-full bg-[#059669] transition-all" style={{ width: (completed / steps.length * 100) + "%" }} />
                        </div>
                        <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                          {steps.map((step, index) => (
                            <div key={step.title} className={`rounded-xl border p-3 ${step.done ? "border-[#CDE4D7] bg-[#F5FAF6]" : "border-[#E2E1DC] bg-white"}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold tracking-[.12em] text-[#62635F]">0{index + 1}</span>
                                <span className={`text-[11px] font-semibold ${step.done ? "text-[#287653]" : "text-[#62635F]"}`}>{step.done ? "Complete" : "Next step"}</span>
                              </div>
                              <p className="mt-3 text-sm font-semibold text-[#090A0C]">{step.title}</p>
                              <p className="mt-1 min-h-[3.25rem] text-xs leading-5 text-[#62635F]">{step.description}</p>
                              <button type="button" onClick={() => setSection(step.target)} className={`mt-3 text-xs font-semibold ${step.done ? "text-[#287653]" : "text-[#059669]"}`}>{step.done ? "Review" : step.action} ↗</button>
                            </div>
                          ))}
                        </div>
                        <p className="mt-4 text-[11px] leading-5 text-[#62635F]">These steps are a guide, not a restriction. You can use any part of Core in the order that suits your organization.</p>
                      </section>
                    );
                  })()}
                  {hasRecords && (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {[
                        { label: "Active projects", value: String(active.length), target: "Projects" },
                        { label: "Open tasks", value: String(openTasks.length), target: "Tasks" },
                        { label: "Needs attention", value: String(proposedChanges.length + overdueTasks.length + paymentOverdue.length + leadsDue.length), target: leadsDue.length ? "Leads" : proposedChanges.length ? "Scope Control" : overdueTasks.length ? "Tasks" : "Projects" },
                        { label: "Outstanding", value: money(totalOutstanding, currency), target: "Projects" },
                      ].map((item) => (
                        <button key={item.label} onClick={() => setSection(item.target)} className="fos-card p-5 text-left transition hover:border-[#059669]/40">
                          <span className="block text-xs text-[#62635F]">{item.label}</span>
                          <span className="mt-2 block text-2xl font-semibold tracking-tight text-[#090A0C]">{item.value}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid items-start gap-5 xl:grid-cols-[1.45fr_.75fr]">
                    <section className="fos-card p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#059669]">ACTION QUEUE</p>
                          <h3 className="mt-2 text-xl font-semibold">What needs your attention</h3>
                        </div>
                        <span className="rounded-full bg-[#F0F0EC] px-3 py-1.5 text-xs font-semibold text-[#62635F]">{actions.length + leadsDue.length} priorities</span>
                      </div>
                      {(actions.length > 0 || leadsDue.length > 0) ? (
                        <div className="mt-5 divide-y divide-[#E2E1DC]">
                          {leadsDue.map((lead) => (
                            <div key={`lead-follow-up-${lead.id}`} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center">
                              <div className="min-w-0 flex-1">
                                <div className={`text-xs font-bold tracking-[.14em] ${lead.nextFollowUp < today ? "text-[#B45309]" : "text-[#059669]"}`}>{lead.nextFollowUp < today ? "LEAD FOLLOW-UP OVERDUE" : "LEAD FOLLOW-UP THIS WEEK"}</div>
                                <div className="mt-1 font-semibold text-[#090A0C]">{lead.name}{lead.company ? ` · ${lead.company}` : ""}</div>
                                <p className="mt-1 text-xs leading-5 text-[#62635F]">Follow up by {lead.nextFollowUp}. {lead.status} opportunity from {lead.source}.</p>
                              </div>
                              <button onClick={() => setSection("Leads")} className="fos-primary-button rounded-full px-4 py-2 text-xs font-semibold">Open lead ↗</button>
                            </div>
                          ))}
                          {actions.map((item) => (
                            <div key={item.key} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                              <div className="min-w-0 flex-1">
                                <div className={`text-xs font-bold tracking-[.14em] ${item.tone === "attention" ? "text-[#B45309]" : item.tone === "today" ? "text-[#059669]" : "text-[#62635F]"}`}>{item.eyebrow}</div>
                                <div className="mt-1 font-semibold text-[#090A0C]">{item.title}</div>
                                <p className="mt-1 text-xs leading-5 text-[#62635F]">{item.detail}</p>
                              </div>
                              <div className="flex shrink-0 flex-wrap gap-2">
                                {"taskId" in item && item.taskId ? <button onClick={() => setTasks((current) => current.map((task) => task.id === item.taskId ? { ...task, done: true } : task))} className="fos-secondary-button rounded-full px-3 py-2 text-xs font-semibold">Complete</button> : null}
                                <button onClick={() => setSection(item.target)} className="fos-primary-button rounded-full px-4 py-2 text-xs font-semibold">{item.label} ↗</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-5 rounded-2xl bg-[#F8F8F6] p-6">
                          <div className="text-lg font-semibold">{hasRecords ? "You're clear for now." : clients.length === 0 ? "Start with your first client." : projects.length === 0 ? "Turn a client into your first project." : "Your workspace is ready for its next commitment."}</div>
                          <p className="mt-2 max-w-lg text-sm leading-6 text-[#62635F]">{hasRecords ? "There are no overdue tasks, proposed scope changes, near-term deadlines or outstanding balances in your current records. Add the next commitment as it comes in." : clients.length === 0 ? "Save a client once. Core will keep their projects, proposals, delivery and payment records connected." : projects.length === 0 ? "Create a project with its agreed fee and delivery date. Then manage tasks, time, scope and payments in one place." : "Add a task, deadline or payment date to make your next important action visible here."}</p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button onClick={() => setSection(hasRecords ? "Tasks" : clients.length === 0 ? "Clients" : "Projects")} className="fos-primary-button rounded-full px-5 py-3 text-sm font-semibold">{hasRecords ? "Plan the next task" : clients.length === 0 ? "Add your first client" : "Create your first project"} ↗</button>
                            {!hasRecords && clients.length === 0 && <button onClick={() => setSection("Projects")} className="fos-secondary-button rounded-full px-5 py-3 text-sm font-semibold">Start with a project</button>}
                          </div>
                        </div>
                      )}
                      {(actions.length > 0 || leadsDue.length > 0) && <button onClick={() => setSection(leadsDue.length > 0 ? "Leads" : "Tasks")} className="mt-5 text-xs font-semibold text-[#059669]">Open full work queue ↗</button>}
                    </section>
                    <div className="space-y-5">
                      <section className="fos-card p-5 sm:p-6">
                        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#059669]">KEEP WORK MOVING</p>
                        <h3 className="mt-2 text-lg font-semibold">Your active projects</h3>
                        <div className="mt-4 space-y-3">
                          {active.slice(0, 4).map((project) => (
                            <button key={project.id} onClick={() => setSection("Projects")} className="flex w-full items-start justify-between gap-3 rounded-xl bg-[#F8F8F6] p-3 text-left transition hover:bg-[#F0F0EC]">
                              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{project.name}</span><span className="mt-1 block truncate text-xs text-[#62635F]">{project.client}</span></span>
                              <span className="shrink-0 text-xs font-semibold text-[#059669]">{project.due || "No deadline"}</span>
                            </button>
                          ))}
                          {!active.length && <p className="text-sm text-[#62635F]">No active projects yet.</p>}
                        </div>
                        <button onClick={() => setSection("Projects")} className="mt-4 text-xs font-semibold text-[#059669]">View all projects ↗</button>
                      </section>
                      <section className="fos-card p-5 sm:p-6">
                        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#059669]">A HEALTHY DAILY LOOP</p>
                        <div className="mt-4 space-y-3 text-sm">
                          {[{ label: "Qualify an opportunity", target: "Leads" }, { label: "Agree scope and price", target: "Proposals" }, { label: "Deliver through projects and tasks", target: "Projects" }, { label: "Track time, costs and payments", target: "Time & Profit" }].map((step, index) => <button key={step.label} onClick={() => setSection(step.target)} className="flex w-full items-center gap-3 text-left text-[#62635F] hover:text-[#090A0C]"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#F0F0EC] text-xs font-bold text-[#059669]">{index + 1}</span>{step.label}<span className="ml-auto text-[#059669]">↗</span></button>)}
                        </div>
                      </section>
                    </div>
                  </div>
                </div>
              );
            })()}
            {section === "Commerce" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">SELL DIGITAL PRODUCTS</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight">Your product catalog.</h2>
                    <p className="mt-2 text-sm leading-6 text-[#62635F]">Create and organize the digital products your business plans to sell. Your catalog is saved with this organization’s workspace.</p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <span className="rounded-xl border border-[#E2E1DC] bg-white px-3 py-2 text-[#62635F]">{digitalProducts.length} products</span>
                    <span className="rounded-xl border border-[#E2E1DC] bg-white px-3 py-2 text-[#62635F]">{digitalProducts.filter((item) => item.status === "Ready").length} ready</span>
                  </div>
                </div>
                <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                  <div className={panelClass}>
                    <h3 className="text-lg font-semibold">Add a digital product</h3>
                    <p className="mt-2 text-xs leading-5 text-[#62635F]">Start with the product details and pricing. Keep it as a draft while preparing its content.</p>
                    <div className="mt-5 space-y-3">
                      <label className="block text-xs text-[#62635F]">Product name
                        <input className={inputClass + " mt-2"} maxLength={200} value={productInput.name} onChange={(e) => setProductInput((v) => ({ ...v, name: e.target.value }))} placeholder="e.g. Brand identity starter kit" />
                      </label>
                      <label className="block text-xs text-[#62635F]">Product type
                        <select className={inputClass + " mt-2"} value={productInput.kind} onChange={(e) => setProductInput((v) => ({ ...v, kind: e.target.value as DigitalProduct["kind"] }))}>
                          {(["Download", "Template", "Course", "Audio & video", "Software", "Other"] as const).map((kind) => <option key={kind}>{kind}</option>)}
                        </select>
                      </label>
                      <label className="block text-xs text-[#62635F]">Category · optional
                        <input className={inputClass + " mt-2"} maxLength={80} value={productInput.category} onChange={(e) => setProductInput((v) => ({ ...v, category: e.target.value }))} placeholder="e.g. Design resources" />
                      </label>
                      <label className="block text-xs text-[#62635F]">Description · optional
                        <textarea className={inputClass + " mt-2 min-h-24"} maxLength={3000} value={productInput.description} onChange={(e) => setProductInput((v) => ({ ...v, description: e.target.value }))} placeholder="What does the customer receive?" />
                      </label>
                      <label className="block text-xs text-[#62635F]">Price ({currency})
                        <input className={inputClass + " mt-2"} type="number" min="0" step="0.01" value={productInput.price} onChange={(e) => setProductInput((v) => ({ ...v, price: e.target.value }))} placeholder="0.00" />
                      </label>
                      <div className="flex gap-2"><button onClick={addDigitalProduct} className="fos-primary-button flex-1 rounded-xl px-4 py-3 text-sm font-bold">{editingProductId !== null ? "Save changes" : "Add product"}</button>{editingProductId !== null && <button onClick={() => { setEditingProductId(null); setProductInput({ name: "", description: "", category: "", kind: "Download", price: "" }); }} className="rounded-xl border border-[#E2E1DC] px-4 py-3 text-xs font-semibold">Cancel</button>}</div>
                    </div>
                  </div>
                  <div className={panelClass}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">Product catalog</h3>
                        <p className="mt-1 text-xs text-[#62635F]">Drafts stay private. Mark a product ready for the next storefront stage.</p>
                      </div>
                      <span className="rounded-full bg-[#F8F8F6] px-3 py-1.5 text-[10px] font-semibold text-[#62635F]">Internal catalog</span>
                    </div>
                    <div className="mt-5 space-y-3">
                      {digitalProducts.length ? [...digitalProducts].sort((a, b) => b.id - a.id).map((product) => (
                        <article key={product.id} className="rounded-xl border border-[#E2E1DC] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-semibold">{product.name}</h4>
                                <span className={product.status === "Ready" ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700" : "rounded-full bg-[#F8F8F6] px-2.5 py-1 text-[10px] font-semibold text-[#62635F]"}>{product.status}</span>
                              </div>
                              <p className="mt-1 text-xs text-[#62635F]">{product.kind}{product.category ? " · " + product.category : ""} · Added {new Date(product.createdAt).toLocaleDateString()}</p>
                              {product.description && <p className="mt-3 whitespace-pre-line text-xs leading-5 text-[#62635F]">{product.description}</p>}
                            </div>
                            <p className="text-sm font-semibold">{money(product.price, product.currency)}</p>
                          </div>
                          {product.file && <p className="mt-3 text-xs text-[#62635F]">Attached file: {product.file.name} · {(product.file.sizeBytes / (1024 * 1024)).toFixed(2)} MB</p>}
                          <div className="mt-4 flex flex-wrap gap-2">
                            <label className="cursor-pointer rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">{productFileBusyId === product.id ? "Uploading…" : product.file ? "Replace file" : "Upload file"}<input type="file" className="sr-only" disabled={productFileBusyId === product.id} accept=".pdf,.zip,.jpg,.jpeg,.png,.webp,.mp3,.mp4" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadDigitalProductFile(product, file); event.currentTarget.value = ""; }} /></label>
                            {product.file && <button onClick={() => void downloadDigitalProductFile(product)} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Download file</button>}
                            <button onClick={() => setDigitalProducts((items) => items.map((item) => item.id === product.id ? { ...item, status: item.status === "Ready" ? "Draft" : "Ready" } : item))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">{product.status === "Ready" ? "Move to draft" : product.status === "Draft" ? "Mark ready" : "Mark ready"}</button>
                             {product.status !== "Published" ? <button onClick={() => {
                               const needsFile = ["Download", "Template", "Audio & video", "Software"].includes(product.kind);
                               if (!activeOrganizationId) { setNotice("Select an organization workspace before publishing."); return; }
                               if (product.status !== "Ready") { setNotice("Mark this product ready before publishing."); return; }
                               if (needsFile && !product.file) { setNotice("Upload the product file before publishing it."); return; }
                               setDigitalProducts((items) => items.map((item) => item.id === product.id ? { ...item, status: "Published" } : item));
                               setNotice("Product published to your public storefront.");
                             }} className="rounded-lg border border-[#059669] px-3 py-2 text-xs font-semibold text-[#059669]">Publish</button> : <button onClick={() => setDigitalProducts((items) => items.map((item) => item.id === product.id ? { ...item, status: "Ready" } : item))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Unpublish</button>}
                            <button onClick={() => { setProductInput({ name: product.name, description: product.description, category: product.category, kind: product.kind, price: String(product.price) }); setEditingProductId(product.id); }} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Edit</button>
                            <button onClick={() => { if (confirm("Delete this product from the catalog?")) setDigitalProducts((items) => items.filter((item) => item.id !== product.id)); }} className="rounded-lg px-3 py-2 text-xs text-[#62635F] hover:text-red-700">Delete</button>
                          </div>
                        </article>
                      )) : <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">Your catalog is empty. Add your first digital product to begin organizing what your business can sell.</p>}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">CUSTOMER REQUESTS</p>
                      <h3 className="mt-2 text-xl font-semibold">Orders</h3>
                      <p className="mt-1 text-xs text-[#62635F]">Review customer requests, confirm payment after checking your payment channel, then mark fulfilment.</p>
                    </div>
                    <span className="rounded-xl border border-[#E2E1DC] px-3 py-2 text-xs text-[#62635F]">{commerceOrders.length} orders</span>
                  </div>
                  <div className="mt-5 space-y-3">
                    {ordersLoading ? <p className="text-sm text-[#62635F]">Loading orders…</p> : commerceOrders.length ? commerceOrders.map((order) => (
                      <article key={order.id} className="rounded-xl border border-[#E2E1DC] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold">{order.product_name}</h4>
                            <p className="mt-1 text-xs text-[#62635F]">{order.customer_name} · <a className="underline" href={"mailto:" + order.customer_email}>{order.customer_email}</a></p>
                            {order.customer_note && <p className="mt-2 text-xs text-[#62635F]">{order.customer_note}</p>}
                            <p className="mt-2 text-[10px] text-[#9AA5B5]">{new Date(order.created_at.replace(" ", "T") + (order.created_at.includes("Z") ? "" : "Z")).toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold">{money(order.amount, order.currency as Currency)}</p>
                            <p className="mt-1 text-[10px] text-[#62635F]">Payment: {order.payment_status}</p>
                            <p className="text-[10px] text-[#62635F]">Fulfilment: {order.fulfillment_status}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {order.client_id ? <button onClick={() => { setSelectedClientId(order.client_id); setSection("Clients"); }} className="rounded-lg bg-[#E6F4EF] px-3 py-2 text-xs font-semibold text-[#047857]">Open linked client</button> : ["owner", "admin"].includes(activeOrganization?.role || "") ? <button disabled={orderActionBusyId === order.id} onClick={() => void updateCommerceOrder(order, { linkCustomer: true })} className="rounded-lg border border-[#059669]/30 px-3 py-2 text-xs font-semibold text-[#059669] disabled:opacity-50">{orderActionBusyId === order.id ? "Linking…" : "Add to Clients"}</button> : <span className="self-center text-[10px] text-[#8491A4]">Client link requires an owner or admin</span>}
                          {order.payment_status !== "confirmed" && <button disabled={orderActionBusyId === order.id} onClick={() => {
                            const reference = window.prompt("Enter the payment reference or a short confirmation note. Only confirm after checking the payment in your payment channel.");
                            if (reference && reference.trim().length >= 2) void updateCommerceOrder(order, { paymentStatus: "confirmed", paymentReference: reference.trim() });
                          }} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold disabled:opacity-50">Confirm payment</button>}
                          {order.payment_status === "confirmed" && order.fulfillment_status === "pending" && <button disabled={orderActionBusyId === order.id} onClick={() => void updateCommerceOrder(order, { fulfillmentStatus: "fulfilled" })} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold disabled:opacity-50">Mark fulfilled</button>}
                          {order.fulfillment_status === "pending" && <button disabled={orderActionBusyId === order.id} onClick={() => void updateCommerceOrder(order, { fulfillmentStatus: "cancelled" })} className="rounded-lg px-3 py-2 text-xs text-[#9B4545] disabled:opacity-50">Cancel order</button>}
                          {order.payment_reference && <span className="self-center text-[10px] text-[#8491A4]">Reference: {order.payment_reference}</span>}
                        </div>
                      </article>
                    )) : <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">No customer orders yet. Published products can receive order requests from your storefront.</p>}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
                  <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#059669]">What comes next</p>
                  <h3 className="mt-2 text-lg font-semibold">From catalog to digital storefront</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-[#62635F]">Your public catalog is available at <a className="font-semibold text-[#059669] underline" href={"/store?organizationId=" + encodeURIComponent(activeOrganizationId)} target="_blank" rel="noreferrer">Open storefront ↗</a>. Only published products appear there. Checkout, verified payment notifications and automatic customer delivery are not enabled yet.</p>
                </div>
              </div>
            )}
            {section === "More" && (
              <div>
                <div className="mb-7 max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">TOOLS WHEN YOU NEED THEM</p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-tight">Everything else, out of your way.</h2>
                  <p className="mt-3 text-sm leading-6 text-[#62635F]">The main workflow stays focused on projects. Open these supporting tools when a specific job calls for them.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {[{title:"Proposals & documents",body:"Prepare client proposals and print-ready project documents.",target:"Proposals"},{title:"Time & project performance",body:"Track work sessions, labour cost and estimated project contribution.",target:"Time & Profit"},{title:"Pricing setup",body:"Set your hourly floor, project estimate and margin assumptions.",target:"Pricing"},{title:"Scope control",body:"Record extra requests and track approval evidence.",target:"Scope Control"},{title:"Business expenses",body:"Record direct project costs and overheads.",target:"Expenses"},{title:"Website Connect",body:"Connect website enquiries to one shared inbox and your CRM.",target:"Website Connect"}].map((item) => <button key={item.target} onClick={() => setSection(item.target)} className="rounded-2xl border border-[#E2E1DC] bg-white p-6 text-left transition hover:border-[#059669]/30"><span className="text-base font-semibold">{item.title}</span><span className="mt-2 block text-sm leading-6 text-[#62635F]">{item.body}</span><span className="mt-5 block text-xs font-semibold text-[#059669]">Open tool ↗</span></button>)}
                </div>
              </div>
            )}

            {section === "Website Connect" && (
              <div className="space-y-6">
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">CONNECTED CUSTOMER INTAKE</p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-tight">Bring every website enquiry into Core.</h2>
                  <p className="mt-3 text-sm leading-6 text-[#62635F]">Connect a website once. Its enquiries arrive in this workspace, where your team can review the original message and connect it to the right customer. Existing website forms can send submissions to the same secure endpoint.</p>
                </div>
                <div className={panelClass}>
                  <h3 className="text-lg font-semibold">Connect a website</h3>
                  <p className="mt-1 text-sm leading-6 text-[#62635F]">Use the domain without a page path, for example example.com. You must be a workspace owner or admin.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                    <label className="text-xs font-medium text-[#62635F]">Connection name<input className={inputClass + " mt-2"} maxLength={80} placeholder="Main website" value={websiteConnectionName} onChange={(event) => setWebsiteConnectionName(event.target.value)} /></label>
                    <label className="text-xs font-medium text-[#62635F]">Website domain<input className={inputClass + " mt-2"} maxLength={253} placeholder="example.com" value={websiteConnectionDomain} onChange={(event) => setWebsiteConnectionDomain(event.target.value)} /></label>
                    <button disabled={websiteConnectBusy} onClick={async () => {
                      setWebsiteConnectError(""); setWebsiteConnectBusy(true);
                      try {
                        const response = await fetch("/api/website/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, name: websiteConnectionName, domain: websiteConnectionDomain }) });
                        const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Website connection could not be created.");
                        setWebsiteConnectionName(""); setWebsiteConnectionDomain("");
                        setWebsiteForms((current) => [{ id: payload.form.id, public_id: payload.form.publicId, name: payload.form.name, website_domain: payload.form.domain, verification_token: payload.form.verificationToken, verified_at: null, is_active: 1, created_at: new Date().toISOString() }, ...current]);
                        setNotice("Website connection created. Add its DNS verification record to activate it.");
                      } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "Website connection could not be created."); }
                      finally { setWebsiteConnectBusy(false); }
                    }} className="self-end rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{websiteConnectBusy ? "Connecting…" : "Connect website"}</button>
                  </div>
                  {websiteConnectError && <p role="alert" className="mt-3 text-sm text-red-600">{websiteConnectError}</p>}
                </div>
                <div className={panelClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Connected websites</h3><p className="mt-1 text-sm text-[#62635F]">Verify domain ownership before accepting public submissions.</p></div><button onClick={async () => {
                    setWebsiteConnectError("");
                    try { const response = await fetch("/api/website/connect?organizationId=" + encodeURIComponent(activeOrganizationId)); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Connections could not be loaded."); setWebsiteForms(payload.forms || []); setWebsiteSubmissions(payload.submissions || []); }
                    catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "Connections could not be loaded."); }
                  }} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Refresh</button></div>
                  <div className="mt-4 space-y-4">
                    {websiteForms.map((form) => <article key={form.id} className="rounded-xl border border-[#E2E1DC] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="font-semibold">{form.name}</h4><p className="mt-1 text-sm text-[#62635F]">{form.website_domain}</p></div><span className={"rounded-full px-3 py-1 text-xs font-semibold " + (form.verified_at ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{form.verified_at ? "Verified" : "Verification required"}</span></div>
                      {!form.verified_at && <div className="mt-4 rounded-lg bg-[#F5F7FB] p-3 text-sm"><p className="font-semibold">Add this DNS TXT record</p><p className="mt-2 text-xs text-[#62635F]">Name / Host</p><code className="block break-all text-xs">_core-verify.{form.website_domain}</code><p className="mt-2 text-xs text-[#62635F]">Value</p><code className="block break-all text-xs">core-verification={form.verification_token}</code><button onClick={async () => { try { await navigator.clipboard.writeText("Name: _core-verify." + form.website_domain + "\nValue: core-verification=" + form.verification_token); setNotice("DNS verification record copied."); } catch { setWebsiteConnectError("Clipboard access was blocked. Copy the DNS values manually."); } }} className="mt-3 rounded-lg border border-[#E2E1DC] bg-white px-3 py-2 text-xs font-semibold">Copy DNS record</button><button onClick={async () => { setWebsiteConnectBusy(true); try { const response = await fetch("/api/website/connect", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, formId: form.id, action: "verify" }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Domain could not be verified."); setWebsiteForms((current) => current.map((item) => item.id === form.id ? { ...item, verified_at: new Date().toISOString() } : item)); setNotice("Website domain verified."); } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "Domain could not be verified."); } finally { setWebsiteConnectBusy(false); } }} className="ml-2 mt-3 rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white">Verify domain</button></div>}
                      {form.verified_at && <div className="mt-4 rounded-lg bg-[#F5F7FB] p-3"><p className="text-sm font-semibold">Website submission endpoint</p><code className="mt-2 block break-all text-xs">https://core.crt.rw/api/website/submit</code><p className="mt-2 text-xs text-[#62635F]">Public form ID</p><code className="block break-all text-xs">{form.public_id}</code><button onClick={async () => { const snippet = 'fetch("https://core.crt.rw/api/website/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ formId: "' + form.public_id + '", name, email, company, phone, message, sourceUrl: window.location.href, consent: true, website: "" }) });'; try { await navigator.clipboard.writeText(snippet); setNotice("Website integration example copied."); } catch { setWebsiteConnectError("Clipboard access was blocked. Copy the public form ID manually."); } }} className="mt-3 rounded-lg border border-[#E2E1DC] bg-white px-3 py-2 text-xs font-semibold">Copy integration example</button><button onClick={async () => { const snippet = '<iframe src="https://core.crt.rw/website/' + form.public_id + '" title="Contact form" width="100%" height="620" style="border:0;max-width:100%" loading="lazy"></iframe>'; try { await navigator.clipboard.writeText(snippet); setNotice("Hosted enquiry form embed copied."); } catch { setWebsiteConnectError("Clipboard access was blocked. Copy the public form ID manually."); } }} className="ml-2 mt-3 rounded-lg border border-[#E2E1DC] bg-white px-3 py-2 text-xs font-semibold">Copy hosted form embed</button>
                        {(activeOrganization?.role === "owner" || activeOrganization?.role === "admin") && (<>
<div className="mt-4 border-t border-[#E2E1DC] pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Server API access</p><p className="mt-1 text-xs text-[#62635F]">For WordPress plugins and your own backend. Keep the key on your server only.</p></div><button onClick={async () => {
                            setWebsiteConnectBusy(true); setWebsiteConnectError("");
                            try {
                              const response = await fetch("/api/website/credentials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, formId: form.id, name: "Website server integration" }) });
                              const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "API key could not be created.");
                              setWebsiteIssuedApiKey({ formId: form.id, token: payload.key.token, name: payload.key.name });
                              setWebsiteApiKeys((current) => [{ id: payload.key.id, form_id: form.id, name: payload.key.name, token_prefix: payload.key.tokenPrefix, token_last_four: payload.key.lastFour, created_at: new Date().toISOString(), last_used_at: null, revoked_at: null }, ...current]);
                            } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "API key could not be created."); }
                            finally { setWebsiteConnectBusy(false); }
                          }} className="rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white">Create server API key</button></div>
                          {websiteIssuedApiKey?.formId === form.id && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-semibold text-amber-900">Copy this key now. It will not be shown again.</p><code className="mt-2 block break-all text-xs text-amber-950">{websiteIssuedApiKey.token}</code><button onClick={async () => { try { await navigator.clipboard.writeText(websiteIssuedApiKey.token); setNotice("Server API key copied."); } catch { setWebsiteConnectError("Clipboard access was blocked. Copy the key manually."); } }} className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold">Copy API key</button></div>}
                          <div className="mt-3 space-y-2">{websiteApiKeys.filter((key) => key.form_id === form.id).map((key) => <div key={key.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E1DC] bg-white p-3"><div><p className="text-xs font-semibold">{key.name}</p><p className="mt-1 text-xs text-[#62635F]">{key.token_prefix}…{key.token_last_four} · {key.revoked_at ? "Revoked" : key.last_used_at ? "Used " + new Date(key.last_used_at.replace(" ", "T") + "Z").toLocaleString() : "Not used yet"}</p></div>{!key.revoked_at && <button onClick={async () => { setWebsiteConnectBusy(true); try { const response = await fetch("/api/website/credentials", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, keyId: key.id }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "API key could not be revoked."); setWebsiteApiKeys((current) => current.map((item) => item.id === key.id ? { ...item, revoked_at: new Date().toISOString() } : item)); if (websiteIssuedApiKey?.formId === form.id) setWebsiteIssuedApiKey(null); setNotice("API key revoked."); } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "API key could not be revoked."); } finally { setWebsiteConnectBusy(false); } }} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Revoke</button>}</div>)}</div>
                        </div>
                        </>)}
</div>}
                    </article>)}
                    {!websiteForms.length && <p className="py-6 text-center text-sm text-[#62635F]">No websites connected yet. Add your first domain above.</p>}
                  </div>
                </div>
                <div className={panelClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Website Inbox</h3><p className="mt-1 text-sm text-[#62635F]">Original enquiries are preserved separately from leads and client profiles.</p></div><span className="text-xs text-[#62635F]">{websiteSubmissions.length} submissions · latest 200</span></div>
                  <div className="mt-4 divide-y divide-[#E7ECF3]">
                    {websiteSubmissions.map((item) => <article key={item.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-semibold">{item.contact_name}</h4><p className="mt-1 text-xs text-[#62635F]">{[item.email, item.phone, item.company, item.form_name].filter(Boolean).join(" · ")}</p></div><span className="text-xs text-[#62635F]">{new Date(item.created_at.replace(" ", "T") + (item.created_at.includes("Z") ? "" : "Z")).toLocaleString()}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#334155]">{item.message}</p>{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-xs text-[#059669] underline">Source page ↗</a>}<p className="mt-2 text-xs text-[#62635F]">Status: {item.status === "new" ? "New" : item.status}{item.client_id ? " · Linked to client #" + item.client_id : ""}{leads.some((lead) => lead.sourceSubmissionId === item.id) ? " · Added to Leads" : ""}</p>{!leads.some((lead) => lead.sourceSubmissionId === item.id) && <button disabled={websiteConnectBusy} onClick={async () => { setWebsiteConnectBusy(true); setWebsiteConnectError(""); try { const response = await fetch("/api/website/connect", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, formId: item.form_id, action: "createLead", submissionId: item.id }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Enquiry could not be added to Leads."); setLeads((current) => current.some((lead) => lead.sourceSubmissionId === item.id) ? current : [{ id: payload.leadId, name: item.contact_name, email: item.email, company: item.company, phone: item.phone || undefined, sourceMessage: item.message || undefined, source: "Website", value: 0, nextFollowUp: "", status: "New", sourceSubmissionId: item.id }, ...current]); if (Number.isSafeInteger(payload.workspaceVersion)) cloudVersionRef.current = payload.workspaceVersion; setNotice(payload.alreadyExists ? "This enquiry was already in Leads." : "Website enquiry added to your lead pipeline."); } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "Enquiry could not be added to Leads."); } finally { setWebsiteConnectBusy(false); } }} className="mt-3 rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Add to Leads</button>}{item.email && !item.client_id && <button disabled={websiteConnectBusy} onClick={async () => { setWebsiteConnectBusy(true); setWebsiteConnectError(""); try { const response = await fetch("/api/website/connect", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: activeOrganizationId, formId: item.form_id, action: "linkClient", submissionId: item.id }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Enquiry could not be linked."); setWebsiteSubmissions((current) => current.map((entry) => entry.id === item.id ? { ...entry, client_id: payload.clientId, status: "linked" } : entry)); } catch (error) { setWebsiteConnectError(error instanceof Error ? error.message : "Enquiry could not be linked."); } finally { setWebsiteConnectBusy(false); } }} className="ml-2 mt-3 rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold disabled:opacity-50">Link to existing client</button>}</article>)}
                    {!websiteSubmissions.length && <p className="py-8 text-center text-sm text-[#62635F]">Website enquiries will appear here after a verified connection receives its first submission.</p>}
                  </div>
                </div>
                {websiteConnectError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{websiteConnectError}</p>}
                <p className="text-xs leading-5 text-[#62635F]">Website Connect preserves the original enquiry and lets your team add it to Leads when it is ready for follow-up. Adding a lead does not automatically create a client or mark the enquiry as a sale.</p>
              </div>
            )}
            {section === "Pricing" && (
              <div className="grid gap-5 xl:grid-cols-[1fr_.85fr]">
                <div className={panelClass}>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">
                    Rate calculator
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold">Know your minimum.</h2>
                  <p className="mt-2 text-sm leading-6 text-[#62635F]">
                    Set your monthly income target, business costs and realistic billable hours.
                  </p>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-2 block text-xs text-[#62635F]">Currency</span>
                      <select
                        className={inputClass}
                        value={currency}
                        onChange={(e) => {
                          const next = e.target.value as Currency;
                          const hasRecords =
                            projects.length > 0 ||
                            expenses.length > 0 ||
                            Boolean(proposal.amount) ||
                            rateInputs.monthlyPay !== "4200" ||
                            rateInputs.expenses !== "650";
                          if (
                            next !== currency &&
                            hasRecords &&
                            !confirm(
                              "Changing currency only changes the displayed currency label. It does not convert existing amounts. Continue?",
                            )
                          )
                            return;
                          setCurrency(next);
                        }}
                      >
                        {CURRENCIES.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="sm:col-span-2 -mt-1 text-xs leading-5 text-[#62635F]">
                      Choose one currency for this workspace. Currency selection formats amounts; it
                      does not convert exchange rates. Set it before entering records.
                    </p>
                    {[
                      ["Monthly income target", "monthlyPay"],
                      ["Monthly overhead (excluding project costs)", "expenses"],
                      ["Billable hours per month", "hours"],
                      ["Estimated project hours", "projectHours"],
                      ["Contingency (%)", "contingency"],
                      ["Target gross margin (%)", "targetMargin"],
                    ].map(([label, key]) => (
                      <label key={key} className="block">
                        <span className="mb-2 block text-xs text-[#62635F]">{label}</span>
                        <input
                          className={inputClass}
                          type="number"
                          min="0"
                          max={key === "targetMargin" ? "90" : undefined}
                          value={
                            rateInputs[key as keyof typeof rateInputs] ??
                            (key === "targetMargin" ? "20" : "")
                          }
                          onChange={(e) => setRateInputs((v) => ({ ...v, [key]: e.target.value }))}
                        />
                      </label>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#059669] p-6 text-[#FFFFFF]">
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-white">
                    Your estimate
                  </div>
                  <div className="mt-8 text-sm font-medium text-white">Minimum hourly rate</div>
                  <div className="mt-1 text-5xl font-semibold tracking-tight">
                    {money(hourlyFloor, currency)}
                    <span className="text-base"> / hr</span>
                  </div>
                  <div className="mt-8 border-t border-white/25 pt-5">
                    <div className="text-sm font-medium text-white">Suggested project quote</div>
                    <div className="mt-1 text-4xl font-semibold">{money(quote, currency)}</div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/25 pt-3 text-xs text-white">
                      <span>Cost + contingency</span>
                      <span>{money(projectCostWithBuffer, currency)}</span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-white">
                      The quote is calculated to leave your selected gross margin after the
                      estimated labour cost and contingency. It is a planning floor, not a guarantee
                      that the market will accept the price. Add project-specific costs separately
                      when preparing the proposal.
                    </p>
                    <button
                      onClick={() => {
                        setProposal((v) => ({ ...v, amount: quote.toFixed(2) }));
                        setSection("Proposals");
                        setNotice(
                          "Your pricing estimate has been added to a new proposal. Complete the client and scope details before downloading.",
                        );
                      }}
                      className="mt-6 w-full rounded-full bg-[#090A0C] px-5 py-3 text-sm font-bold text-[#FFFFFF] transition hover:bg-[#30415D]"
                    >
                      Use this quote in a proposal →
                    </button>
                  </div>
                </div>
              </div>
            )}
            {section === "History" && (() => {
              type HistoryItem = { id: string; kind: string; title: string; detail: string; date?: string; dateLabel: string; person: string; searchable: string };
              const normalized = historySearch.trim().toLowerCase();
              const items: HistoryItem[] = [
                ...leads.map((lead) => ({ id: `lead-${lead.id}`, kind: "Lead", title: lead.name || lead.company || "Unnamed enquiry", detail: `${lead.company || "Individual"} · ${lead.email || "No email"} · ${lead.status} stage · Source: ${lead.source}`, date: lead.nextFollowUp || undefined, dateLabel: lead.nextFollowUp ? "Next follow-up" : "Follow-up not scheduled", person: lead.name, searchable: `${lead.name} ${lead.company} ${lead.email}` })),
                ...clients.map((client) => ({ id: `client-${client.id}`, kind: "Client", title: client.name, detail: `${client.company || "Individual"} · ${client.email || "No email"} · Client record`, date: undefined, dateLabel: "Date not recorded", person: client.name, searchable: `${client.name} ${client.company} ${client.email}` })),
                ...savedProposals.map((record) => ({ id: `proposal-${record.id}`, kind: "Proposal", title: record.project, detail: `${record.clientCompany || record.client} · ${money(record.amount, record.currency)} · ${record.status}`, date: record.acceptedAt || record.sentAt || record.createdAt, dateLabel: record.acceptedAt ? "Accepted" : record.sentAt ? "Marked sent" : "Created", person: record.contactName || record.client, searchable: `${record.project} ${record.client} ${record.contactName} ${record.clientCompany} ${record.clientEmail}` })),
                ...projects.map((project) => ({ id: `project-${project.id}`, kind: "Project", title: project.name, detail: `${project.client} · ${project.status} · ${money(getProjectValue(project), currency)} project value`, date: project.due || undefined, dateLabel: project.due ? "Delivery due" : "Date not recorded", person: project.client, searchable: `${project.name} ${project.client}` })),
                ...tasks.map((task) => ({ id: `task-${task.id}`, kind: "Task", title: task.title, detail: `${task.projectId ? projects.find((project) => project.id === task.projectId)?.name || "Project" : "General task"} · ${task.done ? "Completed" : "Open"}`, date: task.due || undefined, dateLabel: task.due ? "Due date" : "Date not recorded", person: task.projectId ? projects.find((project) => project.id === task.projectId)?.client || "" : "", searchable: `${task.title} ${projects.find((project) => project.id === task.projectId)?.name || ""} ${projects.find((project) => project.id === task.projectId)?.client || ""}` })),
                ...paymentRecords.map((payment) => { const project = projects.find((item) => item.id === payment.projectId); return { id: `payment-${payment.id}`, kind: "Payment", title: `${money(payment.amount, currency)} received`, detail: `${project?.client || "Client not linked"} · ${project?.name || "Project not linked"} · ${payment.method}${payment.note ? ` · ${payment.note}` : ""}`, date: payment.date, dateLabel: "Payment recorded", person: project?.client || "", searchable: `${project?.client || ""} ${project?.name || ""} ${payment.method} ${payment.note}` }; }),
                ...scopeChanges.map((change) => { const project = projects.find((item) => item.id === change.projectId); return { id: `change-${change.id}`, kind: "Scope change", title: change.title, detail: `${project?.client || "Client not linked"} · ${project?.name || "Project not linked"} · ${change.status} · ${money(change.fee, currency)}`, date: change.approvedAt || change.createdAt, dateLabel: change.approvedAt ? "Approved" : "Created", person: project?.client || "", searchable: `${change.title} ${change.description} ${project?.client || ""} ${project?.name || ""}` }; }),
              ].filter((item) => !normalized || `${item.kind} ${item.title} ${item.detail} ${item.searchable}`.toLowerCase().includes(normalized)).sort((a, b) => (Date.parse(b.date || "") || 0) - (Date.parse(a.date || "") || 0));
              return <div className="space-y-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">CUSTOMER CONTEXT</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">One history across the work.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#62635F]">Find a person or company to see the connected leads, proposals, projects, tasks, payments and scope changes in this workspace.</p></div><div className="text-xs text-[#62635F]">{items.length} records</div></div>
                <div className={panelClass}><label className="block text-xs font-semibold text-[#62635F]">Search customer, company, project or record<input className={`${inputClass} mt-2`} type="search" maxLength={200} placeholder="Start typing a name, email or company…" value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} /></label></div>
                <div className={panelClass}><div className="mb-4 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Customer history</h3><span className="text-xs text-[#62635F]">{items.length} matching records</span></div>
                  <div className="divide-y divide-[#E7ECF3]">{items.map((item) => <article key={item.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#E6F4EF] px-2.5 py-1 text-[10px] font-semibold text-[#059669]">{item.kind}</span><h4 className="text-sm font-semibold text-[#090A0C]">{item.title}</h4></div><p className="mt-1 text-xs leading-5 text-[#62635F]">{item.detail}{item.kind === "Lead" ? ` · Owner: ${leads.find((lead) => `lead-${lead.id}` === item.id)?.assigneeEmail || "Unassigned"}` : item.kind === "Task" ? ` · Assigned to: ${tasks.find((task) => `task-${task.id}` === item.id)?.assigneeEmail || "Unassigned"}` : ""}</p></div><div className="shrink-0 text-left sm:text-right"><p className="text-xs font-medium text-[#090A0C]">{item.date ? new Date(`${item.date.slice(0, 10)}T12:00:00`).toLocaleDateString() : "—"}</p><p className="mt-1 text-[10px] text-[#62635F]">{item.dateLabel}</p></div></article>)}{!items.length && <p className="py-8 text-center text-sm text-[#62635F]">{historySearch ? "No records match that search." : "Your customer history will appear here as you add leads, proposals, projects and payments."}</p>}</div>
                </div>
                <p className="text-[11px] leading-5 text-[#62635F]">History is assembled from records currently saved in this workspace. Core does not invent missing dates or imply that a proposal was emailed or signed.</p>
              </div>;
            })()}
            {section === "Leads" && (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  {(["New", "Qualified", "Proposal", "Won", "Lost"] as const).map((stage) => (
                    <div key={stage} className={panelClass}>
                      <div className="text-xs text-[#62635F]">{stage}</div>
                      <div className="mt-2 text-2xl font-semibold">{leads.filter((lead) => lead.status === stage).length}</div>
                    </div>
                  ))}
                </div>
                <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                  <div className={panelClass}>
                    <h2 className="text-xl font-semibold">Capture an enquiry</h2>
                    <p className="mt-2 text-xs leading-5 text-[#62635F]">Record the opportunity once. Move it through the pipeline, then convert it into a client when the work is real.</p>
                    <div className="mt-5 space-y-3">
                      <label className="block fos-type-label text-[#62635F]">Contact name
                        <input className={`${inputClass} mt-2`} maxLength={200} autoComplete="name" placeholder="Name or contact person" value={newLead.name} onChange={(e) => setNewLead((current) => ({ ...current, name: e.target.value }))} />
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Company · optional
                        <input className={`${inputClass} mt-2`} maxLength={200} autoComplete="organization" placeholder="Business or organization" value={newLead.company} onChange={(e) => setNewLead((current) => ({ ...current, company: e.target.value }))} />
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Email · optional
                        <input className={`${inputClass} mt-2`} maxLength={254} type="email" autoComplete="email" placeholder="name@example.com" value={newLead.email} onChange={(e) => setNewLead((current) => ({ ...current, email: e.target.value }))} />
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Lead source
                        <select className={`${inputClass} mt-2`} value={newLead.source} onChange={(e) => setNewLead((current) => ({ ...current, source: e.target.value }))}>
                          {["Website", "Referral", "Social media", "Outbound", "Event", "Other"].map((source) => <option key={source}>{source}</option>)}
                        </select>
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Potential value · optional ({currency})
                        <input className={`${inputClass} mt-2`} type="number" min="0" step="0.01" placeholder="0" value={newLead.value} onChange={(e) => setNewLead((current) => ({ ...current, value: e.target.value }))} />
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Next follow-up · optional
                        <input className={`${inputClass} mt-2`} type="date" value={newLead.nextFollowUp} onChange={(e) => setNewLead((current) => ({ ...current, nextFollowUp: e.target.value }))} />
                      </label>
                      <button onClick={() => {
                        if (!newLead.name.trim()) { setNotice("Add a contact name before saving this enquiry."); return; }
                        const value = Number(newLead.value || 0);
                        if (!Number.isFinite(value) || value < 0) { setNotice("Enter a valid potential value."); return; }
                        setLeads((items) => [{ id: Date.now(), name: newLead.name.trim(), email: newLead.email.trim(), company: newLead.company.trim(), source: newLead.source, value, nextFollowUp: newLead.nextFollowUp, status: "New" }, ...items]);
                        setNewLead({ name: "", email: "", company: "", source: "Website", value: "", nextFollowUp: "" });
                        setNotice("Enquiry added to your lead pipeline.");
                      }} className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold">Save enquiry</button>
                    </div>
                  </div>
                  <div className={panelClass}>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-xl font-semibold">Lead pipeline</h2>
                      <span className="text-xs text-[#62635F]">{leads.length} opportunities</span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-lg border border-[#E2E1DC] bg-[#F8F8F6] p-1" role="group" aria-label="Lead view">
                        <button type="button" aria-pressed={leadView === "table"} onClick={() => setLeadView("table")} className={`rounded-md px-3 py-2 text-xs font-semibold ${leadView === "table" ? "bg-white text-[#047857] shadow-sm" : "text-[#62635F]"}`}>Table</button>
                        <button type="button" aria-pressed={leadView === "cards"} onClick={() => setLeadView("cards")} className={`rounded-md px-3 py-2 text-xs font-semibold ${leadView === "cards" ? "bg-white text-[#047857] shadow-sm" : "text-[#62635F]"}`}>Cards</button>
                      </div>
                      <span className="text-[11px] text-[#62635F]">Use Table to scan, search, sort and customise columns. Switch to Cards for lead actions.</span>
                    </div>
                    {leadView === "table" ? (
                      <DataTable
                        ariaLabel="Lead pipeline records"
                        searchPlaceholder="Search name, company, email, owner or stage…"
                        emptyMessage="No leads match your search."
                        getRowKey={(row) => row.id}
                        rows={leads.map((lead) => ({
                          id: lead.id,
                          name: lead.name,
                          company: lead.company || "—",
                          email: lead.email || "—",
                          source: lead.source,
                          value: lead.value,
                          followUp: lead.nextFollowUp || "—",
                          owner: lead.assigneeEmail || "Unassigned",
                          stage: lead.status,
                        }))}
                        columns={[
                          { key: "name", label: "Contact", getValue: (row) => row.name },
                          { key: "company", label: "Company", getValue: (row) => row.company },
                          { key: "email", label: "Email", getValue: (row) => row.email },
                          { key: "source", label: "Source", getValue: (row) => row.source },
                          { key: "value", label: `Potential value (${currency})`, getValue: (row) => row.value, render: (row) => row.value > 0 ? money(row.value, currency) : "Not estimated" },
                          { key: "followUp", label: "Next follow-up", getValue: (row) => row.followUp },
                          { key: "owner", label: "Owner", getValue: (row) => row.owner },
                          { key: "stage", label: "Stage", getValue: (row) => row.stage },
                        ]}
                      />
                    ) : <div className="mt-5 space-y-3">
                      {leads.length ? leads.map((lead) => (
                        <article key={lead.id} className="rounded-xl border border-[#E2E1DC] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold">{lead.name}</h3>
                              <p className="mt-1 text-xs text-[#62635F]">{lead.company || "No company"}{lead.email ? ` · ${lead.email}` : ""} · {lead.source}</p>
                              <p className="mt-2 text-xs text-[#62635F]">{lead.value > 0 ? `Potential ${money(lead.value, currency)}` : "Value not estimated"}{lead.nextFollowUp ? ` · Follow up ${lead.nextFollowUp}` : ""}{lead.assigneeEmail ? ` · Owner: ${lead.assigneeEmail}` : " · Unassigned"}</p>
                              {lead.phone && <p className="mt-1 text-xs text-[#62635F]">Phone: {lead.phone}</p>}
                              {lead.sourceMessage && <p className="mt-3 max-w-3xl whitespace-pre-wrap rounded-lg bg-[#F5F7FB] p-3 text-xs leading-5 text-[#475569]">Original enquiry: {lead.sourceMessage}</p>}
                            </div>
                            <select aria-label={`Owner for ${lead.name}`} className="fos-field max-w-48 text-xs" value={lead.assigneeEmail || ""} onChange={(e) => setLeads((items) => items.map((item) => item.id === lead.id ? { ...item, assigneeEmail: e.target.value || undefined } : item))}><option value="">Unassigned</option>{(members.some((member) => member.email === account?.email) ? members : [...members, ...(account ? [{ userId: account.id, email: account.email, role: activeOrganization?.role || "member", joinedAt: "" } as OrganizationMember] : [])]).map((member) => <option key={member.userId} value={member.email}>{member.email}</option>)}</select>
                            <select aria-label={`Stage for ${lead.name}`} className="fos-field max-w-36 text-xs" value={lead.status} onChange={(e) => setLeads((items) => items.map((item) => item.id === lead.id ? { ...item, status: e.target.value as Lead["status"] } : item))}>
                              {(["New", "Qualified", "Proposal", "Won", "Lost"] as const).map((stage) => <option key={stage}>{stage}</option>)}
                            </select>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-3">
                            <button onClick={() => {
                              setProposal((current) => ({ ...current, documentType: "proposal", client: lead.company || lead.name, clientEmail: lead.email, project: "", deliverables: "", timeline: "", amount: lead.value > 0 ? String(lead.value) : "", terms: "", leadId: String(lead.id), clientId: lead.clientId ? String(lead.clientId) : "" }));
                              setSection("Proposals");
                              setNotice("Lead details added to a new proposal draft. Complete the scope and investment, then save it.");
                            }} className="rounded-lg bg-[#E6F4EF] px-3 py-2 text-xs font-semibold text-[#047857]">Prepare proposal</button>
                            {lead.status !== "Lost" && <button onClick={() => {
                              const existing = clients.find((client) =>
                                (lead.email && client.email.trim().toLowerCase() === lead.email.trim().toLowerCase()) ||
                                (client.name.trim().toLowerCase() === lead.name.trim().toLowerCase() && client.company.trim().toLowerCase() === lead.company.trim().toLowerCase()),
                              );
                              const resolved = existing || { id: Math.max(Date.now(), ...clients.map((client) => client.id + 1)), name: lead.name, email: lead.email, company: lead.company };
                              if (!existing) setClients((items) => [...items, resolved]);
                              setLeads((items) => items.map((item) => item.id === lead.id ? { ...item, clientId: resolved.id, status: "Won" } : item));
                              setNotice("Lead marked as won and linked to its client record. Existing matching clients are not duplicated.");
                            }} className="rounded-lg bg-[#E6F4EF] px-3 py-2 text-xs font-semibold text-[#047857]">Convert to client</button>}
                            <button onClick={() => { setLeads((items) => items.filter((item) => item.id !== lead.id)); setSavedProposals((items) => items.map((record) => record.leadId === lead.id ? { ...record, leadId: null } : record)); }} className="rounded-lg px-3 py-2 text-xs text-[#62635F] hover:text-red-700">Remove</button>
                          </div>
                        </article>
                      )) : <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">No enquiries yet. Add your first lead to start tracking opportunities and follow-ups.</p>}
                    </div>}
                  </div>
                </div>
              </div>
            )}
            {section === "Clients" && (
              <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                <div className={panelClass}>
                  <h2 className="text-xl font-semibold">Add a client</h2>
                  <p className="mt-2 text-xs text-[#62635F]">Keep your contact list organized.</p>
                  <div className="mt-5 space-y-3">
                    <label className="block fos-type-label text-[#62635F]">Client name
                      <input
                        className={`${inputClass} mt-2`}
                        placeholder="e.g. Alex Morgan"
                        maxLength={200}
                        autoComplete="name"
                        value={newClient.name}
                        onChange={(e) => setNewClient((v) => ({ ...v, name: e.target.value }))}
                      />
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Company · optional
                      <input
                        className={`${inputClass} mt-2`}
                        placeholder="Company or organization"
                        maxLength={200}
                        autoComplete="organization"
                        value={newClient.company}
                        onChange={(e) => setNewClient((v) => ({ ...v, company: e.target.value }))}
                      />
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Email · optional
                      <input
                        className={`${inputClass} mt-2`}
                        placeholder="name@example.com"
                        maxLength={254}
                        type="email"
                        autoComplete="email"
                        value={newClient.email}
                        onChange={(e) => setNewClient((v) => ({ ...v, email: e.target.value }))}
                      />
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Phone · optional
                      <input className={inputClass + " mt-2"} placeholder="Phone number" maxLength={40} autoComplete="tel" value={newClient.phone} onChange={(e) => setNewClient((v) => ({ ...v, phone: e.target.value }))} />
                    </label>
                    <button
                      onClick={addClient}
                      className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold"
                    >
                      Save client
                    </button>
                  </div>
                </div>
                <div className={panelClass}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">Client directory</h2>
                    <span className="text-xs text-[#62635F]">{clients.length} contacts</span>
                  </div>
                  <input className={inputClass + " mt-4"} aria-label="Search clients" placeholder="Search name, company, email or phone…" value={clientSearch} onChange={(event) => setClientSearch(event.target.value)} />
                  <div className="mt-4 space-y-3">
                    {clients.filter((client) => [client.name, client.company, client.email, client.phone || ""].some((value) => value.toLowerCase().includes(clientSearch.toLowerCase()))).length ? (
                      clients.filter((client) => [client.name, client.company, client.email, client.phone || ""].some((value) => value.toLowerCase().includes(clientSearch.toLowerCase()))).map((c) => {
                        const clientProjects = projects.filter((project) => project.clientId === c.id || (!project.clientId && (project.client.toLowerCase() === (c.company || c.name).toLowerCase() || project.client.toLowerCase() === c.name.toLowerCase())));
                        const projectIds = new Set(clientProjects.map((project) => project.id));
                        const clientProposals = savedProposals.filter((record) => record.clientId === c.id || (!record.clientId && ((c.email && record.clientEmail.toLowerCase() === c.email.toLowerCase()) || (c.company && record.clientCompany.toLowerCase() === c.company.toLowerCase()) || record.client.toLowerCase() === c.name.toLowerCase())));
                        const activity = [
                          ...leads.filter((lead) => lead.clientId === c.id || (!lead.clientId && ((c.email && lead.email.toLowerCase() === c.email.toLowerCase()) || (c.company && lead.company.toLowerCase() === c.company.toLowerCase())))).map((lead) => ({ id: "lead-" + lead.id, kind: "Lead", title: lead.name + " · " + lead.status, date: lead.nextFollowUp, detail: "Follow-up" })),
                          ...clientProposals.map((record) => ({ id: "proposal-" + record.id, kind: "Proposal", title: record.project + " · " + record.status, date: record.createdAt.slice(0, 10), detail: money(record.amount, record.currency) })),
                          ...clientProjects.map((project) => ({ id: "project-" + project.id, kind: "Project", title: project.name + " · " + project.status, date: project.due, detail: money(Math.max(0, getProjectValue(project) - project.paid), currency) + " outstanding" })),
                          ...tasks.filter((task) => task.projectId !== null && projectIds.has(task.projectId)).map((task) => ({ id: "task-" + task.id, kind: "Task", title: task.title + (task.done ? " · Completed" : " · Open"), date: task.due, detail: task.assigneeEmail || "Unassigned" })),
                          ...clientProjects.flatMap((project) => (project.milestones || []).map((milestone) => ({ id: "milestone-" + project.id + "-" + milestone.id, kind: "Milestone", title: milestone.title + (milestone.done ? " · Completed" : " · Upcoming"), date: milestone.due, detail: project.name }))),
                          ...timeEntries.filter((entry) => projectIds.has(entry.projectId)).map((entry) => ({ id: "time-" + entry.id, kind: "Time", title: entry.description || "Time logged", date: entry.startedAt.slice(0, 10), detail: projects.find((project) => project.id === entry.projectId)?.name || "Project" })),
                          ...scopeChanges.filter((change) => projectIds.has(change.projectId)).map((change) => ({ id: "scope-" + change.id, kind: "Scope change", title: change.title + " · " + change.status, date: change.createdAt.slice(0, 10), detail: money(change.fee, currency) })),
                          ...paymentRecords.filter((payment) => projectIds.has(payment.projectId)).map((payment) => ({ id: "payment-" + payment.id, kind: "Payment", title: money(payment.amount, currency) + " received", date: payment.date, detail: projects.find((project) => project.id === payment.projectId)?.name || "Project" })),
                          ...commerceOrders.filter((order) => order.client_id === c.id).map((order) => ({ id: "order-" + order.id, kind: "Commerce order", title: order.product_name + " · " + order.payment_status, date: order.created_at.slice(0, 10), detail: money(order.amount, order.currency as Currency) + " · " + order.fulfillment_status })),
                        ].filter((item) => item.date).sort((a, b) => b.date.localeCompare(a.date));
                        const exactDuplicate = clients.find((other) => other.id > c.id && other.name.trim().toLowerCase() === c.name.trim().toLowerCase() && other.company.trim().toLowerCase() === c.company.trim().toLowerCase());
                        const selected = selectedClientId === c.id;
                        return <article key={c.id} className={"rounded-xl border p-4 " + (selected ? "border-[#059669] bg-[#F8F8F6]" : "border-[#E2E1DC] bg-[#F8F8F6]")}>
                          <div className="flex items-start justify-between gap-3">
                            <button type="button" onClick={() => setSelectedClientId(selected ? null : c.id)} aria-expanded={selected} className="min-w-0 text-left">
                              <span className="block text-sm font-semibold">{c.name}</span>
                              <span className="mt-1 block text-xs text-[#62635F]">{c.company || "No company"} · {c.email || "No email"}{c.phone ? " · " + c.phone : ""}</span>
                              <span className="mt-2 block text-[11px] font-semibold text-[#059669]">{selected ? "Close profile ↑" : "Open customer profile →"}</span>
                            </button>
                            <div className="flex shrink-0 items-center gap-3">
                              {exactDuplicate && <button onClick={() => mergeClientDuplicates(c.id, exactDuplicate.id)} className="text-[11px] font-semibold text-[#059669]">Merge duplicate</button>}
                              <button onClick={() => { if (confirm("Remove " + c.name + " from the client directory? Related records will keep their saved names but lose this client link.")) { setClients((v) => v.filter((x) => x.id !== c.id)); setLeads((items) => items.map((lead) => lead.clientId === c.id ? { ...lead, clientId: undefined } : lead)); setSavedProposals((items) => items.map((record) => record.clientId === c.id ? { ...record, clientId: undefined } : record)); setProjects((items) => items.map((project) => project.clientId === c.id ? { ...project, clientId: undefined } : project)); } }} aria-label={"Remove client " + c.name} className="text-xs text-[#62635F] hover:text-red-700">Remove</button>
                            </div>
                          </div>
                          {selected && <div className="mt-5 border-t border-[#E2E1DC] pt-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="block text-xs text-[#62635F]">Phone
                                <input className={inputClass + " mt-2"} maxLength={40} value={c.phone || ""} onChange={(event) => updateClientDetails(c.id, { phone: event.target.value })} />
                              </label>
                              <div className="rounded-xl bg-white p-3"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#62635F]">Relationship summary</p><p className="mt-2 text-sm font-semibold">{clientProjects.length} projects · {clientProposals.length} proposals</p><p className="mt-1 text-xs text-[#62635F]">{activity.length} dated activity records</p><button type="button" onClick={() => startProposalForClient(c)} className="mt-3 w-full rounded-lg bg-[#E6F4EF] px-3 py-2.5 text-xs font-semibold text-[#047857]">Create proposal for this client</button></div>
                              <label className="block text-xs text-[#62635F] sm:col-span-2">Customer notes
                                <textarea className={inputClass + " mt-2 min-h-24"} maxLength={10000} value={c.notes || ""} placeholder="Record preferences, meeting notes, important context or next steps…" onChange={(event) => updateClientDetails(c.id, { notes: event.target.value })} />
                              </label>
                            </div>
                            <div className="mt-5">
                              <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Customer activity</h3><button onClick={() => { setHistorySearch(c.name); setSection("History"); }} className="text-xs font-semibold text-[#059669]">Open full history ↗</button></div>
                              <div className="mt-3 space-y-2">
                                {activity.slice(0, 8).map((item) => <div key={item.id} className="flex items-start justify-between gap-3 rounded-lg bg-white px-3 py-2.5"><div className="min-w-0"><p className="text-xs font-semibold">{item.title}</p><p className="mt-1 text-[11px] text-[#62635F]">{item.kind} · {item.detail}</p></div><span className="shrink-0 text-[10px] text-[#62635F]">{item.date}</span></div>)}
                                {!activity.length && <p className="rounded-lg bg-white p-3 text-xs text-[#62635F]">No dated activity is linked to this customer yet. Add a lead, proposal or project to build their history.</p>}
                              </div>
                            </div>
                          </div>}
                        </article>;
                      })
                    ) : (
                      <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">{clients.length ? "No clients match this search." : "Your client list is empty. Add a client to keep their details ready for projects and proposals."}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {section === "Projects" && (
              <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                <div className={panelClass}>
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-[#059669]">
                    {projects.length === 0 ? "START HERE · ABOUT 1 MINUTE" : "NEW WORK"}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">{projects.length === 0 ? "Add your first project." : "Create a project."}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#62635F]">
                    Start with the project name and agreed fee. You can add the rest later.
                  </p>
                  <div className="mt-5 space-y-3">
                    <label className="block">
                      <span className="mb-2 block text-xs text-[#62635F]">What are you working on?</span>
                      <input
                        className={inputClass}
                        placeholder="e.g. Brand photoshoot"
                        maxLength={200}
                        value={newProject.name}
                        onChange={(e) => setNewProject((v) => ({ ...v, name: e.target.value }))}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-xs text-[#62635F]">Agreed project fee ({currency})</span>
                      <input
                        className={inputClass}
                        type="number"
                        min="0"
                        step="any"
                        placeholder="e.g. 1200"
                        value={newProject.value}
                        onChange={(e) => setNewProject((v) => ({ ...v, value: e.target.value }))}
                      />
                    </label>
                    {clients.length > 0 && (
                      <label className="block">
                        <span className="mb-2 block text-xs text-[#62635F]">Client · optional</span>
                        <select
                          className={inputClass}
                          value={newProject.client}
                          onChange={(e) => setNewProject((v) => ({ ...v, client: e.target.value }))}
                        >
                          <option value="">Add client later</option>
                          {clients.map((c) => (
                            <option key={c.id} value={c.company || c.name}>
                              {c.company || c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {newProject.value && Number(newProject.value) > 0 && newProject.estimatedHours && Number(newProject.estimatedHours) > 0 && (
                      <div className="rounded-xl border border-[#059669]/20 bg-[#059669]/[.06] p-4" aria-live="polite">
                        <p className="text-xs font-bold uppercase tracking-[.14em] text-[#059669]">Quick project check</p>
                        <p className="mt-2 text-sm font-semibold">{money(Number(newProject.value) - Number(newProject.estimatedHours) * hourlyFloor, currency)}</p>
                        <p className="mt-1 text-xs leading-5 text-[#62635F]">Estimated contribution after your labour-cost allowance. Based on {newProject.estimatedHours} hours and your current pricing settings; not a guaranteed profit figure.</p>
                      </div>
                    )}
                    <details className="rounded-xl border border-[#E2E1DC] px-4 py-3">
                      <summary className="cursor-pointer text-sm font-medium text-[#62635F]">Add details (optional)</summary>
                      <div className="mt-4 space-y-3">
                        <label className="block">
                          <span className="mb-2 block text-xs text-[#62635F]">Estimated hours</span>
                          <input className={inputClass} type="number" min="0" step="0.5" placeholder="e.g. 12" value={newProject.estimatedHours} onChange={(e) => setNewProject((v) => ({ ...v, estimatedHours: e.target.value }))} />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-xs text-[#62635F]">Agreed scope and deliverables</span>
                          <textarea className={`${inputClass} min-h-20`} placeholder="What will you deliver?" maxLength={10000} value={newProject.scopeSummary} onChange={(e) => setNewProject((v) => ({ ...v, scopeSummary: e.target.value }))} />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-xs text-[#62635F]">Delivery date</span>
                          <input className={inputClass} type="date" value={newProject.due} onChange={(e) => setNewProject((v) => ({ ...v, due: e.target.value }))} />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-xs text-[#62635F]">Agreed payment date · optional</span>
                          <input className={inputClass} type="date" value={newProject.paymentDue} onChange={(e) => setNewProject((v) => ({ ...v, paymentDue: e.target.value }))} />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-xs text-[#62635F]">Included revision rounds</span>
                          <input className={inputClass} type="number" min="0" step="1" value={newProject.includedRevisions} onChange={(e) => setNewProject((v) => ({ ...v, includedRevisions: e.target.value }))} />
                        </label>
                      </div>
                    </details>
                    <button onClick={addProject} className="fos-primary-button w-full rounded-xl px-4 py-3.5 text-sm font-bold">
                      {projects.length === 0 ? "Create my first project" : "Create project"}
                    </button>
                    <p className="text-center text-xs text-[#62635F]">You can edit these details at any time.</p>
                  </div>
                </div>
                <div className={panelClass}>
                  <h2 className="text-xl font-semibold">Project tracker</h2>
                  <p className="mt-2 text-xs leading-5 text-[#62635F]">
                    Update delivery status and record payments you receive. This tracker does not
                    process payments.
                  </p>
                  <div className="mt-5 space-y-3">
                    {projects.length ? (
                      projects.map((p) => (
                        <div key={p.id} className="rounded-xl border border-[#E2E1DC] p-4">
                          <div className="flex flex-wrap justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold">{p.name}</div>
                              <div className="mt-1 text-xs text-[#62635F]">
                                {p.client} · Delivery: {p.due || "No deadline"}
                                {p.paymentDue ? ` · Payment due: ${p.paymentDue}${p.paymentDue < localDateKey() && p.paid < getProjectValue(p) ? " · OVERDUE" : ""}` : ""}
                              </div>
                              {p.scopeSummary && (
                                <div className="mt-2 max-w-xl text-xs leading-5 text-[#62635F]">
                                  {p.scopeSummary}
                                </div>
                              )}
                              <div className="mt-1 text-xs text-[#62635F]">
                                {p.usedRevisions ?? 0} / {p.includedRevisions ?? 2} included
                                revisions used
                              </div>
                              <div className="mt-3 max-w-sm">
                                <div className="flex items-center justify-between gap-2 text-[10px] text-[#62635F]">
                                  <span>{tasks.filter((task) => task.projectId === p.id && task.done).length} / {tasks.filter((task) => task.projectId === p.id).length} tasks complete</span>
                                  <span className={p.status === "Completed" ? "font-semibold text-[#26734D]" : p.due && p.due < localDateKey() ? "font-semibold text-[#B54747]" : "font-semibold text-[#62635F]"}>{p.status === "Completed" ? "Complete" : p.due && p.due < localDateKey() ? "Overdue" : "Active"}</span>
                                </div>
                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F0F0EC]"><div className="h-full rounded-full bg-[#059669]" style={{ width: (tasks.filter((task) => task.projectId === p.id).length ? Math.round(tasks.filter((task) => task.projectId === p.id && task.done).length / tasks.filter((task) => task.projectId === p.id).length * 100) : 0) + "%" }} /></div>
                              </div>
                            </div>
                            <div className="text-sm font-semibold">
                              {money(getProjectValue(p), currency)}
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                            <label className="sr-only" htmlFor={`project-status-${p.id}`}>Project status for {p.name}</label>
                            <select
                              id={`project-status-${p.id}`}
                              className="rounded-lg border border-[#E2E1DC] bg-[#F0F0EC] px-3 py-2 text-xs"
                              value={p.status}
                              onChange={(e) =>
                                setProjects((v) =>
                                  v.map((x) =>
                                    x.id === p.id ? { ...x, status: e.target.value } : x,
                                  ),
                                )
                              }
                            >
                              <option>Discovery</option>
                              <option>Proposal sent</option>
                              <option>In progress</option>
                              <option>Completed</option>
                            </select>
                            <div className="text-xs text-[#62635F]">Received {money(p.paid, currency)} · Outstanding {money(Math.max(0, getProjectValue(p) - p.paid), currency)}</div>
                            <button
                              onClick={() => downloadInvoice(p)}
                              className="text-xs font-semibold text-[#059669]"
                            >
                              Invoice ↓
                            </button>
                            <button onClick={() => { setNewProject({ name: p.name + " (copy)", client: p.client, value: String(getProjectValue(p)), due: "", paymentDue: "", estimatedHours: String(p.estimatedHours || ""), scopeSummary: p.scopeSummary || "", includedRevisions: String(p.includedRevisions ?? 2) }); setNotice("Project details loaded as a starting template. Review the fee, client and dates before creating it."); }} className="text-xs font-semibold text-[#059669]">Use as template</button>
                            <button
                              onClick={() => {
                                if (
                                  !confirm(
                                    `Delete ${p.name}? Its time sessions will be removed; linked expenses will become business overhead and tasks will become unassigned.`,
                                  )
                                )
                                  return;
                                setProjects((v) => v.filter((x) => x.id !== p.id));
                                setTimeEntries((v) =>
                                  v.filter((entry) => entry.projectId !== p.id),
                                );
                                setScopeChanges((v) =>
                                  v.filter((change) => change.projectId !== p.id),
                                );
                                setPaymentRecords((v) => v.filter((record) => record.projectId !== p.id));
                                setTasks((v) =>
                                  v.map((task) =>
                                    task.projectId === p.id ? { ...task, projectId: null } : task,
                                  ),
                                );
                                setExpenses((v) =>
                                  v.map((expense) =>
                                    expense.projectId === p.id
                                      ? { ...expense, projectId: null }
                                      : expense,
                                  ),
                                );
                              }}
                              aria-label={`Delete project ${p.name}`}
                              className="text-xs text-[#62635F] hover:text-red-700"
                            >
                              Delete
                            </button>
                          </div>
                          <details className="mt-4 rounded-xl border border-[#E2E1DC] px-3 py-3">
                            <summary className="cursor-pointer text-xs font-semibold text-[#62635F]">Payments · {paymentRecords.filter((record) => record.projectId === p.id).length} recorded</summary>
                            <label className="mt-3 block text-xs text-[#62635F]">Agreed payment date
                              <input className={`${inputClass} mt-1`} type="date" value={p.paymentDue || ""} onChange={(e) => setProjects((items) => items.map((item) => item.id === p.id ? { ...item, paymentDue: e.target.value } : item))} />
                            </label>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              <label className="text-xs text-[#62635F]">Amount received<input className={`${inputClass} mt-1`} type="number" min="0.01" step="any" placeholder={`Up to ${Math.max(0, getProjectValue(p) - p.paid)}`} value={paymentInputs[p.id]?.amount ?? ""} onChange={(e) => setPaymentInputs((items) => ({ ...items, [p.id]: { amount: e.target.value, date: items[p.id]?.date || localDateKey(), method: items[p.id]?.method || "Bank transfer", note: items[p.id]?.note || "" } }))} /></label>
                              <label className="text-xs text-[#62635F]">Date received<input className={`${inputClass} mt-1`} type="date" value={paymentInputs[p.id]?.date ?? localDateKey()} onChange={(e) => setPaymentInputs((items) => ({ ...items, [p.id]: { amount: items[p.id]?.amount || "", date: e.target.value, method: items[p.id]?.method || "Bank transfer", note: items[p.id]?.note || "" } }))} /></label>
                              <label className="text-xs text-[#62635F]">Payment method<select className={`${inputClass} mt-1`} value={paymentInputs[p.id]?.method ?? "Bank transfer"} onChange={(e) => setPaymentInputs((items) => ({ ...items, [p.id]: { amount: items[p.id]?.amount || "", date: items[p.id]?.date || localDateKey(), method: e.target.value, note: items[p.id]?.note || "" } }))}><option>Bank transfer</option><option>Cash</option><option>Card</option><option>Mobile money</option><option>Other</option></select></label>
                              <label className="text-xs text-[#62635F]">Reference / note · optional<input className={`${inputClass} mt-1`} maxLength={300} placeholder="Transaction reference" value={paymentInputs[p.id]?.note ?? ""} onChange={(e) => setPaymentInputs((items) => ({ ...items, [p.id]: { amount: items[p.id]?.amount || "", date: items[p.id]?.date || localDateKey(), method: items[p.id]?.method || "Bank transfer", note: e.target.value } }))} /></label>
                            </div>
                            <button onClick={() => recordPayment(p)} className="fos-primary-button mt-3 min-h-9 rounded-lg px-3 py-2 text-xs">Add payment record</button>
                            {paymentRecords.filter((record) => record.projectId === p.id).length > 0 && <div className="mt-4 space-y-2 border-t border-[#E2E1DC] pt-3">{paymentRecords.filter((record) => record.projectId === p.id).sort((a,b) => b.date.localeCompare(a.date)).map((record) => <div key={record.id} className="flex flex-wrap justify-between gap-2 text-xs"><span className="text-[#62635F]">{record.date} · {record.method}{record.note ? ` · ${record.note}` : ""}</span><strong>{money(record.amount, currency)}</strong></div>)}</div>}
                            {getProjectValue(p) > p.paid && <button onClick={() => void copyPaymentFollowUp(p)} className="mt-4 text-xs font-semibold text-[#059669]">Copy payment follow-up message ↗</button>}
                            <p className="mt-2 text-xs leading-4 text-[#62635F]">Records payments you have already received. It does not collect money or verify bank transactions.</p>
                          </details>
                          <details className="mt-3 rounded-xl border border-[#E2E1DC] px-3 py-3">
                            <summary className="cursor-pointer text-xs font-semibold text-[#62635F]">Milestones · {(p.milestones || []).filter((milestone) => milestone.done).length}/{(p.milestones || []).length} complete</summary>
                            <div className="mt-3 space-y-2">
                              {(p.milestones || []).map((milestone) => <div key={milestone.id} className="flex items-center gap-2 rounded-lg bg-[#F8F8F6] p-2">
                                <input type="checkbox" checked={milestone.done} onChange={(event) => toggleProjectMilestone(p.id, milestone.id, event.target.checked)} aria-label={"Mark milestone " + milestone.title + " complete"} />
                                <span className={"min-w-0 flex-1 text-xs " + (milestone.done ? "text-[#62635F] line-through" : "text-[#40516A]")}>{milestone.title}</span>
                                <span className="shrink-0 text-[10px] text-[#62635F]">{milestone.due || "No date"}</span>
                                <button onClick={() => setProjects((items) => items.map((project) => project.id === p.id ? { ...project, milestones: (project.milestones || []).filter((item) => item.id !== milestone.id) } : project))} aria-label={"Remove milestone " + milestone.title} className="text-xs text-[#62635F]">×</button>
                              </div>)}
                              {!p.milestones?.length && <p className="text-xs text-[#62635F]">Break the project into clear delivery checkpoints.</p>}
                            </div>
                            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px]">
                              <input className={inputClass} maxLength={200} placeholder="Milestone name" value={milestoneInputs[p.id]?.title || ""} onChange={(event) => setMilestoneInputs((items) => ({ ...items, [p.id]: { title: event.target.value, due: items[p.id]?.due || "" } }))} />
                              <input className={inputClass} type="date" value={milestoneInputs[p.id]?.due || ""} onChange={(event) => setMilestoneInputs((items) => ({ ...items, [p.id]: { title: items[p.id]?.title || "", due: event.target.value } }))} />
                            </div>
                            <button onClick={() => addProjectMilestone(p.id)} className="fos-secondary-button mt-2 rounded-lg px-3 py-2 text-xs font-semibold">Add milestone</button>
                          </details>
                        </div>
                      ))
                    ) : (
                      <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">
                        No projects yet. Create a project to track its status, deadline, value and
                        payments.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {section === "Tasks" && (
              <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                <div className={panelClass}>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">
                    Work queue
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold">Make the next step visible.</h2>
                  <p className="mt-2 text-sm leading-6 text-[#62635F]">
                    Keep delivery actions and deadlines beside your client work. Tasks are saved
                    with this workspace.
                  </p>
                  <div className="mt-5 space-y-3">
                    <label className="block fos-type-label text-[#62635F]">Task
                      <input
                        className={`${inputClass} mt-2`}
                        placeholder="e.g. Send the first draft"
                        maxLength={500}
                        value={taskInput.title}
                        onChange={(e) => setTaskInput((v) => ({ ...v, title: e.target.value }))}
                      />
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Project · optional
                    <select
                      className={`${inputClass} mt-2`}
                      value={taskInput.projectId}
                      onChange={(e) => setTaskInput((v) => ({ ...v, projectId: e.target.value, dependsOnTaskId: "" }))}
                    >
                      <option value="">No project link</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Assign to · optional
                      <select className={`${inputClass} mt-2`} value={taskInput.assigneeEmail} onChange={(e) => setTaskInput((v) => ({ ...v, assigneeEmail: e.target.value }))}><option value="">Unassigned</option>{(members.some((member) => member.email === account?.email) ? members : [...members, ...(account ? [{ userId: account.id, email: account.email, role: activeOrganization?.role || "member", joinedAt: "" } as OrganizationMember] : [])]).map((member) => <option key={member.userId} value={member.email}>{member.email}</option>)}</select>
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Priority
                      <select className={`${inputClass} mt-2`} value={taskInput.priority} onChange={(e) => setTaskInput((v) => ({ ...v, priority: e.target.value as TaskPriority }))}>
                        <option>Low</option><option>Normal</option><option>High</option><option>Urgent</option>
                      </select>
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Blocked by · optional
                      <select className={`${inputClass} mt-2`} value={taskInput.dependsOnTaskId} onChange={(e) => setTaskInput((v) => ({ ...v, dependsOnTaskId: e.target.value }))}>
                        <option value="">No dependency</option>
                        {tasks.filter((task) => !task.done && task.projectId === (taskInput.projectId ? Number(taskInput.projectId) : null)).map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
                      </select>
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Repeat
                      <select className={`${inputClass} mt-2`} value={taskInput.recurrence} onChange={(e) => setTaskInput((v) => ({ ...v, recurrence: e.target.value as "" | "Weekly" | "Monthly" }))}>
                        <option value="">Does not repeat</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option>
                      </select>
                    </label>
                    <label className="block text-xs text-[#62635F]">
                      Due date
                      <input
                        className={`${inputClass} mt-2`}
                        type="date"
                        value={taskInput.due}
                        onChange={(e) => setTaskInput((v) => ({ ...v, due: e.target.value }))}
                      />
                    </label>
                    <button
                      onClick={addTask}
                      className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold"
                    >
                      Add task
                    </button>
                  </div>
                </div>
                <div className={panelClass}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">Your work queue</h2>
                    <span className="text-xs text-[#62635F]">
                      {tasks.filter((t) => !t.done).length} open
                    </span>
                  </div>
                  <div className="mt-5 space-y-2">
                    {tasks.length ? (
                      [...tasks]
                        .sort(
                          (a, b) =>
                            Number(a.done) - Number(b.done) ||
                            ["Urgent", "High", "Normal", "Low"].indexOf(a.priority || "Normal") - ["Urgent", "High", "Normal", "Low"].indexOf(b.priority || "Normal") ||
                            (a.due || "9999").localeCompare(b.due || "9999"),
                        )
                        .map((t) => {
                          const project = projects.find((p) => p.id === t.projectId);
                          const overdue = Boolean(
                            t.due && !t.done && t.due < new Date().toISOString().slice(0, 10),
                          );
                          return (
                            <div
                              key={t.id}
                              className="flex items-start gap-3 rounded-xl bg-[#F8F8F6] p-4"
                            >
                              <input
                                aria-label={`Mark ${t.title} complete`}
                                type="checkbox"
                                checked={t.done}
                                onChange={(e) => toggleTaskCompletion(t.id, e.target.checked)}
                                className="mt-1 h-4 w-4 accent-[#059669]"
                              />
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-sm font-medium ${t.done ? "text-[#62635F] line-through" : "text-[#090A0C]"}`}
                                >
                                  {t.title}
                                </div>
                                {t.priority && t.priority !== "Normal" && <span className={"mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-semibold " + (t.priority === "Urgent" ? "bg-[#FCE8E8] text-[#A53B3B]" : t.priority === "High" ? "bg-[#FFF2DD] text-[#93611B]" : "bg-[#F0F0EC] text-[#62635F]")}>{t.priority} priority</span>}
                                <div className="mt-1 text-xs text-[#62635F]">
                                  {project?.name || "General task"}
                                  {t.due ? ` · Due ${t.due}` : " · No due date"}{t.assigneeEmail ? ` · Assigned to ${t.assigneeEmail}` : " · Unassigned"}{t.priority && t.priority !== "Normal" ? ` · ${t.priority} priority` : ""}{t.dependsOnTaskId ? ` · Blocked by ${tasks.find((dependency) => dependency.id === t.dependsOnTaskId)?.title || "another task"}` : ""}{t.recurrence ? ` · Repeats ${t.recurrence.toLowerCase()}` : ""}
                                </div>
                                {overdue && (
                                  <div className="mt-1 text-xs font-semibold text-rose-700">
                                    OVERDUE
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={() => setTasks((v) => v.filter((x) => x.id !== t.id).map((task) => task.dependsOnTaskId === t.id ? { ...task, dependsOnTaskId: null } : task))}
                                className="text-xs text-[#62635F] hover:text-rose-700"
                              >
                                Remove
                              </button>
                            </div>
                          );
                        })
                    ) : (
                      <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm leading-6 text-[#62635F]">
                        Your work queue is clear. Add the next action for a project, such as sending
                        a draft, confirming a brief or preparing delivery files.
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex justify-between border-t border-[#E2E1DC] pt-4 text-xs text-[#62635F]">
                    <span>{tasks.filter((t) => t.done).length} completed</span>
                    <button
                      onClick={() => setTasks((v) => v.filter((t) => !t.done))}
                      className="hover:text-[#090A0C]"
                    >
                      Clear completed
                    </button>
                  </div>
                </div>
              </div>
            )}
            {section === "Time & Profit" && (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["Tracked time", formatDuration(totalTrackedSeconds)],
                    [
                      "Projects with time",
                      String(new Set(timeEntries.map((entry) => entry.projectId)).size),
                    ],
                    ["Loaded hourly cost", money(hourlyFloor, currency)],
                  ].map(([label, value]) => (
                    <div key={label} className={panelClass}>
                      <div className="text-xs text-[#62635F]">{label}</div>
                      <div className="mt-3 text-2xl font-semibold">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                  <div className={panelClass}>
                    <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">
                      Time tracker
                    </div>
                    <h2 className="mt-3 text-2xl font-semibold">
                      Track the work, not just the quote.
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[#62635F]">
                      Start a session against a project. The timer keeps running if you refresh or
                      close this tab; stop it when the work session ends.
                    </p>
                    {activeTimer ? (
                      <div className="mt-6 rounded-xl border border-[#059669]/25 bg-[#059669]/[.06] p-4">
                        <div className="text-xs text-[#059669]">TIMER RUNNING</div>
                        <div className="mt-2 text-3xl font-semibold tabular-nums">
                          {formatDuration(entrySeconds(activeTimer))}
                        </div>
                        <div className="mt-2 text-xs text-[#62635F]">
                          {projects.find((project) => project.id === activeTimer.projectId)?.name ||
                            "Project removed"}
                          {` · ${activeTimer.description}`}
                        </div>
                        <button
                          onClick={stopTimer}
                          className="fos-primary-button mt-4 w-full rounded-xl px-4 py-3 text-sm"
                        >
                          Stop and save session
                        </button>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-3">
                        <label className="block text-xs text-[#62635F]">
                          Project
                          <select
                            className={`${inputClass} mt-2`}
                            value={timeInput.projectId}
                            onChange={(e) =>
                              setTimeInput((value) => ({ ...value, projectId: e.target.value }))
                            }
                          >
                            <option value="">Choose a project</option>
                            {projects.map((project) => (
                              <option key={project.id} value={project.id}>
                                {project.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-xs text-[#62635F]">
                          What are you working on?
                          <input
                            className={`${inputClass} mt-2`}
                            placeholder="e.g. Editing first video cut"
                            maxLength={300}
                            value={timeInput.description}
                            onChange={(e) =>
                              setTimeInput((value) => ({ ...value, description: e.target.value }))
                            }
                          />
                        </label>
                        <button
                          onClick={startTimer}
                          disabled={!projects.length}
                          className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Start timer
                        </button>
                        {!projects.length && (
                          <p className="text-xs text-[#62635F]">
                            Create a project before tracking time.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className={panelClass}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold">Project profitability</h2>
                        <p className="mt-1 text-xs text-[#62635F]">
                          Estimated contribution = project value minus tracked labour cost and
                          linked direct expenses.
                        </p>
                      </div>
                      <button
                        onClick={() => setSection("Pricing")}
                        className="text-xs text-[#059669]"
                      >
                        Adjust cost rate ↗
                      </button>
                    </div>
                    <div className="mt-5 space-y-3">
                      {projects.length ? (
                        projects.map((project) => {
                          const metrics = projectMetrics(project);
                          const hourBudget = getProjectHourBudget(project);
                          const progress = hourBudget
                            ? Math.min(100, (metrics.hours / hourBudget) * 100)
                            : 0;
                          return (
                            <div
                              key={project.id}
                              className="rounded-xl border border-[#E2E1DC] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold">{project.name}</div>
                                  <div className="mt-1 text-xs text-[#62635F]">{project.client}</div>
                                </div>
                                <div className="text-right">
                                  <div
                                    className={`text-sm font-semibold ${metrics.contribution >= 0 ? "text-[#059669]" : "text-rose-700"}`}
                                  >
                                    {money(metrics.contribution, currency)}
                                  </div>
                                  <div className="mt-1 text-xs text-[#62635F]">
                                    Estimated contribution
                                  </div>
                                </div>
                              </div>
                              <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                                <div>
                                  <div className="text-[#62635F]">Tracked</div>
                                  <div className="mt-1 font-semibold">
                                    {formatDuration(metrics.seconds)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#62635F]">Labour cost</div>
                                  <div className="mt-1 font-semibold">
                                    {money(metrics.labourCost, currency)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#62635F]">Direct costs</div>
                                  <div className="mt-1 font-semibold">
                                    {money(metrics.directCosts, currency)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#62635F]">Contribution margin</div>
                                  <div className="mt-1 font-semibold">
                                    {metrics.margin.toFixed(1)}%
                                  </div>
                                </div>
                              </div>
                              {project.estimatedHours ? (
                                <div className="mt-4">
                                  <div className="flex justify-between text-xs text-[#62635F]">
                                    <span>
                                      Time budget · {metrics.hours.toFixed(1)} / {hourBudget} hours
                                    </span>
                                    <span>
                                      {Math.max(0, metrics.hours - hourBudget).toFixed(1)}h over
                                    </span>
                                  </div>
                                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F0F0EC]">
                                    <div
                                      className={`h-full rounded-full ${progress >= 100 ? "bg-rose-400" : "bg-[#059669]"}`}
                                      style={{ width: `${progress}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-3 text-xs text-[#62635F]">
                                  No time budget set. Add an estimated number of hours when creating
                                  the project.
                                </p>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">
                          Create a project to start tracking time and measuring project
                          contribution.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className={panelClass}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Recent time entries</h2>
                    <span className="text-xs text-[#62635F]">{timeEntries.length} sessions</span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {timeEntries.length ? (
                      [...timeEntries]
                        .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
                        .slice(0, 12)
                        .map((entry) => (
                          <div
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F8F8F6] px-4 py-3"
                          >
                            <div>
                              <div className="text-sm">{entry.description}</div>
                              <div className="mt-1 text-xs text-[#62635F]">
                                {projects.find((project) => project.id === entry.projectId)?.name ||
                                  "Project removed"}{" "}
                                · {new Date(entry.startedAt).toLocaleString()}
                                {` · ${money(entry.hourlyCostRate ?? hourlyFloor, currency)}/hr cost rate`}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-semibold">
                                {entry.endedAt ? formatDuration(entrySeconds(entry)) : "Running"}
                              </span>
                              {entry.endedAt && (
                                <button
                                  onClick={() =>
                                    setTimeEntries((entries) =>
                                      entries.filter((item) => item.id !== entry.id),
                                    )
                                  }
                                  className="text-xs text-[#62635F] hover:text-rose-700"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                    ) : (
                      <p className="text-sm text-[#62635F]">No time recorded yet.</p>
                    )}
                  </div>
                  <p className="mt-4 text-xs leading-5 text-[#62635F]">
                    New sessions save the loaded hourly cost rate from your pricing profile when the
                    timer starts, so later rate changes do not rewrite their cost. Older sessions
                    without a saved rate use the current profile. This is a management estimate, not
                    accounting profit or tax reporting.
                  </p>
                </div>
              </div>
            )}
            {section === "Scope Control" && (
              <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                <div className={panelClass}>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">
                    Change request
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold">Protect the original agreement.</h2>
                  <p className="mt-2 text-sm leading-6 text-[#62635F]">
                    Record work requested outside the agreed scope. Keep extra work proposed until
                    the client's approval is documented.
                  </p>
                  <div className="mt-5 space-y-3">
                    <label className="block fos-type-label text-[#62635F]">Project
                      <select
                        className={`${inputClass} mt-2`}
                        value={scopeChangeInput.projectId}
                        onChange={(e) =>
                          setScopeChangeInput((v) => ({ ...v, projectId: e.target.value }))
                        }
                      >
                        <option value="">Choose project</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Change title
                      <input
                        className={`${inputClass} mt-2`}
                        placeholder="e.g. Additional video edit"
                        maxLength={200}
                        value={scopeChangeInput.title}
                        onChange={(e) =>
                          setScopeChangeInput((v) => ({ ...v, title: e.target.value }))
                        }
                      />
                    </label>
                    <label className="block fos-type-label text-[#62635F]">Describe what is changing and why
                      <textarea
                        className={`${inputClass} mt-2 min-h-24`}
                        placeholder="Explain the additional request and its impact."
                        maxLength={4000}
                        value={scopeChangeInput.description}
                        onChange={(e) =>
                          setScopeChangeInput((v) => ({ ...v, description: e.target.value }))
                        }
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-xs text-[#62635F]">
                        Additional fee ({currency})
                        <input
                          className={`${inputClass} mt-2`}
                          type="number"
                          min="0"
                          value={scopeChangeInput.fee}
                          onChange={(e) =>
                            setScopeChangeInput((v) => ({ ...v, fee: e.target.value }))
                          }
                        />
                      </label>
                      <label className="text-xs text-[#62635F]">
                        Additional hours
                        <input
                          className={`${inputClass} mt-2`}
                          type="number"
                          min="0"
                          step="0.5"
                          value={scopeChangeInput.hours}
                          onChange={(e) =>
                            setScopeChangeInput((v) => ({ ...v, hours: e.target.value }))
                          }
                        />
                      </label>
                    </div>
                    <button
                      onClick={addScopeChange}
                      disabled={!projects.length}
                      className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-40"
                    >
                      Record proposed change
                    </button>
                  </div>
                </div>
                <div className={panelClass}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">Scope change register</h2>
                    <span className="text-xs text-[#62635F]">{scopeChanges.length} requests</span>
                  </div>
                  <div className="mt-5 space-y-2">
                    <div className="text-xs font-semibold text-[#62635F]">Revision allowance</div>
                    {projects.map((project) => {
                      const used = project.usedRevisions ?? 0;
                      const included = project.includedRevisions ?? 2;
                      const overLimit = used > included;
                      return (
                        <div
                          key={project.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F8F8F6] px-3 py-3"
                        >
                          <div>
                            <div className="text-sm">{project.name}</div>
                            <div
                              className={`mt-1 text-xs ${overLimit ? "text-rose-700" : "text-[#62635F]"}`}
                            >
                              {used} of {included} included rounds used
                              {overLimit ? " · Additional work" : ""}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              const nextUsed = used + 1;
                              setProjects((items) =>
                                items.map((item) =>
                                  item.id === project.id
                                    ? { ...item, usedRevisions: nextUsed }
                                    : item,
                                ),
                              );
                              setNotice(
                                nextUsed > included
                                  ? "Included revisions exceeded. Record a scope change and agree any additional fee before continuing."
                                  : "Revision round recorded against the project's allowance.",
                              );
                            }}
                            className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs text-[#62635F] hover:bg-[#F8F8F6]"
                          >
                            Log revision used
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-6 border-t border-[#E2E1DC] pt-5">
                    <div className="text-xs font-semibold text-[#62635F]">
                      Requests and approvals
                    </div>
                  </div>
                  <div className="mt-5 space-y-3">
                    {scopeChanges.length ? (
                      [...scopeChanges]
                        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
                        .map((change) => {
                          const project = projects.find((item) => item.id === change.projectId);
                          return (
                            <div
                              key={change.id}
                              className="rounded-xl border border-[#E2E1DC] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold">{change.title}</div>
                                  <div className="mt-1 text-xs text-[#62635F]">
                                    {project?.name || "Project removed"} ·{" "}
                                    {new Date(change.createdAt).toLocaleDateString()}
                                  </div>
                                </div>
                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${change.status === "Approved" ? "bg-[#059669]/10 text-[#059669]" : change.status === "Declined" ? "bg-rose-400/10 text-rose-700" : "bg-[#F0F0EC] text-[#62635F]"}`}
                                >
                                  {change.status}
                                </span>
                              </div>
                              {change.description && (
                                <p className="mt-3 whitespace-pre-line text-xs leading-5 text-[#62635F]">
                                  {change.description}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#62635F]">
                                <span>Fee: {money(change.fee, currency)}</span>
                                <span>Extra time: {change.hours}h</span>
                              </div>
                              {change.status === "Approved" && (
                                <p className="mt-3 text-xs text-[#059669]/80">
                                  Approved{" "}
                                  {change.approvedAt
                                    ? new Date(change.approvedAt).toLocaleDateString()
                                    : ""}{" "}
                                  · {change.clientApprovalReference}
                                </p>
                              )}
                              {change.status === "Proposed" && (
                                <div className="mt-4 space-y-2">
                                  <label className="block text-xs text-[#62635F]">
                                    Client approval evidence reference
                                    <input
                                      className={`${inputClass} mt-2`}
                                      placeholder="e.g. Approval email · 10 Dec 2026"
                                      maxLength={300}
                                      value={approvalEvidence[change.id] || ""}
                                      onChange={(e) =>
                                        setApprovalEvidence((items) => ({
                                          ...items,
                                          [change.id]: e.target.value,
                                        }))
                                      }
                                    />
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      onClick={() =>
                                        updateScopeChange(
                                          change,
                                          "Approved",
                                          approvalEvidence[change.id] || "",
                                        )
                                      }
                                      className="fos-primary-button min-h-9 rounded-lg px-3 py-2 text-xs"
                                    >
                                      Record client approval
                                    </button>
                                    <button
                                      onClick={() => updateScopeChange(change, "Declined")}
                                      className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs text-[#62635F]"
                                    >
                                      Mark declined
                                    </button>
                                  </div>
                                </div>
                              )}
                              {change.status === "Declined" && (
                                <button
                                  onClick={() =>
                                    setScopeChanges((items) =>
                                      items.filter((item) => item.id !== change.id),
                                    )
                                  }
                                  className="mt-3 text-xs text-[#62635F] hover:text-rose-700"
                                >
                                  Remove record
                                </button>
                              )}
                            </div>
                          );
                        })
                    ) : (
                      <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm leading-6 text-[#62635F]">
                        No scope changes recorded. Add a request when a client asks for work outside
                        the original agreement.
                      </p>
                    )}
                  </div>
                  <p className="mt-5 border-t border-[#E2E1DC] pt-4 text-xs leading-5 text-[#62635F]">
                    This is an internal change register, not a client signature or e-signature
                    service. Store a reference to the real approval (such as an email or signed
                    document) and keep that evidence separately. Approved fees and hours are
                    included in project value and time budgets.
                  </p>
                </div>
              </div>
            )}
            {section === "Proposals" && (
              <div className="grid gap-5 xl:grid-cols-2">
                <div className={panelClass}>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">Document builder</div>
                  <h2 className="mt-3 text-2xl font-semibold">Create a clear client document.</h2>
                  <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#F8F8F6] p-1">
                    <button type="button" onClick={() => setProposal((current) => ({ ...current, documentType: "proposal", quoteNumber: "" }))} className={"rounded-lg px-3 py-2.5 text-sm font-semibold " + (proposal.documentType !== "quotation" ? "bg-white text-[#090A0C] shadow-sm" : "text-[#62635F]")}>Project proposal</button>
                    <button type="button" onClick={() => setProposal((current) => ({ ...current, documentType: "quotation", lineItems: current.lineItems?.length ? current.lineItems : [{ id: Date.now(), description: "", quantity: "1", unitPrice: "" }], discountPercent: current.discountPercent || "0", taxPercent: current.taxPercent || "0", validUntil: current.validUntil || "", quoteNumber: "" }))} className={"rounded-lg px-3 py-2.5 text-sm font-semibold " + (proposal.documentType === "quotation" ? "bg-white text-[#090A0C] shadow-sm" : "text-[#62635F]")}>Quotation</button>
                  </div>
                  {proposal.documentType !== "quotation" && <label className="mt-4 block text-xs text-[#62635F]">Start from a proposal template
                    <select className={inputClass + " mt-2"} defaultValue="" onChange={(event) => {
                      const templates = {
                        creative: { project: "Creative production project", deliverables: "Project objective:\n\nDeliverables:\n\nProduction and review process:\n\nFinal handover:", timeline: "To be agreed after scope confirmation", terms: "Payment schedule:\n\nIncluded revisions:\n\nClient responsibilities:\n\nOut-of-scope work requires written approval." },
                        retainer: { project: "Monthly service partnership", deliverables: "Monthly objectives:\n\nIncluded services and deliverables:\n\nPublishing or delivery cadence:\n\nReporting and review:", timeline: "Monthly service period · Start date to be agreed", terms: "Monthly fee and payment date:\n\nIncluded monthly capacity:\n\nAdditional work requires written approval. Either party may discuss renewal or changes before the next service period." },
                        event: { project: "Event media coverage", deliverables: "Event name and date:\n\nCoverage requirements:\n\nPhotography and video deliverables:\n\nEditing and delivery format:\n\nDelivery deadline:", timeline: "Event date and final delivery date to be confirmed", terms: "Booking deposit:\n\nBalance payment date:\n\nCoverage hours and locations:\n\nAdditional hours or deliverables require written approval." },
                        consulting: { project: "Consulting and advisory engagement", deliverables: "Business objective:\n\nAssessment and discovery:\n\nRecommendations and deliverables:\n\nReview meetings:\n\nHandover:", timeline: "Milestones and review dates to be agreed", terms: "Payment milestones:\n\nClient access and information required:\n\nConfidentiality and permitted use:\n\nChanges to scope require written approval." },
                      };
                      const selected = templates[event.target.value as keyof typeof templates];
                      if (selected) setProposal((current) => ({ ...current, ...selected }));
                      event.currentTarget.value = "";
                    }}>
                      <option value="">Choose a starting point…</option>
                      <option value="creative">Creative production project</option>
                      <option value="retainer">Monthly service partnership</option>
                      <option value="event">Event media coverage</option>
                      <option value="consulting">Consulting and advisory</option>
                    </select>
                  </label>}
                  <div className="mt-5 space-y-3">
                    {clients.length > 0 && (
                      <label className="block text-xs text-[#62635F]">Use an existing client
                        <select
                          className={inputClass + " mt-2"}
                          value=""
                          onChange={(event) => {
                            const selected = clients.find((client) => String(client.id) === event.target.value);
                            if (!selected) return;
                            setProposal((current) => ({
                              ...current,
                              client: selected.company.trim() || selected.name,
                              clientEmail: selected.email,
                              clientId: String(selected.id),
                            }));
                          }}
                        >
                          <option value="">Choose a saved client to fill in their details…</option>
                          {clients.map((client) => (
                            <option key={client.id} value={String(client.id)}>
                              {client.company ? client.company + " — " + client.name : client.name}
                              {client.email ? " · " + client.email : ""}
                            </option>
                          ))}
                        </select>
                        <span className="mt-1 block text-[11px] leading-5 text-[#8A97A9]">Selecting a client fills the name and email below. You can still edit them for this document.</span>
                      </label>
                    )}
                    <label className="block text-xs text-[#62635F]">Client
                      <input className={inputClass + " mt-2"} maxLength={200} value={proposal.client} onChange={(e) => setProposal((v) => ({ ...v, client: e.target.value }))} placeholder="Client or organization name" />
                    </label>
                    <label className="block text-xs text-[#62635F]">Client email · optional
                      <input className={inputClass + " mt-2"} type="email" maxLength={254} autoComplete="email" value={proposal.clientEmail || ""} onChange={(e) => setProposal((v) => ({ ...v, clientEmail: e.target.value }))} placeholder="client@example.com" />
                    </label>
                    <label className="block text-xs text-[#62635F]">{proposal.documentType === "quotation" ? "What is this quotation for?" : "Project title"}
                      <input className={inputClass + " mt-2"} maxLength={200} value={proposal.project} onChange={(e) => setProposal((v) => ({ ...v, project: e.target.value }))} placeholder="Project or service name" />
                    </label>
                    {proposal.documentType === "quotation" ? (
                      <div className="rounded-xl border border-[#E2E1DC] p-3">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-sm font-semibold">Items and services</h3>
                          <button type="button" onClick={() => setProposal((v) => ({ ...v, lineItems: [...(v.lineItems || []), { id: Date.now(), description: "", quantity: "1", unitPrice: "" }] }))} className="text-xs font-semibold text-[#059669]">+ Add item</button>
                        </div>
                        <div className="mt-3 space-y-3">
                          {(proposal.lineItems || []).map((item) => (
                            <div key={item.id} className="grid grid-cols-12 gap-2 rounded-lg bg-[#F8F8F6] p-3">
                              <label className="col-span-12 text-[11px] text-[#62635F] sm:col-span-6">Description
                                <input className={inputClass + " mt-1"} maxLength={500} value={item.description} placeholder="Service or product" onChange={(e) => setProposal((v) => ({ ...v, lineItems: (v.lineItems || []).map((row) => row.id === item.id ? { ...row, description: e.target.value } : row) }))} />
                              </label>
                              <label className="col-span-4 text-[11px] text-[#62635F] sm:col-span-2">Qty
                                <input className={inputClass + " mt-1"} type="number" min="0.01" step="any" value={item.quantity} onChange={(e) => setProposal((v) => ({ ...v, lineItems: (v.lineItems || []).map((row) => row.id === item.id ? { ...row, quantity: e.target.value } : row) }))} />
                              </label>
                              <label className="col-span-8 text-[11px] text-[#62635F] sm:col-span-3">Unit price ({currency})
                                <input className={inputClass + " mt-1"} type="number" min="0" step="any" value={item.unitPrice} onChange={(e) => setProposal((v) => ({ ...v, lineItems: (v.lineItems || []).map((row) => row.id === item.id ? { ...row, unitPrice: e.target.value } : row) }))} />
                              </label>
                              <div className="col-span-10 flex items-end text-xs font-semibold text-[#090A0C] sm:col-span-1">{money((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), currency)}</div>
                              <div className="col-span-2 flex items-end justify-end"><button type="button" aria-label="Remove item" onClick={() => setProposal((v) => ({ ...v, lineItems: (v.lineItems || []).filter((row) => row.id !== item.id) }))} className="px-2 py-2 text-xs text-[#B54747]">×</button></div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <label className="text-xs text-[#62635F]">Discount (%)
                            <input className={inputClass + " mt-2"} type="number" min="0" max="100" step="0.01" value={proposal.discountPercent} onChange={(e) => setProposal((v) => ({ ...v, discountPercent: e.target.value }))} />
                          </label>
                          <label className="text-xs text-[#62635F]">Tax (%)
                            <input className={inputClass + " mt-2"} type="number" min="0" max="100" step="0.01" value={proposal.taxPercent} onChange={(e) => setProposal((v) => ({ ...v, taxPercent: e.target.value }))} />
                          </label>
                          <label className="text-xs text-[#62635F]">Valid until
                            <input className={inputClass + " mt-2"} type="date" value={proposal.validUntil} onChange={(e) => setProposal((v) => ({ ...v, validUntil: e.target.value }))} />
                          </label>
                        </div>
                        <div className="mt-4 space-y-2 border-t border-[#E2E1DC] pt-3 text-sm">
                          <div className="flex justify-between"><span className="text-[#62635F]">Subtotal</span><span>{money(quotationSubtotal, currency)}</span></div>
                          <div className="flex justify-between"><span className="text-[#62635F]">Discount</span><span>−{money(quotationDiscount, currency)}</span></div>
                          <div className="flex justify-between"><span className="text-[#62635F]">Tax</span><span>{money(quotationTax, currency)}</span></div>
                          <div className="flex justify-between border-t border-[#E2E1DC] pt-3 text-base font-bold"><span>Total</span><span>{money(quotationTotal, currency)}</span></div>
                        </div>
                        <p className="mt-3 text-[11px] leading-5 text-[#62635F]">Enter the applicable tax rate for your transaction. Core calculates the figures you provide; it does not determine tax obligations.</p>
                      </div>
                    ) : (
                      <label className="block text-xs text-[#62635F]">Scope and deliverables
                        <textarea className={inputClass + " mt-2 min-h-28"} maxLength={20000} value={proposal.deliverables} onChange={(e) => setProposal((v) => ({ ...v, deliverables: e.target.value }))} />
                      </label>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs text-[#62635F]">Timeline
                        <input className={inputClass + " mt-2"} maxLength={2000} value={proposal.timeline} onChange={(e) => setProposal((v) => ({ ...v, timeline: e.target.value }))} placeholder="Delivery schedule or duration" />
                      </label>
                      {proposal.documentType !== "quotation" && <label className="text-xs text-[#62635F]">Investment ({currency})
                        <input className={inputClass + " mt-2"} type="number" min="0.01" step="any" value={proposal.amount} onChange={(e) => setProposal((v) => ({ ...v, amount: e.target.value }))} />
                      </label>}
                    </div>
                    <label className="block text-xs text-[#62635F]">Terms and notes
                      <textarea className={inputClass + " mt-2 min-h-20"} maxLength={10000} value={proposal.terms} onChange={(e) => setProposal((v) => ({ ...v, terms: e.target.value }))} placeholder="Payment terms, exclusions, assumptions…" />
                    </label>
                    <button onClick={saveProposalRecord} className="w-full rounded-xl border border-[#E2E1DC] px-4 py-3 text-sm font-bold text-[#090A0C] hover:bg-[#F8F8F6]">
                      Save {proposal.documentType === "quotation" ? "quotation" : "proposal"} to documents
                    </button>
                    <button onClick={downloadProposal} className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold">
                      Print / Save as PDF
                    </button>
                  </div>
                </div>
                <div className={panelClass + " self-start"}>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#62635F]">Live preview</div>
                  <div className="mt-6 border-b border-[#E2E1DC] pb-5">
                    <div className="text-xs font-bold tracking-[.2em] text-[#059669]">Core / {proposal.documentType === "quotation" ? "QUOTATION" : "PROPOSAL"}</div>
                    <h3 className="mt-6 text-2xl font-semibold">{proposal.project || "Project title"}</h3>
                    <p className="mt-2 text-sm text-[#62635F]">Prepared for {proposal.client || "Client"}</p>
                    {proposal.documentType === "quotation" && <p className="mt-2 text-xs text-[#62635F]">Valid until {proposal.validUntil || "To be agreed"}</p>}
                  </div>
                  <div className="py-5">
                    {proposal.documentType === "quotation" ? (
                      <>
                        <div className="space-y-3">
                          {(proposal.lineItems || []).filter((item) => item.description.trim()).map((item) => <div key={item.id} className="flex justify-between gap-4 border-b border-[#EEF1F5] pb-3 text-sm"><div><p className="font-medium">{item.description}</p><p className="mt-1 text-xs text-[#62635F]">{item.quantity || "0"} × {money(Number(item.unitPrice) || 0, currency)}</p></div><p className="font-semibold">{money((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), currency)}</p></div>)}
                        </div>
                        <div className="mt-5 ml-auto max-w-xs space-y-2 text-sm">
                          <div className="flex justify-between"><span className="text-[#62635F]">Subtotal</span><span>{money(quotationSubtotal, currency)}</span></div>
                          <div className="flex justify-between"><span className="text-[#62635F]">Discount</span><span>−{money(quotationDiscount, currency)}</span></div>
                          <div className="flex justify-between"><span className="text-[#62635F]">Tax</span><span>{money(quotationTax, currency)}</span></div>
                          <div className="flex justify-between border-t border-[#E2E1DC] pt-3 text-lg font-bold"><span>Total</span><span>{money(quotationTotal, currency)}</span></div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-xs font-semibold text-[#62635F]">DELIVERABLES</div>
                        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#62635F]">{proposal.deliverables}</p>
                        <div className="mt-6 text-xs font-semibold text-[#62635F]">TIMELINE</div>
                        <p className="mt-2 text-sm">{proposal.timeline}</p>
                        <div className="mt-6 text-xs font-semibold text-[#62635F]">INVESTMENT</div>
                        <p className="mt-2 text-3xl font-semibold text-[#059669]">{money(Number(proposal.amount), currency)}</p>
                      </>
                    )}
                    {proposal.terms && <><div className="mt-6 text-xs font-semibold text-[#62635F]">TERMS</div><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#62635F]">{proposal.terms}</p></>}
                  </div>
                </div>
              </div>
            )}
            {section === "Proposals" && (
              <div className={panelClass}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">Documents pipeline</h2>
                    <p className="mt-1 text-xs text-[#62635F]">Track quotations and proposals. Recording acceptance creates the project and kickoff task.</p>
                  </div>
                  <span className="text-xs text-[#62635F]">{savedProposals.length} saved documents</span>
                </div>
                <div className="mt-5 space-y-3">
                  {savedProposals.length ? savedProposals.map((record) => (
                    <article key={record.id} className="rounded-xl border border-[#E2E1DC] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#059669]">{record.documentType === "quotation" ? "Quotation" : "Project proposal"}{record.quoteNumber ? " · " + record.quoteNumber : ""}</p>
                          <h3 className="mt-1 text-sm font-semibold">{record.project}</h3>
                          <p className="mt-1 text-xs text-[#62635F]">For {record.client} · {new Date(record.createdAt).toLocaleDateString()}{record.validUntil ? " · Valid until " + record.validUntil : ""}</p>
                          <p className="mt-2 text-sm font-semibold">{money(record.amount, record.currency)}</p>
                          {record.projectId ? <p className="mt-1 text-xs text-[#62635F]">Linked project #{record.projectId}</p> : null}
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${record.status === "Accepted" ? "bg-emerald-50 text-emerald-700" : record.status === "Declined" ? "bg-red-50 text-red-700" : record.status === "Sent" ? "bg-blue-50 text-blue-700" : "bg-[#F8F8F6] text-[#62635F]"}`}>{record.status}</span>
                      </div>
                      <p className="mt-3 whitespace-pre-line text-xs leading-5 text-[#62635F]">{record.deliverables}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button onClick={() => { setProposal((current) => ({ ...current, documentType: record.documentType || "proposal", client: record.client, clientEmail: record.clientEmail || "", clientId: record.clientId ? String(record.clientId) : "", project: record.project, deliverables: record.deliverables, timeline: record.timeline, amount: String(record.amount), terms: record.terms, leadId: record.leadId ? String(record.leadId) : "", lineItems: record.lineItems?.map((item, index) => ({ id: index + 1, description: item.description, quantity: String(item.quantity), unitPrice: String(item.unitPrice) })) || [{ id: 1, description: "", quantity: "1", unitPrice: "" }], discountPercent: record.subtotal ? String(Math.round((record.discountAmount || 0) / record.subtotal * 10000) / 100) : "0", taxPercent: record.subtotal && record.discountAmount !== undefined ? String(Math.round((record.taxAmount || 0) / Math.max(0.01, record.subtotal - record.discountAmount) * 10000) / 100) : "0", validUntil: record.validUntil || "", quoteNumber: record.quoteNumber || "" })); setNotice("Document loaded into the builder."); }} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Load into builder</button>
                        {record.status === "Draft" && <button onClick={() => updateSavedProposalStatus(record.id, "Sent")} className="rounded-lg bg-[#E6F4EF] px-3 py-2 text-xs font-semibold text-[#047857]">Mark as sent</button>}
                        {(record.status === "Draft" || record.status === "Sent") && <button onClick={() => acceptSavedProposal(record)} className="rounded-lg bg-[#047857] px-3 py-2 text-xs font-semibold text-white">Accept & create project</button>}
                        {(record.status === "Draft" || record.status === "Sent") && <button onClick={() => updateSavedProposalStatus(record.id, "Declined")} className="rounded-lg px-3 py-2 text-xs text-[#62635F] hover:text-red-700">Mark declined</button>}
                        {record.status === "Declined" && <button onClick={() => updateSavedProposalStatus(record.id, "Draft")} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Reopen as draft</button>}
                        {(record.status === "Draft" || record.status === "Sent") && <button disabled={proposalShareBusyId === record.id} onClick={() => void createProposalShare(record, false)} className="rounded-lg border border-[#059669]/30 px-3 py-2 text-xs font-semibold text-[#059669] disabled:opacity-50">{proposalShareBusyId === record.id ? "Creating link…" : "Create client link"}</button>}
                        {(record.status === "Draft" || record.status === "Sent") && record.clientEmail && <button disabled={proposalShareBusyId === record.id} onClick={() => void createProposalShare(record, true)} className="rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Email {record.documentType === "quotation" ? "quotation" : "proposal"}</button>}
                        {record.projectId && <button onClick={() => setSection("Projects")} className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold">Open projects</button>}
                        {record.documentType === "quotation" && record.status === "Accepted" && record.projectId && <button onClick={() => createQuotationInvoice(record)} className="rounded-lg bg-[#047857] px-3 py-2 text-xs font-semibold text-white">{record.invoiceNumber ? "Print draft invoice" : "Create draft invoice"}</button>}
                        {record.invoiceNumber && <p className="w-full text-[11px] text-[#62635F]">Draft invoice {record.invoiceNumber} · {record.invoiceCreatedAt ? new Date(record.invoiceCreatedAt).toLocaleDateString() : ""}</p>}
                      </div>
                      {proposalShareStatuses[record.id] && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8F8F6] px-3 py-2">
                        <p className="text-[11px] text-[#62635F]">Client link: {proposalShareStatuses[record.id].revoked ? "Revoked" : proposalShareStatuses[record.id].expired ? "Expired" : proposalShareStatuses[record.id].responseStatus === "accepted" ? "Accepted" : proposalShareStatuses[record.id].responseStatus === "declined" ? "Declined" : "Active"} · {proposalShareStatuses[record.id].viewCount} views · Expires {new Date(proposalShareStatuses[record.id].expiresAt * 1000).toLocaleDateString()}</p>
                        {!proposalShareStatuses[record.id].revoked && !proposalShareStatuses[record.id].expired && !proposalShareStatuses[record.id].responseStatus && <button onClick={() => void revokeProposalShare(record.id)} className="text-[11px] font-semibold text-[#B54747]">Revoke link</button>}
                      </div>}
                      {proposalShareInfo[record.id] && <div className="mt-4 rounded-xl bg-[#F8F8F6] p-3">
                        <p className="text-xs font-semibold">{proposalShareInfo[record.id].emailSent ? "Proposal email delivered" : "Private client link ready"}</p>
                        <p className="mt-1 text-[11px] text-[#62635F]">Expires {new Date(proposalShareInfo[record.id].expiresAt * 1000).toLocaleDateString()}. The link allows the client to review and record a decision.</p>
                        <div className="mt-2 flex gap-2"><input readOnly aria-label="Client proposal link" value={proposalShareInfo[record.id].url} className="fos-field min-w-0 flex-1 text-xs" /><button onClick={() => { void navigator.clipboard.writeText(proposalShareInfo[record.id].url).then(() => setNotice("Proposal link copied." )).catch(() => setNotice("Select and copy the proposal link manually.")); }} className="rounded-lg border border-[#E2E1DC] bg-white px-3 text-xs font-semibold">Copy</button></div>
                      </div>}
                      {proposalShareError && <p role="alert" className="mt-3 text-xs text-[#B54747]">{proposalShareError}</p>}
                    </article>
                  )) : <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">No saved proposals yet. Build a proposal above and save it to start tracking decisions.</p>}
                </div>
              </div>
            )}
            {section === "Expenses" && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["Project value", money(totalValue, currency)],
                    ["Collected", money(collected, currency)],
                    ["Outstanding", money(outstanding, currency)],
                  ].map(([l, v]) => (
                    <div key={l} className={panelClass}>
                      <div className="text-xs text-[#62635F]">{l}</div>
                      <div className="mt-3 text-3xl font-semibold">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
                  <div className={panelClass}>
                    <h2 className="text-xl font-semibold">Record a cost</h2>
                    <p className="mt-2 text-xs text-[#62635F]">
                      Track recurring and one-off business expenses.
                    </p>
                    <div className="mt-5 space-y-3">
                      <label className="block fos-type-label text-[#62635F]">Expense name
                        <input
                          className={`${inputClass} mt-2`}
                          placeholder="e.g. Software subscription"
                          maxLength={200}
                          value={expenseInput.label}
                          onChange={(e) => setExpenseInput((v) => ({ ...v, label: e.target.value }))}
                        />
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Assign to project · optional
                      <select
                        className={`${inputClass} mt-2`}
                        value={expenseInput.projectId}
                        onChange={(e) =>
                          setExpenseInput((v) => ({ ...v, projectId: e.target.value }))
                        }
                      >
                        <option value="">Business overhead / unassigned</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                      </label>
                      <label className="block fos-type-label text-[#62635F]">Amount ({currency})
                        <input
                          className={`${inputClass} mt-2`}
                          type="number"
                          min="0"
                          placeholder="0.00"
                          value={expenseInput.amount}
                          onChange={(e) => setExpenseInput((v) => ({ ...v, amount: e.target.value }))}
                        />
                      </label>
                      <button
                        onClick={addExpense}
                        className="fos-primary-button w-full rounded-xl px-4 py-3 text-sm font-bold"
                      >
                        Add expense
                      </button>
                    </div>
                    <div className="mt-6 border-t border-[#E2E1DC] pt-5">
                      <div className="text-xs text-[#62635F]">Recorded expenses</div>
                      <div className="mt-2 text-3xl font-semibold">
                        {money(costTotal, currency)}
                      </div>
                    </div>
                  </div>
                  <div className={panelClass}>
                    <h2 className="text-xl font-semibold">Expense list</h2>
                    <div className="mt-5 space-y-3">
                      {expenses.length ? (
                        expenses.map((e) => (
                          <div
                            key={e.id}
                            className="flex items-center justify-between rounded-xl bg-[#F8F8F6] p-4"
                          >
                            <div>
                              <div className="text-sm">{e.label}</div>
                              <div className="mt-1 text-xs text-[#62635F]">
                                {projects.find((project) => project.id === e.projectId)?.name ||
                                  "Business overhead"}
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-sm font-semibold">
                                {money(e.amount, currency)}
                              </span>
                              <button
                                onClick={() => setExpenses((v) => v.filter((x) => x.id !== e.id))}
                                aria-label={`Remove expense ${e.label}`}
                                className="text-xs text-[#62635F] hover:text-red-700"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">
                          No expenses recorded. Add a cost to start monitoring business spending.
                        </p>
                      )}
                    </div>
                    <p className="mt-6 text-xs leading-5 text-[#62635F]">
                      This is a simple cash overview, not accounting or tax software. Verify figures
                      against your actual records.
                    </p>
                  </div>
                </div>
              </>
            )}
            <div className="mt-8 flex flex-col gap-4 border-t border-[#E2E1DC] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#62635F]">
                <span>
                  Core · {account ? "Private account workspace" : "Local workspace"}
                </span>
                <div className="flex flex-wrap gap-3">
                  <button onClick={exportWorkspace} className="text-[#059669] hover:text-[#090A0C]">
                    Export backup ↓
                  </button>
                  <label className="cursor-pointer hover:text-[#090A0C]">
                    Restore backup ↑
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        void importWorkspace(e.target.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <button
                    onClick={() => {
                      if (
                        confirm("Clear all records in this account workspace? This cannot be undone. Export a backup first if you may need these records.")
                      ) {
                        localStorage.removeItem(workspaceStorageKey());
                        localStorage.removeItem("core-demo-v1");
                        setLocalDataValid(true);
                        setClients([]);
                        setLeads([]);
      setSavedProposals([]);
                        setProjects([]);
                        setExpenses([]);
                        setTasks([]);
                        setTimeEntries([]);
                        setScopeChanges([]);
                        setPaymentRecords([]);
                        setDigitalProducts([]);
                        setProductInput({ name: "", description: "", category: "", kind: "Download", price: "" });
                        setEditingProductId(null);
                        setNotificationReadIds([]);
                        setMutedNotificationCategories([]);
                        setRateInputs({
                          monthlyPay: "4200",
                          expenses: "650",
                          hours: "90",
                          projectHours: "24",
                          contingency: "15",
                          targetMargin: "20",
                        });
                        setCurrency("USD");
                        setProposal({ documentType: "proposal", client: "", clientEmail: "", project: "", deliverables: "", timeline: "", amount: "", terms: "", leadId: "", clientId: "", lineItems: [{ id: 1, description: "", quantity: "1", unitPrice: "" }], discountPercent: "0", taxPercent: "0", validUntil: "", quoteNumber: "" });
                        setNotice("Your account workspace has been cleared.");
                      }
                    }}
                    className="hover:text-[#62635F]"
                  >
                    Clear workspace
                  </button>
                </div>
              </div>
              <p className="text-xs leading-5 text-[#62635F]">
                {account && cloudReady
                  ? "Your records are associated with your private account and are synced to your cloud workspace. Export a backup whenever you need a portable copy. Sign out on shared devices."
                  : account
                    ? "You are signed in, but cloud sync is not currently confirmed. Keep a backup of important records and check the sync status above."
                    : "This workspace is stored in this browser only. Export a backup before changing devices or clearing browser data."}
              </p>
            </div>
          </div>
          <nav className="mobile-workspace-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-8 border-t border-[#E2E1DC] bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl lg:hidden" aria-label="Workspace navigation">
            {nav.filter((item) => ["Today", "Leads", "Clients", "History", "Projects", "Tasks", "Commerce", "More"].includes(item.target)).map((item) => (
              <button key={item.label} onClick={() => setSection(item.target)} aria-current={mobileNavTarget === item.target ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium transition ${mobileNavTarget === item.target ? "text-[#059669]" : "text-[#65758B]"}`}>
                <span className={`grid h-6 w-8 place-items-center rounded-lg ${mobileNavTarget === item.target ? "bg-[#E6F4EF]" : ""}`}><WorkspaceIcon name={item.icon} /></span>
                {item.target === "Today" ? "My Day" : item.target === "More" ? "More" : item.label}
              </button>
            ))}
          </nav>
        </section>
      </div>
    </main>
  );
}
