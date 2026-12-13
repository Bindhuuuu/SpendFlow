import React from "react";
import { AlertTriangle, Edit3, Eye, Filter, Plus, Search } from "lucide-react";
import {
  DEPARTMENTS,
  STATUSES,
  formatDate,
  formatINR,
  priorityBadgeClass,
  sourceBadgeInfo,
  statusBadgeClass,
} from "../utils/format";

export function RequestsView({
  requests,
  filters,
  onFiltersChange,
  onNewRequest,
  onViewRequest,
  onEditRequest,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Purchase Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search, filter, inspect, and edit requests created manually or via Claude MCP.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Purchase Request
        </button>
      </div>

      {/* Filters bar */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            placeholder="Search by ID, item name, requester, or reason..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={filters.department}
            onChange={(e) => onFiltersChange({ ...filters, department: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={`${filters.sort_by}:${filters.sort_order}`}
            onChange={(e) => {
              const [sort_by, sort_order] = e.target.value.split(":");
              onFiltersChange({ ...filters, sort_by, sort_order });
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="created_at:desc">Newest First</option>
            <option value="created_at:asc">Oldest First</option>
            <option value="total_amount:desc">Highest Amount</option>
            <option value="total_amount:asc">Lowest Amount</option>
            <option value="required_date:asc">Earliest Required Date</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3.5">Request ID</th>
                <th className="px-4 py-3.5">Item</th>
                <th className="px-4 py-3.5">Requester</th>
                <th className="px-4 py-3.5">Dept</th>
                <th className="px-4 py-3.5">Qty</th>
                <th className="px-4 py-3.5">Unit Price</th>
                <th className="px-4 py-3.5">Total Amount</th>
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-sm text-slate-500">
                    No purchase requests match the current filters.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const src = sourceBadgeInfo(req.source, req.is_demo);
                  return (
                    <tr key={req.request_number} className="hover:bg-slate-50/80 transition">
                      <td className="px-5 py-3.5 font-semibold text-indigo-700 whitespace-nowrap">
                        <div>{req.request_number}</div>
                        <span className={`mt-1 inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${src.className}`}>
                          {src.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[220px]">
                        <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                          <span>{req.item_name}</span>
                          {req.budget_warning && (
                            <AlertTriangle
                              title={req.budget_warning}
                              className="h-4 w-4 text-amber-500 shrink-0"
                            />
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{req.justification}</div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">{req.requester_name}</td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">{req.department}</td>
                      <td className="px-4 py-3.5 text-slate-700">{req.quantity}</td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">{formatINR(req.unit_price)}</td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        {formatINR(req.total_amount)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityBadgeClass(req.priority)}`}>
                          {req.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(req.created_at)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass(req.status)}`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewRequest(req)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditRequest(req)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
