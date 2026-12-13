import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { api } from "../api";
import { SpendFlowLogo } from "./Logo";

export function LoginScreen({ onAuthenticated }) {
  const [email, setEmail] = useState("manager@spendflow.demo");
  const [password, setPassword] = useState("");
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getDemoAccounts()
      .then((accounts) => {
        setDemoAccounts(accounts);
        if (accounts.length > 0) {
          const defaultAcc = accounts.find((a) => a.role === "Manager") || accounts[0];
          setEmail(defaultAcc.email);
          setPassword(defaultAcc.demo_password);
        }
      })
      .catch(() => {
        // Backend may still be booting
      });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(email, password);
      onAuthenticated(res.access_token, res.user);
    } catch (err) {
      setError(err.message || "Unable to sign in. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(account) {
    setError("");
    setEmail(account.email);
    setPassword(account.demo_password);
    setLoading(true);
    try {
      const res = await api.login(account.email, account.demo_password);
      onAuthenticated(res.access_token, res.user);
    } catch (err) {
      setError(err.message || "Demo sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left brand & value proposition panel */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-900 p-8 text-white flex flex-col justify-between shadow-xl">
          <div>
            <SpendFlowLogo dark />
            <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Claude MCP Connected Workspace
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
              Centralized Purchase Approvals &amp; Budget Control
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Claude handles the natural-language thinking and drafting through MCP. SpendFlow
              stores permanent records, enforces department budgets, routes manager approvals, and
              keeps your financial audit trail clean.
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                "Employees submit requests manually or directly from Claude via MCP",
                "Managers review, edit, approve, or reject with full audit history",
                "Real-time department budget warnings prevent accidental overspending",
              ].map((point) => (
                <div key={point} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Role-Based Access Control</span>
            <span>Zero AI inside SpendFlow</span>
          </div>
        </div>

        {/* Right login + fictional demo accounts panel */}
        <div className="lg:col-span-6 rounded-2xl bg-white p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Sign in to SpendFlow</h2>
            <p className="mt-1 text-sm text-slate-500">
              Use your SpendFlow credentials or select a fictional demo role below.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="name@spendflow.demo"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Enter password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? "Signing in..." : "Sign in"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Quick Demo Access */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                Quick Fictional Demo Access
              </span>
              <span className="text-[11px] text-slate-400">1-click login</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(acc)}
                  className="text-left rounded-xl border border-slate-200 bg-slate-50/80 p-3 hover:border-indigo-300 hover:bg-indigo-50/50 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700">{acc.role}</span>
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-900 truncate">{acc.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{acc.department} Dept</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
