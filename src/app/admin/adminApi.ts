// Client helpers for the Owner Control Panel. They only call /api/admin/*, which the
// server protects with the owner session cookie; nothing secret lives here.
export async function call(path: string, init?: RequestInit) {
  const res = await fetch("/api" + path, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Error"), { status: res.status });
  return data;
}

import { TIERS as TIER_IDS, TIER_LIMIT, TIER_NAME } from "@/lib/tiers";
import type { Tier } from "@/lib/types";

/** The tiers with their limits per subject, per school year (from src/lib/tiers.ts). */
export const TIERS = TIER_IDS.map((id) => ({ id, name: TIER_NAME[id], limit: TIER_LIMIT[id] }));
export type TierId = Tier;
export const tierName = (t: string) => TIERS.find((x) => x.id === t)?.name ?? t;
