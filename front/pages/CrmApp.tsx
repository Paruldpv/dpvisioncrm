import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BillingView } from "../components/BillingView";
import { ProposalsView } from "../components/ProposalsView";
import { AgreementsView } from "../components/AgreementsView";
import { MyProfileView } from "../components/MyProfileView";
import UserManagement from "../components/UserManagement";
import AppSidebar from "../components/AppSidebar";
import EmployeeHub from "../components/EmployeeHub";
import TaskBoard from "../components/TaskBoard";
import ITHub from "../components/ITHub";
import WorkspaceView from "../components/WorkspaceView";
import PayrollView from "../components/PayrollView";
import LeaveView from "../components/LeaveView";
import CRMHub from "../components/CRMHub";
import { useAuth } from "../auth/AuthContext";
import {
  AccessKey, Deal, DealStage, Contact, Demo,
  DemoFollowUp, DemoRecording, StoredPdfDocument, UserProfile,
} from "../types";
import { getEffectiveAccess } from "../constants/access";
import {
  createContact as createContactApi,
  createDeal as createDealApi,
  createDemo as createDemoApi,
  deleteContact as deleteContactApi,
  deleteDeal as deleteDealApi,
  fetchDemos,
  fetchContacts,
  fetchDeals,
  fetchProfile,
  addDemoFollowUp as addDemoFollowUpApi,
  addDemoRecording as addDemoRecordingApi,
  uploadDealAgreementPdf as uploadDealAgreementPdfApi,
  uploadDealProposalPdf as uploadDealProposalPdfApi,
  updateContact as updateContactApi,
  updateDeal as updateDealApi,
  updateDemo as updateDemoApi,
  updateProfile as updateProfileApi,
} from "../services/crmService";
import { scheduleDemoWithGoogle, syncDemoWithGoogle } from "../services/googleCalendarService";
import { ApiError } from "../services/api";

export type ViewKey = AccessKey;
export type InvoiceSeed = { deal: Deal; contact: Contact | null } | null;

const defaultProfile: UserProfile = {
  fullName: "User",
  role: "User",
  email: "",
  phone: "",
  company: "DPVision Analytics",
  location: "",
  bio: "",
  status: "Active",
  photo: "",
};

const initialsFromName = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

const hasPipelineDeal = (contact: Contact, deals: Deal[]) =>
  deals.some((deal) => deal.company === contact.company && deal.contactName === contact.name);

/* Views that have been merged into CRM Hub — redirect to crm-hub */
const CRM_HUB_VIEWS = new Set<string>(['dashboard', 'pipeline', 'leads', 'demo', 'contacts']);

const DEFAULT_VIEW: Record<string, ViewKey> = {
  "Super Admin": "my-hub",
  Admin: "my-hub",
  Sales: "my-hub",
  HR: "my-hub",
  User: "my-hub",
};

const VIEW_TITLES: Record<string, string> = {
  /* HRMS */
  "my-hub":    "My Hub",
  tasks:       "Task Board",
  leave:       "Absence Registry",
  salary:      "Compensation & Finance",
  workforce:   "Workforce Management",
  /* CRM Hub */
  "crm-hub":   "CRM Hub",
  /* ERP */
  billing:     "Billing & Invoices",
  proposals:   "Business Proposals",
  agreements:  "Service Agreements",
  /* Tools */
  "it-hub":    "IT Hub",
  workspace:   "Workspace",
  profile:     "My Identity",
  /* Admin */
  "hr-dashboard": "Admin Desk",
  "user-dashboard": "User Workspace",
  /* Legacy (shown while redirect happens) */
  dashboard:   "CRM Hub",
  pipeline:    "CRM Hub",
  leads:       "CRM Hub",
  demo:        "CRM Hub",
  contacts:    "CRM Hub",
  "user-management": "Workforce Management",
};

const LEGACY_LEAD_SOURCES = new Set(["LinkedIn", "Referral"]);

const CrmApp: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const processedGoogleSync = useRef(new Set<string>());
  const role = user?.role || "User";
  const activeUserName = user?.name?.trim() || "";
  const storageKey = user?.id ? `dpvision_current_view_${user.id}` : "dpvision_current_view_guest";

  const allowedViews = useMemo(
    () => getEffectiveAccess(role, user?.allowedViews || [], user?.deniedViews || []),
    [role, user?.allowedViews, user?.deniedViews],
  );

  const canAccessCrm = allowedViews.some((view) =>
    ["crm-hub", "dashboard", "pipeline", "demo", "contacts", "leads", "proposals", "agreements", "billing"].includes(view),
  );

  const [currentView, setCurrentView] = useState<ViewKey>(() => {
    let savedView = localStorage.getItem(storageKey) as ViewKey | null;
    /* redirect legacy CRM views to crm-hub */
    if (savedView && CRM_HUB_VIEWS.has(savedView)) savedView = 'crm-hub';
    if (savedView && allowedViews.includes(savedView)) return savedView;
    const defaultView = DEFAULT_VIEW[role];
    if (defaultView && allowedViews.includes(defaultView)) return defaultView;
    return allowedViews[0] || "my-hub";
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [demos, setDemos] = useState<Demo[]>([]);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [billingInitialMode, setBillingInitialMode] = useState<"deal-list" | "manual">("deal-list");
  const [invoiceSeed, setInvoiceSeed] = useState<InvoiceSeed>(null);

  /* Redirect legacy view keys */
  useEffect(() => {
    if (CRM_HUB_VIEWS.has(currentView)) setCurrentView('crm-hub');
    if (currentView === 'user-management') setCurrentView('workforce');
  }, [currentView]);

  useEffect(() => {
    setCurrentView((previousView) => {
      let savedView = localStorage.getItem(storageKey) as ViewKey | null;
      if (savedView && CRM_HUB_VIEWS.has(savedView)) savedView = 'crm-hub';
      if (savedView && allowedViews.includes(savedView)) return savedView;
      if (allowedViews.includes(previousView)) return previousView;
      const defaultView = DEFAULT_VIEW[role];
      if (defaultView && allowedViews.includes(defaultView)) return defaultView;
      return allowedViews[0] || "my-hub";
    });
  }, [storageKey, role, allowedViews]);

  useEffect(() => {
    if (allowedViews.includes(currentView)) {
      localStorage.setItem(storageKey, currentView);
    }
  }, [storageKey, currentView, allowedViews]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const profileData = await fetchProfile();
        setProfile(profileData);
        if (canAccessCrm) {
          const [dealsData, contactsData, demoData] = await Promise.all([
            fetchDeals(), fetchContacts(), fetchDemos(),
          ]);
          setDeals(dealsData);
          setContacts(
            contactsData.map((contact) => ({
              ...contact,
              leadSource: LEGACY_LEAD_SOURCES.has(contact.leadSource) ? "Direct" : contact.leadSource,
            })),
          );
          setDemos(demoData);
        } else {
          setDeals([]); setContacts([]); setDemos([]);
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          logout();
          return;
        }
        const message = error instanceof Error ? error.message : "Failed to load CRM data";
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    };
    void loadData();
  }, [role, canAccessCrm]);

  /* ── Shared error handler ── */
  const handleApiError = (error: unknown, fallback: string) => {
    if (error instanceof ApiError && error.status === 401) { logout(); return; }
    setErrorMessage(error instanceof Error ? error.message : fallback);
  };

  /* ── Deal handlers ── */
  const handleMoveDeal = async (dealId: string, newStage: DealStage) => {
    setErrorMessage("");
    try {
      await handleUpdateDeal(dealId, { stage: newStage });
    } catch (error) {
      handleApiError(error, "Failed to update deal stage");
    }
  };

  const handleUpdateDeal = async (dealId: string, updates: Partial<Omit<Deal, "id">> & { stage?: DealStage }) => {
    const previousDeals = deals;
    setDeals((prev) => prev.map((deal) => (deal.id === dealId ? { ...deal, ...updates } : deal)));
    try {
      const updatedDeal = await updateDealApi(dealId, updates);
      setDeals((prev) => prev.map((deal) => (deal.id === dealId ? updatedDeal : deal)));
      return updatedDeal;
    } catch (error) {
      setDeals(previousDeals);
      throw error;
    }
  };

  const handleCreateDeal = async (deal: Omit<Deal, "id">) => {
    const created = await createDealApi(deal);
    setDeals((prev) => [created, ...prev]);
    return created;
  };

  const handleDeleteDeal = async (dealId: string) => {
    await deleteDealApi(dealId);
    setDeals((prev) => prev.filter((deal) => deal.id !== dealId));
  };

  /* ── Contact handlers ── */
  const handleAddLead = async (lead: Omit<Contact, "id">) => {
    const createdContact = await createContactApi(lead);
    setContacts((prev) => [createdContact, ...prev]);
  };

  const handleCreateContact = async (contact: Omit<Contact, "id">) => {
    const createdContact = await createContactApi(contact);
    setContacts((prev) => [createdContact, ...prev]);
  };

  const handleUpdateContact = async (updatedContact: Contact) => {
    const savedContact = await updateContactApi(updatedContact.id, updatedContact);
    setContacts((prev) => prev.map((c) => (c.id === updatedContact.id ? savedContact : c)));
  };

  const handlePatchContact = async (contactId: string, updates: Partial<Contact>) => {
    const savedContact = await updateContactApi(contactId, updates);
    setContacts((prev) => prev.map((c) => (c.id === contactId ? savedContact : c)));
    return savedContact;
  };

  const handleAssignLead = async (leadId: string, assignee: string) => {
    const savedContact = await updateContactApi(leadId, { assignedTo: assignee });
    setContacts((prev) =>
      prev.map((c) =>
        c.id === leadId
          ? { ...savedContact, leadSource: LEGACY_LEAD_SOURCES.has(savedContact.leadSource) ? "Direct" : savedContact.leadSource }
          : c,
      ),
    );
  };

  const handleDeleteContact = async (contactId: string) => {
    await deleteContactApi(contactId);
    setContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleCreateDealFromLead = async (lead: Contact, targetStage: DealStage) => {
    setErrorMessage("");
    const existingDeal = deals.find((deal) => deal.company === lead.company && deal.contactName === lead.name);
    if (existingDeal) {
      if (existingDeal.stage !== targetStage) {
        const updatedDeal = await updateDealApi(existingDeal.id, { stage: targetStage });
        setDeals((prev) => prev.map((deal) => (deal.id === existingDeal.id ? updatedDeal : deal)));
      }
      return;
    }
    const newDeal = await createDealApi({
      title: lead.projectName?.trim() || `${lead.company} Opportunity`,
      company: lead.company, value: 0, stage: targetStage,
      referredAt: new Date().toISOString().split("T")[0],
      contactName: lead.name, probability: 25,
      expectedClose: new Date().toISOString().split("T")[0], priority: "Medium",
    });
    setDeals((prev) => [newDeal, ...prev]);
  };

  /* ── Profile ── */
  const handleSaveProfile = async (updatedProfile: UserProfile) => {
    setErrorMessage("");
    const savedProfile = await updateProfileApi(updatedProfile);
    setProfile(savedProfile);
  };

  /* ── Demo handlers ── */
  const handleCreateDemo = async (payload: Omit<Demo, "id">) => {
    const createdDemo = await createDemoApi(payload);
    setDemos((prev) => [createdDemo, ...prev]);
  };

  const handleScheduleGoogleDemo = async (payload: Omit<Demo, "id">) => {
    const result = await scheduleDemoWithGoogle(payload);
    const scheduledDemo = result?.demo;
    if (scheduledDemo) setDemos((prev) => [scheduledDemo, ...prev]);
    return result;
  };

  const handleSyncGoogleDemo = async (demoId: string) => {
    const result = await syncDemoWithGoogle(demoId);
    const syncedDemo = result?.demo;
    if (syncedDemo) setDemos((prev) => prev.map((demo) => (demo.id === demoId ? syncedDemo : demo)));
    return result;
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isGoogleConnected = params.get("google") === "connected";
    const demoId = params.get("demoId") || "";
    if (!isGoogleConnected) return;
    if (demoId && !processedGoogleSync.current.has(demoId)) {
      processedGoogleSync.current.add(demoId);
      handleSyncGoogleDemo(demoId).catch((err) => console.error("Google sync failed:", err));
    }
    params.delete("google");
    params.delete("demoId");
    const nextSearch = params.toString();
    navigate({ pathname: location.pathname, search: nextSearch ? `?${nextSearch}` : "" }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const handleUpdateDemo = async (demoId: string, updates: Partial<Omit<Demo, "id">>) => {
    const previousDemos = demos;
    setDemos((prev) => prev.map((demo) => (demo.id === demoId ? { ...demo, ...updates } : demo)));
    try {
      const savedDemo = await updateDemoApi(demoId, updates);
      setDemos((prev) => prev.map((demo) => (demo.id === demoId ? savedDemo : demo)));
    } catch (error) {
      setDemos(previousDemos);
      throw error;
    }
  };

  const handleAddDemoFollowUp = async (demoId: string, payload: DemoFollowUp) => {
    const previousDemos = demos;
    try {
      const savedDemo = await addDemoFollowUpApi(demoId, payload);
      setDemos((prev) => prev.map((demo) => (demo.id === demoId ? savedDemo : demo)));
    } catch (error) {
      setDemos(previousDemos);
      throw error;
    }
  };

  const handleAddDemoRecording = async (demoId: string, payload: DemoRecording) => {
    const previousDemos = demos;
    try {
      const savedDemo = await addDemoRecordingApi(demoId, payload);
      setDemos((prev) => prev.map((demo) => (demo.id === demoId ? savedDemo : demo)));
    } catch (error) {
      setDemos(previousDemos);
      throw error;
    }
  };

  const handlePromoteDemoToProposal = async (demo: Demo) => {
    const existingDeal = deals.find(
      (deal) => deal.company === demo.companyName && deal.contactName === demo.clientName,
    );
    if (existingDeal) {
      const updatedDeal = await updateDealApi(existingDeal.id, { stage: "Proposal" });
      setDeals((prev) => prev.map((deal) => (deal.id === existingDeal.id ? updatedDeal : deal)));
    } else {
      const newDeal = await createDealApi({
        title: demo.productDemoed?.trim() || `${demo.companyName} Proposal`,
        company: demo.companyName, value: 0, stage: "Proposal",
        referredAt: demo.demoDate || new Date().toISOString().split("T")[0],
        contactName: demo.clientName, probability: 50,
        expectedClose: demo.nextFollowUpDate || new Date().toISOString().split("T")[0], priority: "Medium",
      });
      setDeals((prev) => [newDeal, ...prev]);
    }
  };

  /* ── Document handlers ── */
  const handleDocumentSaved = (savedDeal: Deal) => {
    setDeals((prev) => prev.map((deal) => (deal.id === savedDeal.id ? savedDeal : deal)));
  };

  const handleUploadProposalPdf = async (dealId: string, proposalPdf: StoredPdfDocument) => {
    const currentDeal = deals.find((deal) => deal.id === dealId);
    const nextStage =
      currentDeal?.agreementDocument || currentDeal?.agreementPdf ||
      currentDeal?.stage === "Negotiation" || currentDeal?.stage === "Closed Won"
        ? "Negotiation" : "Proposal";
    const savedDeal = await uploadDealProposalPdfApi(dealId, proposalPdf, nextStage);
    setDeals((prev) => prev.map((deal) => (deal.id === dealId ? savedDeal : deal)));
    return savedDeal;
  };

  const handleUploadAgreementPdf = async (dealId: string, agreementPdf: StoredPdfDocument) => {
    const savedDeal = await uploadDealAgreementPdfApi(dealId, agreementPdf, "Negotiation");
    setDeals((prev) => prev.map((deal) => (deal.id === dealId ? savedDeal : deal)));
    return savedDeal;
  };

  /* ── Invoice from deal ── */
  const handleOpenInvoiceFromPipeline = (deal: Deal) => {
    const contact =
      contacts.find((item) => item.company === deal.company && item.name === deal.contactName) ||
      contacts.find((item) => item.company === deal.company) || null;
    setInvoiceSeed({ deal, contact });
    setBillingInitialMode("manual");
    setCurrentView("billing");
  };

  const handleExitManualInvoice = () => {
    setBillingInitialMode("deal-list");
    setInvoiceSeed(null);
  };

  const handleChangeView = (view: ViewKey) => {
    if (view !== "billing") handleExitManualInvoice();
    else if (!invoiceSeed) setBillingInitialMode("deal-list");
    /* redirect legacy merged views */
    if (CRM_HUB_VIEWS.has(view)) { setCurrentView('crm-hub'); return; }
    setCurrentView(view);
  };

  /* ── Scoped data ── */
  const salesScopedContacts = useMemo(
    () => role === "Sales" && activeUserName
      ? contacts.filter((c) => (c.assignedTo || "").trim() === activeUserName)
      : contacts,
    [contacts, role, activeUserName],
  );

  const salesScopedDeals = useMemo(() => {
    if (role !== "Sales" || !activeUserName) return deals;
    return deals.filter((deal) =>
      contacts.some(
        (c) => c.company === deal.company && c.name === deal.contactName &&
          (c.assignedTo || "").trim() === activeUserName,
      ),
    );
  }, [deals, contacts, role, activeUserName]);

  const salesScopedDemos = useMemo(
    () => role === "Sales" && activeUserName
      ? demos.filter((d) => (d.salesPerson || "").trim() === activeUserName)
      : demos,
    [demos, role, activeUserName],
  );

  const directoryContacts = useMemo(
    () => salesScopedContacts.filter((c) =>
      salesScopedDeals.some(
        (deal) => deal.company === c.company && deal.contactName === c.name && deal.stage === 'Closed Won',
      ),
    ),
    [salesScopedContacts, salesScopedDeals],
  );

  const visibleLeads = useMemo(() => {
    const openLeads = contacts.filter((c) => !hasPipelineDeal(c, deals));
    if (role !== "Sales") return openLeads;
    const normalizedUserName = activeUserName.trim().toLowerCase();
    return openLeads.filter((c) => {
      const owner = (c.assignedTo || "").trim();
      if (!owner) return true;
      return owner.toLowerCase() === normalizedUserName;
    });
  }, [contacts, deals, role, activeUserName]);

  const viewTitle = VIEW_TITLES[currentView] || currentView;

  /* ── Render ── */
  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans text-slate-900 overflow-hidden">

      {/* Sidebar */}
      <div className={`${sidebarOpen ? "block" : "hidden"} sm:block shrink-0`}>
        <AppSidebar
          currentView={currentView}
          onChangeView={handleChangeView}
          userRole={role}
          onLogout={logout}
          profileName={profile.fullName}
        />
      </div>

      {/* Main */}
      <main className="flex flex-1 flex-col overflow-hidden min-w-0">

        {/* Top Header */}
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between shrink-0 no-print">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="sm:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">{viewTitle}</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">DP Vision Analytics</p>
            </div>
          </div>

          {/* Profile pill */}
          <button
            onClick={() => handleChangeView("profile")}
            className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-50 border border-slate-100 hover:border-[#005F6B]/20 transition-all"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black text-slate-700">{profile.fullName}</p>
              <p className="text-[10px] font-black text-[#005F6B] uppercase tracking-widest">{role}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#005F6B] overflow-hidden flex items-center justify-center text-white font-black text-sm">
              {profile.photo ? (
                <img src={profile.photo} alt={profile.fullName} className="w-full h-full object-cover" />
              ) : (
                initialsFromName(profile.fullName || "AU")
              )}
            </div>
          </button>
        </header>

        {/* Views */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8 custom-scrollbar">

          {loading && (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 text-center">
              <p className="text-sm font-black uppercase tracking-widest text-slate-400">Loading data…</p>
            </div>
          )}
          {!loading && errorMessage && (
            <div className="bg-rose-50 rounded-3xl border border-rose-100 shadow-sm p-8">
              <p className="text-sm font-black uppercase tracking-widest text-rose-600">{errorMessage}</p>
            </div>
          )}

          {/* ── HRMS Hub ── */}
          {!loading && currentView === "my-hub"    && <EmployeeHub userName={profile.fullName} />}
          {!loading && currentView === "tasks"     && <TaskBoard userName={profile.fullName} />}
          {!loading && currentView === "it-hub"    && <ITHub userName={profile.fullName} />}
          {!loading && currentView === "workspace" && <WorkspaceView userRole={role} />}
          {!loading && currentView === "salary"    && <PayrollView userName={profile.fullName} />}
          {!loading && currentView === "leave"     && <LeaveView userName={profile.fullName} />}
          {!loading && currentView === "profile"   && <MyProfileView profile={profile} onSave={handleSaveProfile} />}
          {!loading && (currentView === "workforce" || currentView === "user-management") && <UserManagement />}

          {/* ── CRM Hub (unified — all CRM views live here as tabs) ── */}
          {!loading && (currentView === "crm-hub" || CRM_HUB_VIEWS.has(currentView)) && (
            <CRMHub
              userName={profile.fullName}
              userRole={role}
              deals={salesScopedDeals}
              contacts={salesScopedContacts}
              demos={salesScopedDemos}
              visibleLeads={visibleLeads}
              directoryContacts={directoryContacts}
              onCreateDeal={handleCreateDeal}
              onUpdateDeal={handleUpdateDeal}
              onMoveDeal={handleMoveDeal}
              onDeleteDeal={handleDeleteDeal}
              onAddLead={handleAddLead}
              onCreateContact={handleCreateContact}
              onUpdateContact={handlePatchContact}
              onDeleteContact={handleDeleteContact}
              onCreateDemo={handleCreateDemo}
              onUpdateDemo={handleUpdateDemo}
              onAddFollowUp={handleAddDemoFollowUp}
              onAddRecording={handleAddDemoRecording}
              onPromoteToProposal={handlePromoteDemoToProposal}
              onScheduleGoogleDemo={handleScheduleGoogleDemo}
              onSyncGoogleDemo={handleSyncGoogleDemo}
              onDocumentSaved={handleDocumentSaved}
              onOpenInvoice={handleOpenInvoiceFromPipeline}
              onUploadProposalPdf={handleUploadProposalPdf}
              onUploadAgreementPdf={handleUploadAgreementPdf}
              onAssignLead={handleAssignLead}
              onCreateDealFromLead={handleCreateDealFromLead}
            />
          )}

          {/* ── ERP Hub ── */}
          {!loading && currentView === "billing" && (
            <BillingView
              deals={salesScopedDeals}
              contacts={salesScopedContacts}
              onDeleteDeal={handleDeleteDeal}
              initialMode={billingInitialMode}
              invoiceSeed={invoiceSeed}
              onExitManualInvoice={handleExitManualInvoice}
            />
          )}
          {!loading && currentView === "proposals" && (
            <ProposalsView
              deals={salesScopedDeals}
              onDocumentSaved={handleDocumentSaved}
              onDeleteDeal={handleDeleteDeal}
              onUploadProposalPdf={handleUploadProposalPdf}
              sidebarOpen={sidebarOpen}
            />
          )}
          {!loading && currentView === "agreements" && (
            <AgreementsView
              deals={salesScopedDeals}
              onDocumentSaved={handleDocumentSaved}
              onDeleteDeal={handleDeleteDeal}
              onUploadAgreementPdf={handleUploadAgreementPdf}
              sidebarOpen={sidebarOpen}
            />
          )}

          {/* ── Admin ── */}
          {!loading && currentView === "hr-dashboard" && <UserManagement />}

          {/* ── Legacy fallbacks (user-dashboard) ── */}
          {!loading && currentView === "user-dashboard" && <EmployeeHub userName={profile.fullName} />}
        </div>
      </main>
    </div>
  );
};

export default CrmApp;
