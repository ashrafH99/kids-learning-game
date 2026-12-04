"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Counts each browser once as a unique website visitor (server keeps an anonymous id; no IP stored). */
export default function VisitTracker() {
  const path = usePathname();
  useEffect(() => {
    if (path?.startsWith("/admin")) return;
    try { if (sessionStorage.getItem("eq_visit")) return; sessionStorage.setItem("eq_visit", "1"); } catch { /* private mode */ }
    fetch("/api/track/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
  }, [path]);
  return null;
}
