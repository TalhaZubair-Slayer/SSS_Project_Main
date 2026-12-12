
const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

export const getStoredAuth = () => {
  const raw = sessionStorage.getItem("vigil_auth") || localStorage.getItem("vigil_auth");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    sessionStorage.removeItem("vigil_auth");
    localStorage.removeItem("vigil_auth");
    return null;
  }
};

export const saveAuth = (auth, remember = false) => {
  sessionStorage.removeItem("vigil_auth");
  localStorage.removeItem("vigil_auth");
  (remember ? localStorage : sessionStorage).setItem("vigil_auth", JSON.stringify(auth));
};

export const clearAuth = () => {
  sessionStorage.removeItem("vigil_auth");
  localStorage.removeItem("vigil_auth");
};

export const apiFetch = async (path, options = {}) => {
  const auth = getStoredAuth();
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(auth?.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || Object.values(data.errors || {}).flat()[0] || "Request failed.");
  }
  return data;
};
