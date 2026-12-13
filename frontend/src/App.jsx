import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  CheckSquare,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { api } from "./api";
import { AnalyticsView } from "./components/AnalyticsView";
import { ApprovalsView } from "./components/ApprovalsView";
import { BudgetsView } from "./components/BudgetsView";
import { DashboardView } from "./components/DashboardView";
import { LoginScreen } from "./components/LoginScreen";
import { SpendFlowLogo } from "./components/Logo";
import { RequestDetailDrawer } from "./components/RequestDetailDrawer";
import { RequestFormModal } from "./components/RequestFormModal";
import { RequestsView } from "./components/RequestsView";
import { SettingsView } from "./components/SettingsView";
import { formatINR } from "./utils/format";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "requests", label: "Purchase Requests", icon: FileSpreadsheet },
  { id: "approvals", label: "Approvals", icon: CheckSquare },
  { id: "budgets", label: "Budgets", icon: Wallet },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("spendflow_token"));
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState(null);
  const [requests, setRequests] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    status: "All",
    department: "All",
    sort_by: "created_at",
    sort_order: "desc",
  });

  const [loadingData, setLoadingData] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("spendflow_token");
    setToken(null);
    setCurrentUser(null);
    setSelectedRequest(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .getMe()
      .then((user) => {
        setCurrentUser(user);
      })
      .catch(() => {
        handleLogout();
      })
      .finally(() => setAuthChecked(true));
  }, [token, handleLogout]);

  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    setBannerError("");
    try {
      const [dashRes, reqsRes, budgetsRes, demosRes] = await Promise.all([
        api.getDashboard(),
        api.listRequests(filters),
        api.listBudgets(),
        api.getDemoAccounts(),
      ]);
      setDashboardData(dashRes);
      setRequests(reqsRes);
      setBudgets(budgetsRes);
      setDemoAccounts(demosRes);

      if (selectedRequest) {
        const refreshed = reqsRes.find((r) => r.request_number === selectedRequest.request_number);
        if (refreshed) {
          setSelectedRequest(refreshed);
        } else {
          const single = await api.getRequest(selectedRequest.request_number);
          setSelectedRequest(single);
        }
      }
    } catch (err) {
      if (err.status === 401) {
        handleLogout();
      } else {
        setBannerError(err.message || "Failed to load SpendFlow workspace data.");
      }
    } finally {
      setLoadingData(false);
    }
  }, [token, filters, selectedRequest, handleLogout]);

  useEffect(() => {
    if (token && currentUser) {
      loadWorkspaceData();
    }
  }, [token, currentUser, filters]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleAuthenticated(newToken, user) {
    localStorage.setItem("spendflow_token", newToken);
    setToken(newToken);
    setCurrentUser(user);
    setAuthChecked(true);
  }

  async function handleSaveRequest(payload) {
    if (editingRequest) {
      const updated = await api.updateRequest(editingRequest.request_number, payload);
      setSelectedRequest(updated);
    } else {
      const created = await api.createRequest(payload);
      setSelectedRequest(created);
    }
    setEditingRequest(null);
    await loadWorkspaceData();
  }

  async function handleApprove(requestNumber, comment) {
    const updated = await api.approveRequest(requestNumber, comment);
    setSelectedRequest(updated);
    await loadWorkspaceData();
  }

  async function handleReject(requestNumber, comment) {
    const updated = await api.rejectRequest(requestNumber, comment);
    setSelectedRequest(updated);
    await loadWorkspaceData();
  }

  async function handleUpdateBudget(department, amount) {
    await api.updateBudget(department, amount);
    await loadWorkspaceData();
  }

  async function handleSwitchDemoAccount(account) {
    const res = await api.login(account.email, account.demo_password);
    handleAuthenticated(res.access_token, res.user);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading SpendFlow...
      </div>
    );
  }

  if (!token || !currentUser) {
    return <LoginScreen onAuthenticated={handleAuthenticated} />;
  }

  const pendingCount = dashboardData?.summary?.pending_count || 0;
  const budgetWarnings = dashboardData?.budget_warnings || [];
  const notificationsCount = pendingCount + budgetWarnings.length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
          <SpendFlowLogo />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-indigo-50 text-indigo-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? "text-indigo-600" : "text-slate-400"}`} />
                  {item.label}
                </span>
                {item.id === "approvals" && pendingCount > 0 && (
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              MCP Connected
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-snug">
              Requests created by Claude appear live after refresh or sync.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setFilters({ ...filters, search: e.target.value });
                  if (activeTab !== "requests") setActiveTab("requests");
                }}
                placeholder="Search purchase requests..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-1.5 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadWorkspaceData}
              disabled={loadingData}
              title="Refresh live data from database"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin text-indigo-600" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {notificationsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-slate-200 shadow-xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Alerts &amp; Pending Queue
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  {notificationsCount === 0 ? (
                    <div className="text-xs text-slate-500 py-2">No active alerts.</div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {requests
                        .filter((r) => r.status === "Pending")
                        .slice(0, 4)
                        .map((r) => (
                          <button
                            key={r.request_number}
                            type="button"
                            onClick={() => {
                              setSelectedRequest(r);
                              setNotifOpen(false);
                            }}
                            className="w-full text-left rounded-xl bg-slate-50 hover:bg-indigo-50/60 p-2.5 transition cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-slate-900">
                              Pending: {r.request_number} · {r.item_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {r.department} · {formatINR(r.total_amount)}
                            </div>
                          </button>
                        ))}
                      {budgetWarnings.map((w) => (
                        <div
                          key={w.request_number}
                          className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-800"
                        >
                          <strong>{w.request_number}:</strong> {w.warning}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile pill */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="h-8 w-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                {currentUser.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-semibold text-slate-900">{currentUser.name}</div>
                <div className="text-[11px] text-slate-500">
                  {currentUser.role} · {currentUser.department}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {bannerError && (
            <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {bannerError}
            </div>
          )}

          {activeTab === "dashboard" && (
            <DashboardView
              data={dashboardData}
              onNewRequest={() => {
                setEditingRequest(null);
                setFormOpen(true);
              }}
              onSelectRequest={(req) => setSelectedRequest(req)}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "requests" && (
            <RequestsView
              requests={requests}
              filters={filters}
              onFiltersChange={setFilters}
              onNewRequest={() => {
                setEditingRequest(null);
                setFormOpen(true);
              }}
              onViewRequest={(req) => setSelectedRequest(req)}
              onEditRequest={(req) => {
                setEditingRequest(req);
                setFormOpen(true);
              }}
            />
          )}

          {activeTab === "approvals" && (
            <ApprovalsView
              requests={requests}
              currentUser={currentUser}
              onApprove={handleApprove}
              onReject={handleReject}
              onViewRequest={(req) => setSelectedRequest(req)}
            />
          )}

          {activeTab === "budgets" && (
            <BudgetsView
              budgets={budgets}
              currentUser={currentUser}
              onUpdateBudget={handleUpdateBudget}
            />
          )}

          {activeTab === "analytics" && <AnalyticsView data={dashboardData} />}

          {activeTab === "settings" && (
            <SettingsView
              demoAccounts={demoAccounts}
              currentUser={currentUser}
              onSwitchDemoAccount={handleSwitchDemoAccount}
            />
          )}
        </main>
      </div>

      {/* Detail Slide-over Drawer */}
      <RequestDetailDrawer
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onEdit={(req) => {
          setEditingRequest(req);
          setFormOpen(true);
        }}
        onApprove={handleApprove}
        onReject={handleReject}
        currentUser={currentUser}
      />

      {/* Create / Edit Modal (layered above detail drawer) */}
      <RequestFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingRequest(null);
        }}
        onSubmit={handleSaveRequest}
        initialData={editingRequest}
        budgets={budgets}
        currentUser={currentUser}
      />
    </div>
  );
}
