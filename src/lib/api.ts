function readPublicEnv(name: string): string {
  if (typeof process !== "undefined" && process.env?.[name]) return String(process.env[name]);
  try {
    // Vite / browser-demo fallback
    const vite = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
    return vite?.[name.replace("NEXT_PUBLIC_", "VITE_")] ?? vite?.[name] ?? "";
  } catch {
    return "";
  }
}

const RAW_BASE = (readPublicEnv("NEXT_PUBLIC_API_URL") || readPublicEnv("VITE_API_URL")).replace(/\/$/, "");
const DATA_SOURCE = (readPublicEnv("NEXT_PUBLIC_DATA_SOURCE") || readPublicEnv("VITE_DATA_SOURCE")).toLowerCase();

/** Same-origin `/api` when the UI is served behind nginx, or an absolute API URL for local Vite. */
const API_BASE = RAW_BASE || (DATA_SOURCE === "api" ? "" : "");

export function apiEnabled(): boolean {
  return DATA_SOURCE === "api" || Boolean(RAW_BASE);
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (API_BASE) return `${API_BASE}${normalized}`;
  // Production Docker: browser hits the same host; nginx proxies /api → FastAPI.
  return normalized.startsWith("/api/") || normalized === "/api" ? normalized : `/api${normalized}`;
}

export function wsUrl(token?: string | null): string {
  if (!apiEnabled()) return "";
  const absolute = API_BASE
    ? new URL(API_BASE)
    : new URL(typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1");
  absolute.protocol = absolute.protocol === "https:" ? "wss:" : "ws:";
  absolute.pathname = "/api/ws";
  absolute.search = token ? `?token=${encodeURIComponent(token)}` : "";
  return absolute.toString();
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(apiUrl(path), { ...init, headers });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      detail = typeof body.detail === "string" ? body.detail : detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
