const API_BASE_URL = window.__CONFIG__?.API_BASE_URL || "";

const DEFAULT_TIMEOUT_MS = 10000;

function withTimeout(promise, ms = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ms);
  return {
    promise: (async () => {
      try {
        return await promise(controller.signal);
      } finally {
        clearTimeout(timeoutId);
      }
    })(),
    controller,
  };
}

export async function request(path, options = {}) {
  const token = localStorage.getItem("token") || "";
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const { promise } = withTimeout((signal) =>
    fetch(`${API_BASE_URL}${path}`, { ...options, headers, signal })
  );

  const res = await promise;
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : null;

  if (!res.ok) {
    const message = data?.message || data?.error || `HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
