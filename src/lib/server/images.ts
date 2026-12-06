import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DATA_PATH, newId, sqlHandle, touchQuestions } from "./db";
import { HttpError } from "./auth";
import { BAD_LANGUAGE_MESSAGE, findBadWord } from "../badwords";
import type { DB } from "../types";

/**
 * SUPER ADMIN PICTURE LIBRARY
 * Pictures for questions (a question picture, or a picture on each answer option).
 *  - Postgres mode: table eduquest_images (bytes in a bytea column).
 *  - Local mode: files in <data dir>/images plus images.json with the details.
 * The admin page shrinks a picture in the browser before uploading (at most 1024 px, WebP or
 * JPEG); the server checks the real file type from its first bytes, the size and the
 * dimensions, and accepts only PNG, JPEG and WebP. SVG is refused (it can carry scripts).
 * Only the Super Admin can upload, replace or remove pictures (routes call requireAdmin);
 * anyone can view a picture by id, as children's questions show them.
 */
export type ImageMeta = { id: string; mime: string; width: number; height: number; name: string; alt: string; size: number; version: number; createdAt: string; updatedAt: string };

export const MAX_IMAGE_BYTES = 700 * 1024;
const MAX_DIM = 2048;
const ID_RE = /^img_[a-z0-9]{8,32}$/;
const LOCAL_DIR = path.join(DATA_PATH, "images");
const LOCAL_META = path.join(LOCAL_DIR, "images.json");

/** Real type and size of an image, read from its bytes. */
export function sniffImage(b: Buffer): { mime: string; width: number; height: number } | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a)
    return { mime: "image/png", width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = b.readUInt16BE(i + 2);
      // SOF0..SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the dimensions.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { mime: "image/jpeg", height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
    return null;
  }
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return { mime: "image/webp", width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === "VP8 ") return { mime: "image/webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") { const v = b.readUInt32LE(21); return { mime: "image/webp", width: 1 + (v & 0x3fff), height: 1 + ((v >> 14) & 0x3fff) }; }
  }
  return null;
}

function decode(body: any): { bytes: Buffer; mime: string; width: number; height: number } {
  const raw = String(body?.data || "");
  const b64 = raw.replace(/^data:[^;,]+;base64,/, "");
  if (!b64 || !/^[A-Za-z0-9+/=\s]+$/.test(b64)) throw new HttpError(400, "Choose a picture to upload");
  const bytes = Buffer.from(b64, "base64");
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, `Picture is too large (${Math.round(bytes.length / 1024)} KB). The limit is ${MAX_IMAGE_BYTES / 1024} KB.`);
  const info = sniffImage(bytes);
  if (!info) throw new HttpError(400, "Only PNG, JPEG and WebP pictures can be uploaded");
  if (!info.width || !info.height || info.width > MAX_DIM || info.height > MAX_DIM) throw new HttpError(400, `Picture must be at most ${MAX_DIM}×${MAX_DIM} pixels`);
  return { bytes, ...info };
}
const clean = (s: unknown, max: number) => {
  const v = String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  if (findBadWord(v)) throw new HttpError(400, BAD_LANGUAGE_MESSAGE, "bad_language");
  return v;
};

function localMeta(): ImageMeta[] {
  try { return JSON.parse(fs.readFileSync(LOCAL_META, "utf8")); } catch { return []; }
}
function saveLocalMeta(list: ImageMeta[]) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  const tmp = LOCAL_META + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(list));
  fs.renameSync(tmp, LOCAL_META);
}
const rowMeta = (r: any): ImageMeta => ({ id: r.id, mime: r.mime, width: r.width, height: r.height, name: r.name, alt: r.alt, size: r.size, version: r.version, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString() });

export async function listImages(): Promise<ImageMeta[]> {
  const sql = await sqlHandle();
  if (!sql) return localMeta().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const rows = await sql`select id, mime, width, height, name, alt, size, version, created_at, updated_at from eduquest_images order by updated_at desc`;
  return rows.map(rowMeta);
}

export async function imageExists(id: string): Promise<boolean> {
  if (!ID_RE.test(id)) return false;
  const sql = await sqlHandle();
  if (!sql) return localMeta().some((m) => m.id === id);
  return (await sql`select 1 from eduquest_images where id = ${id}`).length > 0;
}

/** Upload a new picture, or replace the picture of an existing id (questions using it update at once). */
export async function saveImage(body: any, replaceId?: string): Promise<ImageMeta> {
  const img = decode(body);
  const now = new Date().toISOString();
  const sql = await sqlHandle();
  if (replaceId !== undefined && !ID_RE.test(replaceId)) throw new HttpError(404, "Picture not found");
  if (!sql) {
    const list = localMeta();
    const old = replaceId ? list.find((m) => m.id === replaceId) : undefined;
    if (replaceId && !old) throw new HttpError(404, "Picture not found");
    const meta: ImageMeta = {
      id: old?.id ?? newId("img_"), mime: img.mime, width: img.width, height: img.height, size: img.bytes.length,
      name: clean(body.name ?? old?.name, 80), alt: clean(body.alt ?? old?.alt, 150),
      version: (old?.version ?? 0) + 1, createdAt: old?.createdAt ?? now, updatedAt: now,
    };
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOCAL_DIR, meta.id + ".bin"), img.bytes);
    saveLocalMeta([...list.filter((m) => m.id !== meta.id), meta]);
    return meta;
  }
  if (replaceId) {
    const rows = await sql`update eduquest_images set mime = ${img.mime}, bytes = ${img.bytes}, width = ${img.width}, height = ${img.height}, size = ${img.bytes.length},
        name = coalesce(${body.name === undefined ? null : clean(body.name, 80)}, name), alt = coalesce(${body.alt === undefined ? null : clean(body.alt, 150)}, alt),
        version = version + 1, updated_at = now() where id = ${replaceId}
      returning id, mime, width, height, name, alt, size, version, created_at, updated_at`;
    if (!rows.length) throw new HttpError(404, "Picture not found");
    return rowMeta(rows[0]);
  }
  const id = newId("img_");
  const rows = await sql`insert into eduquest_images (id, mime, bytes, width, height, name, alt, size)
      values (${id}, ${img.mime}, ${img.bytes}, ${img.width}, ${img.height}, ${clean(body.name, 80)}, ${clean(body.alt, 150)}, ${img.bytes.length})
      returning id, mime, width, height, name, alt, size, version, created_at, updated_at`;
  return rowMeta(rows[0]);
}

export async function updateImageDetails(id: string, body: any): Promise<ImageMeta> {
  if (!ID_RE.test(id)) throw new HttpError(404, "Picture not found");
  const sql = await sqlHandle();
  if (!sql) {
    const list = localMeta(), m = list.find((x) => x.id === id);
    if (!m) throw new HttpError(404, "Picture not found");
    if (body.name !== undefined) m.name = clean(body.name, 80);
    if (body.alt !== undefined) m.alt = clean(body.alt, 150);
    saveLocalMeta(list);
    return m;
  }
  const rows = await sql`update eduquest_images set name = coalesce(${body.name === undefined ? null : clean(body.name, 80)}, name),
      alt = coalesce(${body.alt === undefined ? null : clean(body.alt, 150)}, alt), updated_at = now() where id = ${id}
    returning id, mime, width, height, name, alt, size, version, created_at, updated_at`;
  if (!rows.length) throw new HttpError(404, "Picture not found");
  return rowMeta(rows[0]);
}

/** Questions that show a picture (as the question picture or on an option). */
export function imageUsage(db: DB, id: string) {
  return db.questions.filter((q) => q.extra?.image === id || q.extra?.optImg?.includes(id));
}

/** Take a picture off every question that uses it (run inside tx()). Returns how many changed. */
export function stripImage(db: DB, id: string): number {
  let changed = 0;
  db.questions = db.questions.map((q) => {
    const x = q.extra;
    if (!x || (x.image !== id && !x.optImg?.includes(id))) return q;
    changed++;
    const next = { ...x };
    if (next.image === id) { delete next.image; delete next.imageAlt; }
    if (next.optImg) { next.optImg = next.optImg.map((s) => (s === id ? null : s)); if (next.optImg.every((s) => !s)) delete next.optImg; }
    return { ...q, extra: next, updatedAt: new Date().toISOString() };
  });
  if (changed) touchQuestions(db);
  return changed;
}

/** Delete a picture's bytes and details. */
export async function removeImage(id: string): Promise<void> {
  if (!(await imageExists(id))) throw new HttpError(404, "Picture not found");
  const sql = await sqlHandle();
  if (!sql) {
    saveLocalMeta(localMeta().filter((m) => m.id !== id));
    fs.rmSync(path.join(LOCAL_DIR, id + ".bin"), { force: true });
  } else await sql`delete from eduquest_images where id = ${id}`;
}

/** Bytes of a picture for GET /api/img/:id (public: children's questions show it). */
export async function readImage(id: string): Promise<{ mime: string; bytes: Buffer; version: number } | null> {
  if (!ID_RE.test(id)) return null;
  const sql = await sqlHandle();
  if (!sql) {
    const m = localMeta().find((x) => x.id === id);
    if (!m) return null;
    try { return { mime: m.mime, bytes: fs.readFileSync(path.join(LOCAL_DIR, id + ".bin")), version: m.version }; } catch { return null; }
  }
  const rows = await sql`select mime, bytes, version from eduquest_images where id = ${id}`;
  return rows.length ? { mime: rows[0].mime, bytes: Buffer.from(rows[0].bytes), version: rows[0].version } : null;
}
