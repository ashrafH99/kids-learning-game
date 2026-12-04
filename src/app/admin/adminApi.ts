// Client helpers for the Owner Control Panel. They only call /api/admin/*, which the
// server protects with the owner session cookie; nothing secret lives here.
export async function call(path: string, init?: RequestInit) {
  const res = await fetch("/api" + path, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Error"), { status: res.status });
  return data;
}

export const TIERS = [
  { id: "normal", name: "Normal", limit: 50 },
  { id: "premium", name: "Premium", limit: 200 },
  { id: "pro", name: "Pro", limit: 1000 },
] as const;
export type TierId = (typeof TIERS)[number]["id"];
export const tierName = (t: string) => TIERS.find((x) => x.id === t)?.name ?? t;
