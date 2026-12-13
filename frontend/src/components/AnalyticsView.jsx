import React from "react";
import {
  Area,
  AreaChart,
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
import { formatCompactINR, formatINR } from "../utils/format";

const STATUS_COLORS = {
  Approved: "#10b981",
  Pending: "#f59e0b",
  Rejected: "#f43f5e",
};

export function AnalyticsView({ data }) {
  if (!data) return null;
  const { summary, department_spending, monthly_spending, status_overview } = data;

  const approvalRate =
    summary.total_requests > 0
      ? Math.round((summary.approved_count / summary.total_requests) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Spend Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Real-time financial analytics calculated directly from SpendFlow&apos;s database.
        </p>
      </div>

      {/* Spending Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Requested Spend</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatINR(summary.total_requested_amount)}
          </div>
          <div className="mt-1 text-xs text-slate-500">{summary.total_requests} total requests</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Approved Spend</div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            {formatINR(summary.approved_amount)}
          </div>
          <div className="mt-1 text-xs text-slate-500">{approvalRate}% overall approval rate</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Pending Review Spend</div>
          <div className="mt-2 text-2xl font-bold text-amber-600">
            {formatINR(summary.pending_amount)}
          </div>
          <div className="mt-1 text-xs text-slate-500">{summary.pending_count} awaiting approval</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Rejected Spend</div>
          <div className="mt-2 text-2xl font-bold text-rose-600">
            {formatINR(summary.rejected_amount)}
          </div>
          <div className="mt-1 text-xs text-slate-500">{summary.rejected_count} declined requests</div>
        </div>
      </div>

      {/* Monthly Spending Area Chart */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Monthly Spending Trend</h2>
        <p className="text-xs text-slate-500 mb-4">Cumulative approved vs. requested spend per month</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly_spending} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
              <Area
                type="monotone"
                dataKey="total"
                name="Total Requested"
                stroke="#0ea5e9"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorTotal)"
              />
              <Area
                type="monotone"
                dataKey="approved"
                name="Approved Spend"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorApproved)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department + Status Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Department Spending Breakdown</h2>
          <p className="text-xs text-slate-500 mb-4">Approved, pending, and rejected amounts by department</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_spending}>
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
                <Bar dataKey="approved_amount" name="Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending_amount" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rejected_amount" name="Rejected" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Approved vs. Pending vs. Rejected</h2>
          <p className="text-xs text-slate-500 mb-4">Share of total requested spend (₹)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={status_overview}
                  dataKey="amount"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {status_overview.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#6366f1"} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0", fontSize: "12px" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
