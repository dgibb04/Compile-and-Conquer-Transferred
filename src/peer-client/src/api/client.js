import { API_BASE_URL } from "./config";

export async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    // IMPORTANT: keeps session cookies for auth
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || "Request failed");
  }

  return data;
}
