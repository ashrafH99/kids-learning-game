"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { sfx } from "@/lib/client/sound";

type Fam = { username: string; name: string; avatar: any; year: number };

export default function StudentLogin() {
  const { L } = useLang();
  const router = useRouter();
  const [family, setFamily] = useState<Fam[]>([]);
  const [username, setUsername] = useState("");
  const [chosen, setChosen] = useState<Fam | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  useEffect(() => { api("/auth/family").then((r) => setFamily(r.students)); }, []);

  async function tryLogin(p: string) {
    const u = chosen?.username || username;
    try {
      await api("/auth/student", { body: { username: u, pin: p } });
      sfx.correct();
      router.replace("/play");
    } catch (e: any) {
      sfx.wrong();
      setErr(e.status === 429 ? e.message : L("Nama pengguna atau PIN salah. Cuba lagi!", "Wrong username or PIN. Try again!"));
      setShake(true); setTimeout(() => setShake(false), 450);
      setPin("");
    }
  }
  function press(d: string) {
    sfx.click();
    setErr("");
    if (d === "⌫") return setPin((p) => p.slice(0, -1));
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) tryLogin(next);
  }
  const ready = !!chosen || username.trim().length >= 2;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <LangToggle className="absolute right-4 top-4" />
      <div className="card p-6">
        <h1 className="text-center text-3xl font-black">{L("Siapa yang bermain?", "Who's playing?")}</h1>
        {family.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {family.map((s) => (
              <button key={s.username} onClick={() => { setChosen(s); setPin(""); setErr(""); }}
                className={`flex w-28 flex-col items-center rounded-3xl border-4 p-2 transition ${chosen?.username === s.username ? "border-violet-500 bg-violet-50" : "border-transparent bg-indigo-50 hover:border-violet-200"}`}>
                <Avatar config={s.avatar} size={70} />
                <span className="font-black">{s.name}</span>
                <span className="text-xs font-bold text-slate-500">{L("Tahun", "Year")} {s.year}</span>
              </button>
            ))}
          </div>
        )}
        {!chosen && (
          <div className="mt-4">
            <label className="mb-1 block text-sm font-bold text-slate-500">{family.length ? L("atau taip nama pengguna", "or type your username") : L("Nama pengguna", "Username")}</label>
            <input className="input text-center" value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" placeholder="contoh: aina" />
          </div>
        )}
        {ready && (
          <div className={`mt-5 ${shake ? "animate-shake" : ""}`}>
            <p className="text-center font-bold text-slate-600">{L("Masukkan PIN rahsia kamu", "Enter your secret PIN")}</p>
            <div className="my-3 flex justify-center gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`h-5 w-5 rounded-full ${i < pin.length ? "bg-violet-600" : "bg-indigo-100"}`} />
              ))}
            </div>
            <div className="mx-auto grid max-w-[260px] grid-cols-3 gap-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d, i) =>
                d ? <button key={i} onClick={() => press(d)} className="btn-ghost h-16 text-2xl" aria-label={d === "⌫" ? "delete" : d}>{d}</button> : <div key={i} />,
              )}
            </div>
          </div>
        )}
        {err && <p className="mt-4 rounded-xl bg-rose-100 p-3 text-center font-bold text-rose-700">{err}</p>}
        <p className="mt-4 rounded-xl bg-indigo-50 p-3 text-center text-sm text-slate-600">
          🙋 {L("Belum ada akaun? Minta ibu bapa kamu daftarkan kamu: Panel Ibu Bapa → ", "No account yet? Ask your parent to create one: Parent panel → ")}<b>{L("Tambah anak", "Add child")}</b>.
        </p>
        <Link href="/" className="mt-4 block text-center text-sm font-bold text-violet-600">← {L("Kembali", "Back")}</Link>
      </div>
    </main>
  );
}
