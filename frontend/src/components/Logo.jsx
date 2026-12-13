import React from "react";
import { Layers } from "lucide-react";

export function SpendFlowLogo({ compact = false, dark = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
        <Layers className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <div className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
          Spend<span className="text-indigo-600">Flow</span>
        </div>
        {!compact && (
          <p className={`text-[11px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>
            Smarter Spending. Faster Approvals.
          </p>
        )}
      </div>
    </div>
  );
}
