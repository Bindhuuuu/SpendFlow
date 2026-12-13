import React, { useState } from "react";
import { Building2, Check, Copy, Database, Layers, PlugZap, ShieldCheck, Sparkles } from "lucide-react";
import { getMcpEndpointUrl } from "../api";

const MCP_TOOLS = [
  "create_purchase_request",
  "list_purchase_requests",
  "get_purchase_request",
  "update_purchase_request",
  "approve_purchase_request",
  "reject_purchase_request",
  "get_department_budget",
  "get_spending_summary",
];

export function SettingsView({ demoAccounts, currentUser, onSwitchDemoAccount }) {
  const [copied, setCopied] = useState(false);
  const mcpUrl = getMcpEndpointUrl();

  function copyEndpoint() {
    navigator.clipboard.writeText(mcpUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings &amp; MCP Integration</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Company details, fictional demo accounts, Claude MCP connection details, and business value overview.
        </p>
      </div>

      {/* Company + Why SpendFlow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Organization Profile</h2>
              <p className="text-xs text-slate-500">SpendFlow Workspace Configuration</p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm pt-2">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Company Name</span>
              <span className="font-semibold text-slate-900">SpendFlow Technologies Pvt. Ltd.</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Base Currency</span>
              <span className="font-semibold text-slate-900">INR (₹)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Signed-In Account</span>
              <span className="font-semibold text-slate-900">
                {currentUser?.name} ({currentUser?.role})
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">AI Inside SpendFlow</span>
              <span className="font-semibold text-emerald-700">None (Claude connects externally via MCP)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-slate-900 text-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wider">
            <Layers className="h-4 w-4" />
            Why Businesses Need SpendFlow (Not Claude Alone)
          </div>
          <h2 className="text-lg font-bold">
            Claude does the thinking and drafting. SpendFlow does the saving, governing, and auditing.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            A Claude chat ends when the browser tab closes. Finance and operations teams need a
            permanent system of record that persists online, enforces human manager approvals,
            validates department budgets, and maintains a multi-user audit trail.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs text-slate-200">
            {[
              "Permanent online database records",
              "Role-based human approval workflows",
              "Real-time department budget warnings",
              "Multi-employee access & audit trail",
              "Executive spending charts & analytics",
              "Editable records synced back to Claude",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-xl bg-slate-800/80 px-3 py-2">
                <Database className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live MCP Connection Card */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <PlugZap className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Claude Streamable HTTP MCP Server</h2>
              <p className="text-xs text-slate-500">
                Connect Claude to this remote MCP URL to create, read, update, and approve requests in real time.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            Transport: Streamable HTTP
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <code className="flex-1 rounded-xl bg-slate-950 text-indigo-200 px-4 py-2.5 text-xs font-mono overflow-x-auto">
            {mcpUrl}
          </code>
          <button
            type="button"
            onClick={copyEndpoint}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy URL"}
          </button>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Registered MCP Tools ({MCP_TOOLS.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {MCP_TOOLS.map((tool) => (
              <span
                key={tool}
                className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-mono text-slate-700"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Demo Accounts */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Fictional Demo Accounts</h2>
            <p className="text-xs text-slate-500">
              Test Employee creation and Manager/Admin approval permissions quickly.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Demo Password</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {demoAccounts.map((acc) => {
                const isActive = currentUser?.email === acc.email;
                return (
                  <tr key={acc.email}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{acc.name}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 text-xs font-semibold">
                        {acc.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{acc.department}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{acc.email}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{acc.demo_password}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isActive}
                        onClick={() => onSwitchDemoAccount(acc)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        {isActive ? "Active" : "Switch User"}
                      </button>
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
