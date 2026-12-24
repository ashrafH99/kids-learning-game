"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { defaultLook } from "@/lib/looks";

export default function Home() {
  const { L } = useLang();
  const router = useRouter();
  const [status, setStatus] = useState<any>(null);
  useEffect(() => {
    api("/auth/status").then((s) => {
      setStatus(s);
      if (s.auth?.role === "student") router.replace("/play");
      else if (s.auth?.role === "parent") router.replace("/parent");
      // Device already linked to a family with children: go straight to "Who's playing?"
      else api("/auth/family").then((f) => { if (f.students?.length) router.replace("/student/login"); }).catch(() => {});
    }).catch((e) => setStatus({ error: e.message }));
  }, [router]);

  return (
    <main className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <div className="text-center">
        <div className="text-sm font-black uppercase tracking-[0.3em] text-violet-500">🇲🇾 KSSR Tahun 1–6</div>
        <h1 className="mt-2 text-5xl font-black tracking-tight text-indigo-950 sm:text-6xl">
          Edu<span className="text-violet-600">Quest</span> <span className="text-amber-500">Malaysia</span>
        </h1>
        <p className="mt-3 text-xl font-bold text-indigo-800">{L("Belajar, Main, Kumpul Syiling & Naik Tahap!", "Learn, Play, Earn & Level Up!")}</p>
      </div>
      <div className="my-8 flex items-end gap-2">
        <Avatar config={defaultLook(0)} size={110} animate />
        <Avatar config={{ ...defaultLook(1), base: "cat", hat: "hat_cap" }} size={130} animate />
        <Avatar config={{ ...defaultLook(2), base: "robot", hair: null, accessory: "acc_cape" }} size={110} animate />
      </div>
      {status?.error && <p className="mb-4 w-full max-w-2xl rounded-2xl bg-rose-100 p-4 text-center font-bold text-rose-700">⚠️ {status.error}</p>}
      <Link href="/setup" className="mb-4 w-full max-w-2xl rounded-3xl bg-gradient-to-r from-emerald-500 to-teal-500 p-5 text-center text-white shadow-lg transition hover:-translate-y-1">
        <div className="text-2xl font-black">✨ {L("Ibu bapa baharu? Daftar percuma", "New parent? Sign up free")}</div>
        <div className="text-sm font-bold opacity-90">{L("Daftar → tambah anak → setiap anak log masuk dengan PIN sendiri", "Sign up → add your children → each child logs in with their own PIN")}</div>
      </Link>
      <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
        <Link href="/student/login" className="card group flex flex-col items-center p-6 text-center transition hover:-translate-y-1">
          <div className="text-6xl transition group-hover:scale-110">🎒</div>
          <div className="mt-2 text-2xl font-black">{L("Saya Pelajar", "I'm a Student")}</div>
          <div className="text-slate-500">{L("Pilih profil & masukkan PIN", "Pick your profile & enter your PIN")}</div>
        </Link>
        <Link href="/parent/login" className="card group flex flex-col items-center p-6 text-center transition hover:-translate-y-1">
          <div className="text-6xl transition group-hover:scale-110">👨‍👩‍👧</div>
          <div className="mt-2 text-2xl font-black">{L("Ibu Bapa", "Parent")}</div>
          <div className="text-slate-500">{L("Log masuk & pantau kemajuan anak-anak", "Log in & monitor your children's progress")}</div>
        </Link>
      </div>
      {status && status.storage === "local" && (
        <p className="mt-8 max-w-xl text-center text-xs text-indigo-900/60">
          {L("Mod tempatan: data disimpan dengan selamat pada pelayan keluarga anda (fail pangkalan data tempatan). Tiada iklan, tiada pembelian sebenar.", "Local mode: data is stored on your family server (local database file). No ads, no real-money purchases.")}
        </p>
      )}
    </main>
  );
}
