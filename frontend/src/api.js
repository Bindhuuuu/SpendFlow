const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export function getApiBaseUrl() {
  return API_BASE;
}

export function getMcpEndpointUrl() {
  return `${API_BASE}/mcp`;
}

async function request(path, options = {}) {
  const token = localStorage.getItem("spendflow_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail)) {
        message = data.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
      }
    } catch {
      // ignore json parse failure
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export const api = {
  login: (email, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => request("/api/auth/me"),
  getDemoAccounts: () => request("/api/auth/demo-accounts"),
  getDashboard: () => request("/api/analytics/dashboard"),
  getSpendingSummary: (department) =>
    request(`/api/analytics/spending${department ? `?department=${encodeURIComponent(department)}` : ""}`),
  listRequests: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        qs.set(k, v);
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/api/requests${suffix}`);
  },
  getRequest: (identifier) => request(`/api/requests/${encodeURIComponent(identifier)}`),
  createRequest: (payload) =>
    request("/api/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRequest: (identifier, payload) =>
    request(`/api/requests/${encodeURIComponent(identifier)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  approveRequest: (identifier, comment = "") =>
    request(`/api/requests/${encodeURIComponent(identifier)}/approve`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    }),
  rejectRequest: (identifier, comment = "") =>
    request(`/api/requests/${encodeURIComponent(identifier)}/reject`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    }),
  listBudgets: () => request("/api/budgets"),
  updateBudget: (department, allocated_budget) =>
    request(`/api/budgets/${encodeURIComponent(department)}`, {
      method: "PUT",
      body: JSON.stringify({ allocated_budget }),
    }),
};
