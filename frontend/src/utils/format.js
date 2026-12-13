export const DEPARTMENTS = ["IT", "HR", "Marketing", "Finance", "Operations", "Sales"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
export const STATUSES = ["Pending", "Approved", "Rejected"];

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCompactINR(value) {
  const num = Number(value || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return formatINR(num);
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusBadgeClass(status) {
  switch (status) {
    case "Approved":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "Rejected":
      return "bg-rose-50 text-rose-700 border border-rose-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
}

export function priorityBadgeClass(priority) {
  switch (priority) {
    case "Urgent":
      return "bg-rose-100 text-rose-800 border border-rose-200";
    case "High":
      return "bg-orange-50 text-orange-700 border border-orange-200";
    case "Medium":
      return "bg-indigo-50 text-indigo-700 border border-indigo-200";
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
}

export function sourceBadgeInfo(source, isDemo) {
  if (source === "claude_mcp") {
    return {
      label: "Claude MCP",
      className: "bg-violet-50 text-violet-700 border border-violet-200",
    };
  }
  if (isDemo || source === "demo") {
    return {
      label: "Demo Sample",
      className: "bg-slate-100 text-slate-600 border border-slate-200",
    };
  }
  return {
    label: "Web Portal",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
  };
}
