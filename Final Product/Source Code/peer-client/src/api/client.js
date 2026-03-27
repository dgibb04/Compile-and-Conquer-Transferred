import { API_BASE_URL } from "./config";

// ===========================
// GLOBAL STATE
// ===========================
let globalRequestLock = false;
let globalCooldown = 0;
let cooldownTimer = null; // Keep a reference so cooldown resets correctly
// ===========================
// TIMEOUT FETCH WRAPPER
// ===========================
function timeoutFetch(url, options, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Request timed out"));
    }, timeoutMs);

    fetch(url, options)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// ===========================
// MAIN API WRAPPER
// ===========================
export async function api(
  path,
  options = {},
  { useLock = true, cooldown = 0, timeoutMs = 10000 } = {}
) {
  // ----- Anti-spam: local cooldown, NOT global -----
  if (globalCooldown > 0) {
    throw new Error("Please wait before trying again.");
  }

  // Optional request lock (prevents double-submit spam)
  if (useLock && globalRequestLock) {
    throw new Error("Please wait before trying again.");
  }

  // Lock all client requests unless disabled
  if (useLock) globalRequestLock = true;

  try {
    const method = String(options.method || "GET").toUpperCase();
    const hasBody = options.body !== undefined && options.body !== null;
    const shouldSetJsonContentType = hasBody && method !== "GET" && method !== "HEAD";
    const headers = {
      ...(shouldSetJsonContentType ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    };

    const response = await timeoutFetch(
      `${API_BASE_URL}${path}`,
      {
        credentials: "include",
        headers,
        ...options,
      },
      timeoutMs
    );

    const data = await response.json().catch(() => null);

    // Start cooldown AFTER the request returns
    if (cooldown > 0) {
      if (cooldownTimer) clearInterval(cooldownTimer);

      globalCooldown = cooldown;

      cooldownTimer = setInterval(() => {
        globalCooldown -= 1;

        if (globalCooldown <= 0) {
          globalCooldown = 0;
          clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
      }, 1000);
    }

    if (!response.ok) {
      throw new Error(data?.error || "Request failed");
    }

    return data;
  } catch (err) {
    throw err;
  } finally {
    // Always unlock after response, success or failure
    if (useLock) globalRequestLock = false;
  }
}
