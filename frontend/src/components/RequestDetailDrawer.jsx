import React, { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  User,
  X,
  XCircle,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatINR,
  priorityBadgeClass,
  sourceBadgeInfo,
  statusBadgeClass,
} from "../utils/format";

export function RequestDetailDrawer({
  request,
  onClose,
  onEdit,
  onApprove,
  onReject,
  currentUser,
}) {
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  if (!request) return null;

  const canReview = currentUser && (currentUser.role === "Manager" || currentUser.role === "Admin");
  const isPending = request.status === "Pending";
  const srcBadge = sourceBadgeInfo(request.source, request.is_demo);

  async function handleAction(type) {
    setActionError("");
    setBusy(true);
    try {
      if (type === "approve") {
        await onApprove(request.request_number, comment);
      } else {
        await onReject(request.request_number, comment);
      }
      setComment("");
    } catch (err) {
      setActionError(err.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wider uppercase text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                {request.request_number}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${statusBadgeClass(request.status)}`}>
                {request.status}
              </span>
              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${priorityBadgeClass(request.priority)}`}>
                {request.priority} Priority
              </span>
              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${srcBadge.className}`}>
                {srcBadge.label}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-900">{request.item_name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {request.budget_warning && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-800">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>{request.budget_warning}</div>
            </div>
          )}

          {/* Cost Breakdown Card */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-500">Quantity</div>
              <div className="mt-0.5 text-base font-bold text-slate-900">{request.quantity}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Unit Price</div>
              <div className="mt-0.5 text-base font-bold text-slate-900">{formatINR(request.unit_price)}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Amount</div>
              <div className="mt-0.5 text-base font-extrabold text-indigo-700">{formatINR(request.total_amount)}</div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-slate-100 p-3.5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" /> Requester
              </div>
              <div className="mt-1 font-semibold text-slate-900">{request.requester_name}</div>
              <div className="text-xs text-slate-500">{request.department} Department</div>
            </div>

            <div className="rounded-xl border border-slate-100 p-3.5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Required By
              </div>
              <div className="mt-1 font-semibold text-slate-900">{formatDate(request.required_date)}</div>
              <div className="text-xs text-slate-500">Created {formatDate(request.created_at)}</div>
            </div>
          </div>

          {/* Description & Justification */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Item Description
              </h3>
              <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                {request.description || "No additional item description provided."}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Business Justification
              </h3>
              <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                {request.justification}
              </p>
            </div>
          </div>

          {/* Approval History */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" /> Approval &amp; Audit History
            </h3>
            <div className="space-y-3">
              {(request.approval_history || []).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-start gap-3"
                >
                  <div className="mt-0.5">
                    {entry.action === "Approved" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : entry.action === "Rejected" ? (
                      <XCircle className="h-4 w-4 text-rose-600" />
                    ) : (
                      <Clock className="h-4 w-4 text-indigo-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {entry.action} by {entry.actor}
                      </span>
                      <span className="text-[11px] text-slate-400">{formatDateTime(entry.created_at)}</span>
                    </div>
                    {entry.comment && <p className="mt-1 text-xs text-slate-600">{entry.comment}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Manager Approval Controls */}
          {isPending && canReview && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                Manager Approval Decision
              </div>
              {actionError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {actionError}
                </div>
              )}
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter approval note or rejection reason (optional)..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction("approve")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Request
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction("reject")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  Reject Request
                </button>
              </div>
            </div>
          )}

          {isPending && !canReview && (
            <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-xs text-slate-600">
              Signed in as <strong>Employee</strong>. Only Managers or Admins can approve or reject pending requests.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">Last updated {formatDateTime(request.updated_at)}</span>
          <button
            type="button"
            onClick={() => onEdit(request)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <Edit3 className="h-4 w-4 text-indigo-600" />
            Edit Request
          </button>
        </div>
      </div>
    </div>
  );
}
