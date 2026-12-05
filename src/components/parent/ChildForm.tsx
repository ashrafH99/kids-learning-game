"use client";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { BASES, HAIR_COLORS, SKIN_TONES } from "@/lib/shopCatalog";
import { SCHOOL_YEARS } from "@/lib/subjects";
import { Modal } from "./ui";

const HAIRS: [string, string, string][] = [["hair_short", "Pendek", "Short"], ["hair_long", "Panjang", "Long"], ["hair_tudung", "Tudung", "Tudung"]];

function look(a: any) {
  return {
    base: a.base ?? "kid", skin: a.skin ?? 0, hairColor: a.hairColor ?? HAIR_COLORS[0], hair: a.hair ?? "hair_short",
    top: a.top ?? "top_basic", bottom: a.bottom ?? (a.hair === "hair_long" || a.hair === "hair_tudung" ? "bottom_skirt_school" : "bottom_pants"),
    shoes: a.shoes ?? "shoes_basic", hat: a.hat ?? null, glasses: a.glasses ?? null, accessory: a.accessory ?? null, costume: a.costume ?? null,
  };
}

function PinInput({ value, onChange, label, autoFocus }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean }) {
  return (
    <label className="block text-sm font-semibold">{label}
      <input className="p-input mt-1 text-center text-2xl tracking-[0.6em]" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} pattern="\d{4}"
        value={value} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" />
    </label>
  );
}

/** Add a child (no `child`) or edit an existing one. */
export default function ChildForm({ child, onClose, onDone, onRemoved }: { child?: any; onClose: () => void; onDone: () => void; onRemoved?: () => void }) {
  const { L, lang } = useLang();
  const editing = !!child;
  const [name, setName] = useState<string>(child?.fullName ?? "");
  const [year, setYear] = useState<number>(child?.year ?? 1);
  const [relSub, setRelSub] = useState<"pi" | "pm" | null>(child?.religiousSubject ?? null);
  const [avatar, setAvatar] = useState<any>(look(child?.avatar ?? {}));
  const [changePin, setChangePin] = useState(!editing);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [active, setActive] = useState<boolean>(child?.active ?? true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (changePin) {
      if (!/^\d{4}$/.test(pin)) return setErr(L("PIN mesti 4 digit.", "PIN must be 4 digits."));
      if (pin !== pin2) return setErr(L("PIN tidak sepadan. Sila taip semula.", "PINs do not match. Please type them again."));
    }
    if (!relSub) return setErr(L("Sila pilih Pendidikan Islam atau Pendidikan Moral untuk anak ini.", "Please choose Islamic Studies or Moral Education for this child."));
    const av = { base: avatar.base, skin: avatar.skin, hairColor: avatar.hairColor, hair: avatar.hair, bottom: avatar.bottom };
    const body: any = { fullName: name, year, avatar: av, religiousSubject: relSub };
    if (changePin) { body.pin = pin; body.pinConfirm = pin2; }
    if (editing) body.active = active;
    setBusy(true);
    try {
      await api(editing ? `/parent/students/${child.id}` : "/parent/students", { method: editing ? "PATCH" : "POST", body });
      onDone();
    } catch (e: any) {
      setErr(e.code === "pin_taken" ? L("Anak lain dalam keluarga anda sudah menggunakan PIN ini. Sila pilih PIN lain.", "Another child in your family already uses this PIN. Please choose a different PIN.")
        : e.code === "pin_mismatch" ? L("PIN tidak sepadan. Sila taip semula.", "PINs do not match. Please type them again.") : e.message);
    } finally { setBusy(false); }
  }

  async function remove() {
    setErr("");
    try {
      await api(`/parent/students/${child.id}?confirm=${encodeURIComponent(confirmName)}`, { method: "DELETE" });
      onRemoved?.();
    } catch (e: any) { setErr(e.message); }
  }

  const sel = "ring-4 ring-indigo-500";
  return (
    <Modal onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <h3 className="text-lg font-bold">{editing ? L("Kemas kini profil anak", "Edit child profile") : L("Tambah anak", "Add child")}</h3>
        <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
          <div className="flex flex-col items-center rounded-xl bg-gradient-to-b from-indigo-50 to-violet-100 p-3">
            <Avatar config={avatar} size={130} animate />
            <div className="mt-1 text-center text-sm font-bold">{name || L("Nama anak", "Child's name")}</div>
            <div className="text-xs text-slate-500">{L("Tahun", "Standard")} {year}</div>
          </div>
          <div className="space-y-3">
            <label className="block text-sm font-semibold">{L("Nama anak", "Child's name")}
              <input className="p-input mt-1" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder={L("cth. Aina Sofea", "e.g. Aina Sofea")} />
            </label>
            <div>
              <div className="text-sm font-semibold">{L("Tahap sekolah", "School level")}</div>
              <div className="mt-1 grid grid-cols-6 gap-1">
                {SCHOOL_YEARS.map((y) => (
                  <button type="button" key={y} onClick={() => setYear(y)} className={`rounded-lg py-2 text-sm font-bold ${year === y ? "bg-indigo-600 text-white" : "bg-slate-100 hover:bg-slate-200"}`} aria-pressed={year === y}>
                    {lang === "ms" ? `T${y}` : `S${y}`}
                  </button>
                ))}
              </div>
              <div className="mt-1 text-xs text-slate-500">{L(`Tahun ${year} (KSSR)`, `Standard ${year} (KSSR Year ${year})`)}</div>
            </div>
            <div>
              <div className="text-sm font-semibold">{L("Pendidikan Islam / Moral", "Islamic Studies / Moral Education")}</div>
              <div className="mt-1 grid grid-cols-2 gap-1" role="radiogroup" aria-label={L("Pendidikan Islam atau Pendidikan Moral", "Islamic Studies or Moral Education")}>
                {([["pi", "☪️", "Pendidikan Islam", "Islamic Studies"], ["pm", "🤝", "Pendidikan Moral", "Moral Education"]] as const).map(([id, icon, ms, en]) => (
                  <button type="button" key={id} role="radio" aria-checked={relSub === id} data-testid={`relsub-${id}`} onClick={() => { setRelSub(id); setErr(""); }} className={`rounded-lg py-2 text-sm font-bold ${relSub === id ? "bg-indigo-600 text-white" : "bg-slate-100 hover:bg-slate-200"}`}>
                    {icon} {L(ms, en)}
                  </button>
                ))}
              </div>
              <div className="mt-1 text-xs text-slate-500">{L("Cabaran akan menggunakan subjek ini secara automatik. Anda boleh menukarnya di sini bila-bila masa.", "Challenges use this subject automatically. You can change it here at any time.")}</div>
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border p-3">
          <div className="text-sm font-semibold">{L("Pilih avatar", "Choose an avatar")}</div>
          <div className="flex flex-wrap gap-2">
            {BASES.map((b) => (
              <button type="button" key={b.id} onClick={() => setAvatar({ ...avatar, base: b.id })} className={`rounded-xl bg-slate-50 p-1 ${avatar.base === b.id ? sel : ""}`} aria-label={lang === "ms" ? b.ms : b.en} aria-pressed={avatar.base === b.id}>
                <Avatar config={{ ...avatar, base: b.id }} size={56} />
                <div className="text-center text-[11px] font-bold">{lang === "ms" ? b.ms : b.en}</div>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="w-16">{L("Kulit", "Skin")}</span>
            {SKIN_TONES.map((c, i) => <button type="button" key={c} onClick={() => setAvatar({ ...avatar, skin: i })} className={`h-7 w-7 rounded-full border ${avatar.skin === i ? sel : ""}`} style={{ background: c }} aria-label={`skin ${i + 1}`} />)}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="w-16">{L("Rambut", "Hair")}</span>
            {HAIRS.map(([id, ms, en]) => <button type="button" key={id} onClick={() => setAvatar({ ...avatar, hair: id, bottom: id === "hair_short" ? "bottom_pants" : "bottom_skirt_school" })} className={`rounded-lg bg-slate-100 px-2 py-1 ${avatar.hair === id ? sel : ""}`}>{lang === "ms" ? ms : en}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="w-16">{L("Warna", "Colour")}</span>
            {HAIR_COLORS.map((c) => <button type="button" key={c} onClick={() => setAvatar({ ...avatar, hairColor: c })} className={`h-7 w-7 rounded-full border ${avatar.hairColor === c ? sel : ""}`} style={{ background: c }} aria-label={`hair colour ${c}`} />)}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border p-3">
          {editing && (
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={changePin} onChange={(e) => { setChangePin(e.target.checked); setPin(""); setPin2(""); }} /> {L("Tukar / set semula PIN", "Change / reset PIN")}</label>
          )}
          {changePin && (
            <div className="grid gap-3 sm:grid-cols-2">
              <PinInput label={editing ? L("PIN baharu (4 digit)", "New PIN (4 digits)") : L("PIN 4 digit", "4-digit PIN")} value={pin} onChange={(v) => { setPin(v); setErr(""); }} />
              <PinInput label={L("Sahkan PIN", "Confirm PIN")} value={pin2} onChange={(v) => { setPin2(v); setErr(""); }} />
            </div>
          )}
          {changePin && pin.length === 4 && pin2.length === 4 && <p className={`text-sm font-semibold ${pin === pin2 ? "text-emerald-600" : "text-rose-600"}`}>{pin === pin2 ? L("✓ PIN sepadan", "✓ PINs match") : L("✗ PIN tidak sepadan", "✗ PINs do not match")}</p>}
          <p className="text-xs text-slate-500">{L("Setiap anak mesti ada PIN sendiri yang berbeza. PIN disimpan dalam bentuk hash yang selamat.", "Each child needs their own different PIN. PINs are stored securely hashed.")}</p>
        </div>

        {editing && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> {L("Akaun aktif (boleh log masuk)", "Account active (can log in)")}</label>}
        {err && <p className="rounded bg-rose-50 p-2 text-sm font-semibold text-rose-700">{err}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {editing && <button type="button" className="p-btn-ghost mr-auto text-rose-600" onClick={() => setRemoving(true)}>🗑 {L("Buang profil", "Remove profile")}</button>}
          <button type="button" className="p-btn-ghost" onClick={onClose}>{L("Batal", "Cancel")}</button>
          <button className="p-btn" disabled={busy}>{editing ? L("Simpan", "Save") : L("Cipta profil", "Create profile")}</button>
        </div>

        {removing && (
          <div className="space-y-2 rounded-xl border-2 border-rose-200 bg-rose-50 p-3">
            <p className="text-sm font-semibold text-rose-800">{L("Ini akan memadam profil dan SEMUA kemajuan, syiling, keputusan peperiksaan dan pencapaian anak ini secara kekal.", "This permanently deletes this profile and ALL of the child's progress, coins, exam results and achievements.")}</p>
            <label className="block text-sm">{L("Taip nama penuh anak untuk sahkan:", "Type the child's full name to confirm:")} <b>{child.fullName}</b>
              <input className="p-input mt-1" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className="p-btn-ghost" onClick={() => setRemoving(false)}>{L("Batal", "Cancel")}</button>
              <button type="button" className="p-btn !bg-rose-600" disabled={confirmName.trim().toLowerCase() !== child.fullName.trim().toLowerCase()} onClick={remove}>{L("Buang selama-lamanya", "Remove permanently")}</button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
