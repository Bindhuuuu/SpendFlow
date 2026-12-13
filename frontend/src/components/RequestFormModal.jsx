import React, { useEffect, useState } from "react";
import { AlertTriangle, Calculator, X } from "lucide-react";
import { DEPARTMENTS, PRIORITIES, formatINR } from "../utils/format";

export function RequestFormModal({
  open,
  onClose,
  onSubmit,
  initialData = null,
  budgets = [],
  currentUser,
}) {
  const isEditing = Boolean(initialData);

  const [itemName, setItemName] = useState("");
  const [description, setDescription] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [department, setDepartment] = useState("IT");
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [justification, setJustification] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [requiredDate, setRequiredDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialData) {
      setItemName(initialData.item_name || "");
      setDescription(initialData.description || "");
      setRequesterName(initialData.requester_name || "");
      setDepartment(initialData.department || "IT");
      setQuantity(initialData.quantity || 1);
      setUnitPrice(initialData.unit_price || 0);
      setJustification(initialData.justification || "");
      setPriority(initialData.priority || "Medium");
      setRequiredDate(initialData.required_date ? String(initialData.required_date).slice(0, 10) : "");
    } else {
      const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      setItemName("");
      setDescription("");
      setRequesterName(currentUser?.name || "");
      setDepartment(currentUser?.department || "IT");
      setQuantity(1);
      setUnitPrice(0);
      setJustification("");
      setPriority("Medium");
      setRequiredDate(nextWeek);
    }
  }, [open, initialData, currentUser]);

  if (!open) return null;

  const totalAmount = Math.max(0, Number(quantity || 0) * Number(unitPrice || 0));
  const deptBudget = budgets.find((b) => b.department === department);
  const availableBudget = deptBudget ? Number(deptBudget.available_budget) : null;
  const exceedsBudget = availableBudget !== null && totalAmount > availableBudget;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onSubmit({
        item_name: itemName.trim(),
        description: description.trim(),
        requester_name: requesterName.trim(),
        department,
        quantity: Number(quantity),
        unit_price: Number(unitPrice),
        justification: justification.trim(),
        priority,
        required_date: requiredDate || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save purchase request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? `Edit Request ${initialData.request_number}` : "New Purchase Request"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing
                ? "Modify details or quantities. Total amount updates automatically."
                : "Submit a purchase request for manager review and budget tracking."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="req-item-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Item Name *
              </label>
              <input
                id="req-item-name"
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., 5 Developer Laptops"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="req-requester-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Requester Name *
              </label>
              <input
                id="req-requester-name"
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="e.g., Rahul Sharma"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="req-department" className="block text-xs font-semibold text-slate-700 mb-1">
                Department *
              </label>
              <select
                id="req-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-quantity" className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity *
              </label>
              <input
                id="req-quantity"
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="req-unit-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Unit Price (₹) *
              </label>
              <input
                id="req-unit-price"
                type="number"
                min="0"
                step="1"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="req-priority" className="block text-xs font-semibold text-slate-700 mb-1">
                Priority *
              </label>
              <select
                id="req-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-required-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Required Date
              </label>
              <input
                id="req-required-date"
                type="date"
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="req-description" className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                id="req-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specifications, vendor notes, or configuration details..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="req-justification" className="block text-xs font-semibold text-slate-700 mb-1">
                Business Justification *
              </label>
              <textarea
                id="req-justification"
                rows={2}
                required
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                placeholder="Explain why this purchase is needed for business operations..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Auto-calculated Total + Budget check */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Calculated Total Amount</div>
                <div className="text-lg font-bold text-slate-900">{formatINR(totalAmount)}</div>
              </div>
            </div>
            {availableBudget !== null && (
              <div className="text-xs text-slate-600 sm:text-right">
                <div>{department} Available Budget</div>
                <div className={`font-semibold ${exceedsBudget ? "text-amber-700" : "text-emerald-700"}`}>
                  {formatINR(availableBudget)}
                </div>
              </div>
            )}
          </div>

          {exceedsBudget && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Budget Warning:</span> This request exceeds the{" "}
                {department} department&apos;s currently available budget ({formatINR(availableBudget)}).
                You can still submit it; managers will see this warning during review.
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
