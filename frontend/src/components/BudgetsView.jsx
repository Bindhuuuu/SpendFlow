import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Edit3, Save, Wallet, X } from "lucide-react";
import { formatINR } from "../utils/format";

export function BudgetsView({ budgets, currentUser, onUpdateBudget }) {
  const [editingDept, setEditingDept] = useState(null);
  const [draftAmount, setDraftAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const canEdit = currentUser && (currentUser.role === "Admin" || currentUser.role === "Manager");

  function startEdit(budget) {
    setError("");
    setEditingDept(budget.department);
    setDraftAmount(String(budget.allocated_budget));
  }

  async function saveEdit(dept) {
    setError("");
    setSaving(true);
    try {
      await onUpdateBudget(dept, Number(draftAmount));
      setEditingDept(null);
    } catch (err) {
      setError(err.message || "Failed to update department budget.");
    } finally {
      setSaving(false);
    }
  }

  const totalAllocated = budgets.reduce((sum, b) => sum + b.allocated_budget, 0);
  const totalApproved = budgets.reduce((sum, b) => sum + b.approved_spending, 0);
  const totalPending = budgets.reduce((sum, b) => sum + b.pending_spending, 0);
  const totalAvailable = totalAllocated - totalApproved;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Department Budgets</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Track allocated budgets, approved spending, pending pipeline, and remaining balance.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Overall Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Allocated Budget</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{formatINR(totalAllocated)}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Approved Spending</div>
          <div className="mt-2 text-2xl font-bold text-indigo-700">{formatINR(totalApproved)}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Pending Requests Value</div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{formatINR(totalPending)}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Available Balance</div>
          <div className={`mt-2 text-2xl font-bold ${totalAvailable < 0 ? "text-rose-600" : "text-emerald-600"}`}>
            {formatINR(totalAvailable)}
          </div>
        </div>
      </div>

      {/* Department cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {budgets.map((b) => {
          const isEditing = editingDept === b.department;
          const pct = Math.min(100, Math.max(0, b.utilization_percentage));
          const projectedOver = b.pending_spending > b.available_budget;
          const barColor =
            b.exceeded || b.utilization_percentage >= 90
              ? "bg-rose-500"
              : b.utilization_percentage >= 70
              ? "bg-amber-500"
              : "bg-indigo-600";

          return (
            <div
              key={b.department}
              className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Wallet className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{b.department}</h3>
                      <span className="text-xs text-slate-500">{b.utilization_percentage}% utilized</span>
                    </div>
                  </div>

                  {canEdit && !isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(b)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-indigo-600 cursor-pointer"
                      title="Edit allocated budget"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* Metrics */}
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Allocated Budget</span>
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          value={draftAmount}
                          onChange={(e) => setDraftAmount(e.target.value)}
                          className="w-28 rounded-lg border border-indigo-300 px-2 py-1 text-right text-sm font-semibold focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => saveEdit(b.department)}
                          className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDept(null)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-semibold text-slate-900">{formatINR(b.allocated_budget)}</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Approved Spending</span>
                    <span className="font-semibold text-slate-900">{formatINR(b.approved_spending)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Pending Requests</span>
                    <span className="font-medium text-amber-700">{formatINR(b.pending_spending)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-medium text-slate-700">Available Budget</span>
                    <span className={`font-bold ${b.available_budget < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                      {formatINR(b.available_budget)}
                    </span>
                  </div>
                </div>
              </div>

              {b.exceeded ? (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Approved spending exceeds allocated budget!</span>
                </div>
              ) : projectedOver ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Pending requests exceed remaining available budget.</span>
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Within department budget limits.</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
