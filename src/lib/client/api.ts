export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message); }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch("/api" + path, {
    method: opts.method || (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      const p = window.location.pathname;
      if (p.startsWith("/play")) window.location.href = "/student/login";
      else if (p.startsWith("/parent")) window.location.href = "/parent/login";
    }
    if (data.code === "must_change_password" && typeof window !== "undefined" && window.location.pathname !== "/parent/change-password") window.location.href = "/parent/change-password";
    throw new ApiError(res.status, data.error || "Error", data.code);
  }
  return data as T;
}
