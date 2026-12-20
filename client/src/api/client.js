const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers
  };

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(
      `Cannot reach backend at ${API_BASE_URL}. Make sure the server is running.`,
      0
    );
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = { ok: false, message: text || response.statusText };
  }

  if (!response.ok || payload?.ok === false) {
    const detailText = Array.isArray(payload?.details)
      ? payload.details.map((d) => `${d.path}: ${d.message}`).join("; ")
      : "";
    const message = payload?.message || `Request failed (${response.status})`;
    throw new ApiError(
      detailText ? `${message} — ${detailText}` : message,
      response.status,
      payload?.details || null
    );
  }

  return payload;
}

export const api = {
  getHealth: () => request("/health"),
  getSmtpHealth: () => request("/health/smtp"),
  getStats: () => request("/stats"),

  getTemplates: () => request("/templates"),
  createTemplate: (body) =>
    request("/templates", { method: "POST", body: JSON.stringify(body) }),
  updateTemplate: (id, body) =>
    request(`/templates/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTemplate: (id) =>
    request(`/templates/${id}`, { method: "DELETE" }),

  getTriggers: () => request("/triggers"),
  createTrigger: (body) =>
    request("/triggers", { method: "POST", body: JSON.stringify(body) }),
  updateTrigger: (id, body) =>
    request(`/triggers/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteTrigger: (id) =>
    request(`/triggers/${id}`, { method: "DELETE" }),

  previewEmail: (body) =>
    request("/preview", { method: "POST", body: JSON.stringify(body) }),
  fireEvent: (body) =>
    request("/events", { method: "POST", body: JSON.stringify(body) }),

  getLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return request(`/logs${query ? `?${query}` : ""}`);
  }
};
