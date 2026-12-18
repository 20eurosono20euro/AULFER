export interface RatingSummary {
  venueId: string;
  average: number | null;
  count: number;
  mine: number | null;
  updatedAt: string | null;
}

export interface ReportItem {
  id: number;
  venueId: string | null;
  venueName: string | null;
  message: string;
  contact: string | null;
  createdAt: string;
  status: "pending" | "accepted" | "rejected";
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const DEVICE_KEY = "fsm.device.v1";

function deviceId(): string {
  try {
    const stored = window.localStorage.getItem(DEVICE_KEY);
    if (stored) return stored;
    const created = (window.crypto && "randomUUID" in window.crypto)
      ? window.crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.localStorage.setItem(DEVICE_KEY, created);
    return created;
  } catch {
    return "anonimo";
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown; token?: string; timeout?: number } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeout ?? 8000);
  const headers: Record<string, string> = { "x-device-id": deviceId() };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.token) headers.authorization = "Bearer " + options.token;
  try {
    const response = await fetch(path, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
      credentials: "same-origin",
    });
    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }
    if (!response.ok) {
      const message = parsed && typeof parsed === "object" && "error" in parsed && typeof (parsed as { error: unknown }).error === "string"
        ? String((parsed as { error: string }).error)
        : "Richiesta non riuscita (" + response.status + ")";
      throw new ApiError(message, response.status);
    }
    return parsed as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") throw new ApiError("Il servizio non ha risposto in tempo.", 0);
    throw new ApiError("Connessione non disponibile.", 0);
  } finally {
    window.clearTimeout(timer);
  }
}

export function fetchRating(venueId: string): Promise<RatingSummary> {
  return request<RatingSummary>("/api/ratings/" + encodeURIComponent(venueId));
}

export function sendRating(venueId: string, score: number): Promise<RatingSummary> {
  return request<RatingSummary>("/api/ratings", { method: "POST", body: { venueId, score } });
}

export function sendReport(payload: { venueId?: string | null; message: string; contact?: string | null; turnstileToken?: string }): Promise<{ ok: boolean; message: string }> {
  return request<{ ok: boolean; message: string }>("/api/reports", { method: "POST", body: payload });
}

export function adminSession(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/admin/session", { method: "POST", token });
}

export function adminReports(token: string): Promise<{ items: ReportItem[] }> {
  return request<{ items: ReportItem[] }>("/api/admin/reports", { token });
}

export function adminModerate(token: string, id: number, status: "accepted" | "rejected"): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/admin/reports/" + id, { method: "POST", token, body: { status } });
}
