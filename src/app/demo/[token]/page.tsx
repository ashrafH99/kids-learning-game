"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";

/** Private demo link: open a demo child (any school year) or the demo parent dashboard without a password. */
export default function DemoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [religious, setReligious] = useState<"pi" | "pm">("pi");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function open(as: "student" | "parent", year?: number) {
    setBusy(as + (year ?? "")); setErr("");
    try {
      const res = await fetch("/api/auth/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, as, year, religious }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not open the demo");
      router.push(as === "parent" ? "/parent" : "/play");
    } catch (e: any) { setErr(e.message); setBusy(""); }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-white px-6 py-12">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">EduQuest Demo</h1>
        <p className="mt-2 text-slate-600">Open the demo account to check the latest questions and features. No password is needed. The demo family has full (Pro) access, and it is separate from real families.</p>

        <h2 className="mt-8 text-lg font-black text-slate-800">Play as a child</h2>
        <div className="mt-3 inline-flex rounded-full bg-slate-100 p-1 text-sm font-bold" role="group" aria-label="Religious subject">
          <button className={`rounded-full px-4 py-1.5 ${religious === "pi" ? "bg-white shadow" : "text-slate-500"}`} onClick={() => setReligious("pi")}>Pendidikan Islam</button>
          <button className={`rounded-full px-4 py-1.5 ${religious === "pm" ? "bg-white shadow" : "text-slate-500"}`} onClick={() => setReligious("pm")}>Pendidikan Moral</button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((y) => (
            <button key={y} data-testid={`demo-year-${y}`} disabled={!!busy} onClick={() => open("student", y)} className="rounded-2xl bg-indigo-600 px-4 py-5 text-lg font-black text-white shadow hover:bg-indigo-700 disabled:opacity-60">
              {busy === "student" + y ? "Opening…" : `Tahun ${y}`}
            </button>
          ))}
        </div>

        <h2 className="mt-10 text-lg font-black text-slate-800">See the parent dashboard</h2>
        <button data-testid="demo-parent" disabled={!!busy} onClick={() => open("parent")} className="mt-3 w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-4 font-black text-slate-800 hover:border-slate-900 disabled:opacity-60">
          {busy === "parent" ? "Opening…" : "Open demo parent dashboard"}
        </button>

        {err && <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <p className="mt-10 text-xs text-slate-400">Opening the demo logs this browser out of any parent or child account. To come back here, open the demo link again.</p>
      </div>
    </main>
  );
}
