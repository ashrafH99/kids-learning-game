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
    });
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
        <Avatar config={{ ...defaultLook(2), base: "robot", accessory: "acc_cape" }} size={110} animate />
      </div>
      {status?.needsSetup && (
        <Link href="/setup" className="mb-4 w-full max-w-2xl rounded-3xl bg-gradient-to-r from-emerald-500 to-teal-500 p-5 text-center text-white shadow-lg transition hover:-translate-y-1">
          <div className="text-2xl font-black">✨ {L("Mula di sini: Daftar akaun ibu bapa", "Start here: Parent sign up")}</div>
          <div className="text-sm font-bold opacity-90">{L("Kemudian tambah akaun anak-anak anda", "Then add your children's accounts")}</div>
        </Link>
      )}
      <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
        <Link href="/student/login" className="card group flex flex-col items-center p-6 text-center transition hover:-translate-y-1">
          <div className="text-6xl transition group-hover:scale-110">🎒</div>
          <div className="mt-2 text-2xl font-black">{L("Saya Pelajar", "I'm a Student")}</div>
          <div className="text-slate-500">{L("Log masuk dengan PIN 4 digit", "Log in with your 4-digit PIN")}</div>
        </Link>
        <Link href="/parent/login" className="card group flex flex-col items-center p-6 text-center transition hover:-translate-y-1">
          <div className="text-6xl transition group-hover:scale-110">👨‍👩‍👧</div>
          <div className="mt-2 text-2xl font-black">{L("Ibu Bapa", "Parent")}</div>
          <div className="text-slate-500">{L("Pantau kemajuan anak-anak", "Monitor your children's progress")}</div>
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
