"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { Empty } from "@/components/parent/ui";

function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export default function Reports() {
  const { L } = useLang();
  const [kids, setKids] = useState<any[]>([]);
  const [type, setType] = useState("weekly");
  const [student, setStudent] = useState("");
  const [rep, setRep] = useState<any>(null);
  useEffect(() => { api("/parent/overview").then((o) => setKids(o.children)); }, []);
  useEffect(() => { api(`/parent/reports?type=${type}${student ? `&student=${student}` : ""}`).then(setRep); }, [type, student]);
  const fname = `eduquest-${type}-${new Date().toISOString().slice(0, 10)}`;

  function csv() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + toCsv(rep.rows)], { type: "text/csv;charset=utf-8" }));
    a.download = fname + ".csv";
    a.click();
  }
  async function pdf() {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16); doc.text(`EduQuest Malaysia — ${rep.title}`, 14, 16);
    doc.setFontSize(9); doc.text(`Generated ${new Date().toLocaleString("en-MY")}${student ? ` · ${kids.find((k) => k.id === student)?.fullName}` : ""}`, 14, 22);
    const cols = rep.rows.length ? Object.keys(rep.rows[0]) : [];
    autoTable(doc, { startY: 27, head: [cols], body: rep.rows.map((r: any) => cols.map((c) => String(r[c] ?? ""))), styles: { fontSize: 8 }, headStyles: { fillColor: [79, 70, 229] } });
    doc.save(fname + ".pdf");
  }
  const cols = rep?.rows.length ? Object.keys(rep.rows[0]) : [];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{L("Laporan", "Reports")}</h1>
      <div className="p-card flex flex-wrap items-end gap-2">
        <label className="text-sm font-semibold">{L("Jenis laporan", "Report type")}
          <select className="p-input mt-1" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="daily">{L("Kemajuan harian (hari ini)", "Daily progress (today)")}</option>
            <option value="weekly">{L("Kemajuan mingguan", "Weekly progress")}</option>
            <option value="monthly">{L("Kemajuan bulanan", "Monthly progress")}</option>
            <option value="exams">{L("Laporan peperiksaan", "Examination report")}</option>
            <option value="subjects">{L("Prestasi subjek", "Subject performance")}</option>
          </select>
        </label>
        <label className="text-sm font-semibold">{L("Anak", "Child")}
          <select className="p-input mt-1" value={student} onChange={(e) => setStudent(e.target.value)}><option value="">{L("Semua", "All")}</option>{kids.map((k) => <option key={k.id} value={k.id}>{k.fullName}</option>)}</select>
        </label>
        <div className="ml-auto flex gap-2">
          <button className="p-btn-ghost" disabled={!rep?.rows.length} onClick={csv}>⬇ CSV</button>
          <button className="p-btn" disabled={!rep?.rows.length} onClick={pdf}>⬇ PDF</button>
        </div>
      </div>
      <div className="p-card overflow-x-auto">
        <h2 className="mb-2 font-bold">{rep?.title}</h2>
        {!rep ? "…" : rep.rows.length === 0 ? <Empty>{L("Tiada data untuk laporan ini", "No data for this report")}</Empty> : (
          <table className="w-full"><thead><tr>{cols.map((c) => <th key={c} className="p-th">{c}</th>)}</tr></thead>
            <tbody>{rep.rows.map((r: any, i: number) => <tr key={i} className="border-t border-slate-100">{cols.map((c) => <td key={c} className="p-td">{String(r[c] ?? "")}</td>)}</tr>)}</tbody></table>
        )}
      </div>
    </div>
  );
}
