"use client";
import { use, useEffect, useState } from "react";
import { type ApiError, api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";
import SignupForm from "@/components/parent/SignupForm";
import Loading from "@/components/Loading";

/** Parent sign-up through a registration link made by the Super Admin. */
export default function RegisterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { L } = useLang();
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState<ApiError | null>(null);
  useEffect(() => {
    api("/auth/registration-link/check", { body: { token } }).then(() => setOpen(true)).catch(setRefused);
  }, [token]);

  if (!refused) return open ? <SignupForm registrationToken={token} onLinkRefused={setRefused} /> : <Loading />;

  const [title, text] =
    refused.code === "registration_link_full"
      ? [L("Pautan Pendaftaran Tamat", "Registration Link Expired"), L("Pautan pendaftaran ini telah mencapai kapasiti maksimum 100 pengguna. Sila hubungi pentadbir untuk pautan pendaftaran baharu.", refused.message)]
      : refused.code === "registration_link_invalid"
        ? [L("Pautan Pendaftaran Tidak Sah", "Registration Link Not Valid"), L("Pautan pendaftaran ini tidak sah. Sila hubungi pentadbir untuk pautan pendaftaran baharu.", refused.message)]
        : [L("Ralat", "Something went wrong"), refused.message];
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <div className="card space-y-4 p-6 text-center" role="alert" data-testid="registration-refused">
        <div className="text-5xl">⌛</div>
        <h1 className="text-2xl font-black">{title}</h1>
        <p className="text-slate-600">{text}</p>
      </div>
    </main>
  );
}
