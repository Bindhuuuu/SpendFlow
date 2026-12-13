import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Eye, ShieldAlert, XCircle } from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatINR,
  priorityBadgeClass,
  sourceBadgeInfo,
  statusBadgeClass,
} from "../utils/format";

export function ApprovalsView({ requests, currentUser, onApprove, onReject, onViewRequest }) {
  const [comments, setComments] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const canReview = currentUser && (currentUser.role === "Manager" || currentUser.role === "Admin");
  const pendingRequests = requests.filter((r) => r.status === "Pending");
  const reviewedRequests = requests.filter((r) => r.status !== "Pending");

  async function handleDecision(reqNumber, type) {
    setError("");
    setBusyId(reqNumber);
    try {
      const comment = comments[reqNumber] || "";
      if (type === "approve") {
        await onApprove(reqNumber, comment);
      } else {
        await onReject(reqNumber, comment);
      }
      setComments((prev) => ({ ...prev, [reqNumber]: "" }));
    } catch (err) {
      setError(err.message || "Failed to process approval decision.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Approval Management</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review pending purchase requests, enter audit comments, and approve or reject spend.
        </p>
      </div>

      {!canReview && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-800">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            You are currently signed in as <strong>{currentUser?.role}</strong>. Switch to a{" "}
            <strong>Manager</strong> or <strong>Admin</strong> demo account from the header or Settings
            to approve or reject pending requests.
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Pending queue */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-600" />
          Pending Requests ({pendingRequests.length})
        </h2>

        {pendingRequests.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center text-sm text-slate-500">
            All caught up! There are no pending purchase requests waiting for review.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {pendingRequests.map((req) => {
              const src = sourceBadgeInfo(req.source, req.is_demo);
              return (
                <div
                  key={req.request_number}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                          {req.request_number}
                        </span>
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${priorityBadgeClass(req.priority)}`}>
                          {req.priority}
                        </span>
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${src.className}`}>
                          {src.label}
                        </span>
                        <span className="text-xs text-slate-500">
                          {req.department} · Requested by {req.requester_name} · Needed {formatDate(req.required_date)}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">{req.item_name}</h3>
                      <p className="text-sm text-slate-600">{req.justification}</p>
                    </div>

                    <div className="lg:text-right shrink-0">
                      <div className="text-xs text-slate-500">
                        {req.quantity} × {formatINR(req.unit_price)}
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900">
                        {formatINR(req.total_amount)}
                      </div>
                    </div>
                  </div>

                  {req.budget_warning && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>{req.budget_warning}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <input
                      type="text"
                      disabled={!canReview || busyId === req.request_number}
                      value={comments[req.request_number] || ""}
                      onChange={(e) =>
                        setComments((prev) => ({ ...prev, [req.request_number]: e.target.value }))
                      }
                      placeholder="Add manager review comment..."
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewRequest(req)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={!canReview || busyId === req.request_number}
                        onClick={() => handleDecision(req.request_number, "approve")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={!canReview || busyId === req.request_number}
                        onClick={() => handleDecision(req.request_number, "reject")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed Decisions History */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Approval Decision History</h2>
          <p className="text-xs text-slate-500">Completed approvals and rejections recorded with actor &amp; date</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Request</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Decision</th>
                <th className="px-4 py-3">Reviewer &amp; Comment</th>
                <th className="px-6 py-3 text-right">Action Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reviewedRequests.map((req) => {
                const lastDecision =
                  [...(req.approval_history || [])]
                    .reverse()
                    .find((h) => h.action === "Approved" || h.action === "Rejected") || {};
                return (
                  <tr
                    key={req.request_number}
                    onClick={() => onViewRequest(req)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900">{req.item_name}</div>
                      <div className="text-xs text-slate-500">{req.request_number}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{req.department}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{formatINR(req.total_amount)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass(req.status)}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-semibold text-slate-800">{lastDecision.actor || "—"}</div>
                      <div className="text-xs text-slate-500">{lastDecision.comment || "—"}</div>
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-slate-500">
                      {formatDateTime(lastDecision.created_at || req.updated_at)}
                    </td>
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
