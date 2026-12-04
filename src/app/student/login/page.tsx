"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { sfx } from "@/lib/client/sound";

type Kid = { id: string; name: string; avatar: any; year: number };
const CARD = [
  "from-sky-400 to-indigo-500", "from-pink-400 to-rose-500", "from-amber-400 to-orange-500",
  "from-emerald-400 to-teal-500", "from-violet-400 to-fuchsia-500", "from-lime-400 to-green-500",
];

export default function StudentLogin() {
  const { L } = useLang();
  const router = useRouter();
  const [fam, setFam] = useState<{ linked: boolean; students: Kid[] } | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/auth/family").then(setFam).catch(() => setFam({ linked: false, students: [] })); }, []);

  const kid = chosen !== null && fam ? fam.students[chosen] : null;

  async function tryLogin(p: string) {
    if (!kid) return;
    setBusy(true);
    try {
      await api("/auth/student", { body: { studentId: kid.id, pin: p } });
      sfx.correct();
      router.replace("/play");
    } catch (e: any) {
      sfx.wrong();
      setErr(e.status === 429 ? L("Terlalu banyak cubaan. Tunggu 5 minit, kemudian cuba lagi.", "Too many tries. Wait 5 minutes, then try again.") : L("Alamak, PIN salah! Cuba lagi 🙂", "Oops, wrong PIN! Try again 🙂"));
      setShake(true); setTimeout(() => setShake(false), 450);
      setPin("");
    } finally { setBusy(false); }
  }
  function press(d: string) {
    if (busy) return;
    sfx.click();
    setErr("");
    if (d === "⌫") return setPin((p) => p.slice(0, -1));
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) tryLogin(next);
  }
  // Physical keyboard support on desktops
  useEffect(() => {
    if (!kid) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
      else if (e.key === "Escape") { setChosen(null); setPin(""); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function unlink() {
    if (!confirm(L("Nyahpaut peranti ini? Profil anak tidak akan dipaparkan di sini sehingga ibu bapa log masuk semula.", "Unlink this device? Children's profiles won't show here until a parent logs in again."))) return;
    await api("/auth/forget-device", { method: "POST" });
    setFam({ linked: false, students: [] }); setChosen(null);
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4 flex gap-2">
        <Link href="/parent/login" className="chip bg-white/90 shadow">👨‍👩‍👧 {L("Ibu bapa", "Parents")}</Link>
        <LangToggle />
      </div>

      {!fam ? (
        <div className="text-2xl font-black text-indigo-900/60">…</div>
      ) : !kid ? (
        <>
          <h1 className="text-center text-4xl font-black text-indigo-950 sm:text-5xl">{L("Siapa yang bermain?", "Who's playing?")}</h1>
          <p className="mt-2 text-center text-lg font-bold text-indigo-800/70">{L("Pilih profil kamu", "Tap your profile")}</p>
          {fam.students.length > 0 ? (
            <div className="mt-8 grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {fam.students.map((s, i) => (
                <button key={s.id} onClick={() => { sfx.click(); setChosen(i); setPin(""); setErr(""); }}
                  className={`group flex flex-col items-center rounded-[2rem] bg-gradient-to-br ${CARD[i % CARD.length]} p-4 text-white shadow-xl transition hover:-translate-y-1 hover:scale-[1.03] focus:outline-none focus:ring-8 focus:ring-white/70`}>
                  <div className="rounded-full bg-white/25 p-2 transition group-hover:rotate-3"><Avatar config={s.avatar} size={110} animate /></div>
                  <span className="mt-2 max-w-full truncate text-2xl font-black drop-shadow">{s.name}</span>
                  <span className="mt-1 rounded-full bg-white/25 px-3 py-0.5 text-sm font-black">{L("Tahun", "Standard")} {s.year}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="card mt-8 max-w-md p-6 text-center">
              <div className="text-5xl">{fam.linked ? "🧒" : "🔗"}</div>
              {fam.linked ? (
                <>
                  <h2 className="mt-2 text-xl font-black">{L("Belum ada profil anak", "No child profiles yet")}</h2>
                  <p className="mt-1 text-slate-600">{L("Ibu bapa: log masuk dan tekan “Tambah anak”.", "Parent: log in and press “Add child”.")}</p>
                </>
              ) : (
                <>
                  <h2 className="mt-2 text-xl font-black">{L("Peranti ini belum dipautkan", "This device isn't set up yet")}</h2>
                  <p className="mt-1 text-slate-600">{L("Ibu bapa perlu log masuk sekali pada peranti ini. Selepas itu, profil anak-anak akan muncul di sini.", "A parent needs to log in once on this device. After that, your children's profiles appear here.")}</p>
                </>
              )}
              <Link href="/parent/login" className="btn-primary mt-4 w-full">👨‍👩‍👧 {L("Log masuk ibu bapa", "Parent log in")}</Link>
            </div>
          )}
          {fam.linked && <button onClick={unlink} className="mt-8 text-xs font-bold text-indigo-900/40 hover:text-indigo-900/70">{L("Bukan peranti keluarga anda? Nyahpaut", "Not your family's device? Unlink")}</button>}
        </>
      ) : (
        <div className={`card w-full max-w-sm p-6 text-center ${shake ? "animate-shake" : ""}`}>
          <button onClick={() => { setChosen(null); setPin(""); setErr(""); }} className="absolute -mt-2 text-sm font-bold text-violet-600">← {L("Tukar", "Change")}</button>
          <div className={`mx-auto mt-4 w-fit rounded-full bg-gradient-to-br ${CARD[(chosen ?? 0) % CARD.length]} p-2`}><Avatar config={kid.avatar} size={110} animate /></div>
          <h1 className="mt-2 text-3xl font-black">{L("Hai", "Hi")}, {kid.name}! 👋</h1>
          <p className="font-bold text-slate-500">{L("Masukkan PIN rahsia kamu", "Enter your secret PIN")}</p>
          <div className="my-4 flex justify-center gap-4" aria-label={L("PIN dimasukkan", "PIN entered")}>
            {[0, 1, 2, 3].map((i) => <div key={i} className={`h-6 w-6 rounded-full transition ${i < pin.length ? "scale-110 bg-violet-600" : "bg-indigo-100"}`} />)}
          </div>
          <div className="mx-auto grid max-w-[300px] grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d, i) =>
              d ? (
                <button key={i} onClick={() => press(d)} disabled={busy} aria-label={d === "⌫" ? "delete" : d}
                  className={`h-[4.5rem] rounded-2xl text-3xl font-black shadow-[0_5px_0_#c7d2fe] transition active:translate-y-1 active:shadow-none ${d === "⌫" ? "bg-rose-50 text-rose-500" : "bg-indigo-50 text-indigo-900 hover:bg-indigo-100"}`}>{d}</button>
              ) : <div key={i} />,
            )}
          </div>
          {err && <p className="mt-4 rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
          <p className="mt-4 text-xs font-bold text-slate-400">{L("Lupa PIN? Minta ibu bapa set semula.", "Forgot your PIN? Ask a parent to reset it.")}</p>
        </div>
      )}
    </main>
  );
}
