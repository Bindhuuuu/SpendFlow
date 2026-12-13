import React from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Plus,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCompactINR,
  formatDate,
  formatINR,
  priorityBadgeClass,
  sourceBadgeInfo,
  statusBadgeClass,
} from "../utils/format";

const STATUS_COLORS = {
  Approved: "#10b981",
  Pending: "#f59e0b",
  Rejected: "#f43f5e",
};

export function DashboardView({ data, onNewRequest, onSelectRequest, onNavigate }) {
  if (!data) return null;

  const { summary, department_spending, monthly_spending, status_overview, recent_requests, budget_warnings } =
    data;

  const kpis = [
    {
      label: "Total Purchase Requests",
      value: summary.total_requests,
      sub: `${summary.approved_count} approved · ${summary.rejected_count} rejected`,
      icon: FileText,
      tone: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Total Requested Amount",
      value: formatINR(summary.total_requested_amount),
      sub: "Across all departments",
      icon: IndianRupee,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Approved Amount",
      value: formatINR(summary.approved_amount),
      sub: `${summary.approved_count} approved requests`,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Pending Approvals",
      value: summary.pending_count,
      sub: `${formatINR(summary.pending_amount)} awaiting decision`,
      icon: Clock,
      tone: "bg-amber-50 text-amber-600",
    },
    {
      label: "Rejected Requests",
      value: summary.rejected_count,
      sub: `${formatINR(summary.rejected_amount)} declined`,
      icon: XCircle,
      tone: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Executive Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live database metrics across web requests and Claude MCP submissions.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("approvals")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Review Queue ({summary.pending_count})
          </button>
          <button
            type="button"
            onClick={onNewRequest}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Purchase Request
          </button>
        </div>
      </div>

      {/* Budget warnings banner */}
      {budget_warnings && budget_warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-900">
                {budget_warnings.length} Department Budget Alert{budget_warnings.length > 1 ? "s" : ""}
              </div>
              <div className="text-xs text-amber-800 mt-0.5">
                {budget_warnings[0].request_number}: {budget_warnings[0].warning}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("budgets")}
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 hover:underline shrink-0 cursor-pointer"
          >
            Inspect Budgets <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{kpi.value}</div>
              <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Department-Wise Spending vs. Budget</h2>
              <p className="text-xs text-slate-500">Approved spend, pending pipeline, and allocated limit</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_spending} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(v)}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0", fontSize: "12px" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="approved_amount" name="Approved" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending_amount" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="allocated_budget" name="Budget Limit" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Approval Status Overview</h2>
            <p className="text-xs text-slate-500">Request distribution by approval stage</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={status_overview}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {status_overview.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#6366f1"} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name, props) => [`${value} requests (${formatINR(props.payload.amount)})`, name]}
                  contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0", fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
            {status_overview.map((s) => (
              <div key={s.status} className="text-center">
                <div className="text-xs font-medium text-slate-500 flex items-center justify-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[s.status] }}
                  />
                  {s.status}
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">{s.count}</div>
                <div className="text-[11px] text-slate-500">{formatCompactINR(s.amount)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Spending Chart */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Monthly Spending Breakdown</h2>
          <p className="text-xs text-slate-500">Purchase volume over time calculated from database records</p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly_spending} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => formatINR(value)}
                contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0", fontSize: "12px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="approved" name="Approved" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
              <Bar dataKey="pending" name="Pending" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
              <Bar dataKey="rejected" name="Rejected" stackId="a" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Purchase Requests */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Purchase Requests</h2>
            <p className="text-xs text-slate-500">Click any row to inspect details, edit, or approve</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("requests")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            View all requests →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Request</th>
                <th className="px-4 py-3">Requester</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent_requests.map((req) => {
                const src = sourceBadgeInfo(req.source, req.is_demo);
                return (
                  <tr
                    key={req.request_number}
                    onClick={() => onSelectRequest(req)}
                    className="hover:bg-slate-50/90 transition cursor-pointer"
                  >
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900">{req.item_name}</div>
                      <div className="text-xs text-slate-500">{req.request_number}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{req.requester_name}</td>
                    <td className="px-4 py-3.5 text-slate-700">{req.department}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{formatINR(req.total_amount)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityBadgeClass(req.priority)}`}>
                        {req.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${src.className}`}>
                        {src.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass(req.status)}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-slate-500">{formatDate(req.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
