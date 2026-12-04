import type { Tier } from "./types";

/**
 * Question Bank tiers. Each limit is PER SUBJECT, PER SCHOOL YEAR, and each tier
 * includes the tiers below it: a Pro bank holds the 50 Normal questions, the 150
 * extra Premium questions and 300 more, 500 in all.
 * This file is the single place to change a limit (server, admin screens and the
 * seed top-up all read it).
 */
export const TIERS: Tier[] = ["normal", "premium", "pro"];
export const TIER_LIMIT: Record<Tier, number> = { normal: 50, premium: 200, pro: 500 };
export const TIER_NAME: Record<Tier, string> = { normal: "Normal", premium: "Premium", pro: "Pro" };
export const tierRank = (t: Tier | undefined | null) => TIERS.indexOf(t || "normal");
export const isTier = (t: unknown): t is Tier => TIERS.includes(t as Tier);
