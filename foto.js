/* Foto diperkecil, disimpan dulu di HP, lalu dikirim ke Google Drive saat ada sinyal. */
import { FOTO_URL } from "./config.js";

let buka;
function idb() {
  return buka ||= new Promise((ya, tidak) => {
    const r = indexedDB.open("gusit-foto", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("foto", { keyPath: "pid" });
    r.onsuccess = () => ya(r.result);
    r.onerror = () => tidak(r.error);
  });
}
async function toko(mode, kerja) {
  const t = (await idb()).transaction("foto", mode);
  const q = kerja(t.objectStore("foto"));
  return new Promise((ya, tidak) => { t.oncomplete = () => ya(q.result); t.onerror = t.onabort = () => tidak(t.error); });
}

export async function kecilkan(berkas) {
  let g;
  try { g = await createImageBitmap(berkas, { imageOrientation: "from-image" }); }
  catch { throw new Error("Foto ini tidak bisa dibaca. Pakai JPG atau PNG."); }
  const s = Math.min(1, 1280 / Math.max(g.width, g.height));
  const c = document.createElement("canvas");
  c.width = Math.round(g.width * s); c.height = Math.round(g.height * s);
  c.getContext("2d").drawImage(g, 0, 0, c.width, c.height);
  g.close();
  const blob = await new Promise(ya => c.toBlob(ya, "image/jpeg", 0.72));
  if (!blob) throw new Error("Foto gagal diproses. Coba ambil ulang.");
  return blob;
}

export async function antrekan(temuanId, kolom, blobs) {
  const pids = [];
  for (const blob of blobs) {
    const pid = crypto.randomUUID();
    await toko("readwrite", s => s.put({ pid, temuanId, kolom, blob }));
    pids.push(pid);
  }
  return pids;
}
export async function batalAntre(pids) { for (const p of pids) await toko("readwrite", s => s.delete(p)); }

const alamat = new Map();
/** Foto yang masih tersimpan di perangkat ini untuk satu temuan. */
export async function fotoLokal(temuanId) {
  const semua = await toko("readonly", s => s.getAll());
  return semua.filter(f => f.temuanId === temuanId).map(f => {
    if (!alamat.has(f.pid)) alamat.set(f.pid, URL.createObjectURL(f.blob));
    return { kolom: f.kolom, src: alamat.get(f.pid) };
  });
}
export const jumlahAntre = async () => (await toko("readonly", s => s.count()));

const keDataUrl = blob => new Promise((ya, tidak) => {
  const r = new FileReader(); r.onload = () => ya(r.result); r.onerror = () => tidak(r.error); r.readAsDataURL(blob);
});
const batasWaktu = (p, ms) => Promise.race([p, new Promise((_, t) => setTimeout(() => t(new Error("Waktu habis")), ms))]);

let sibuk = false;
/** Mengirim semua foto yang tertunda. Aman dipanggil berulang: pid yang sama tidak membuat file ganda di Drive. */
export async function kirimAntrean(db) {
  if (db.mode === "coba" || !FOTO_URL || sibuk || !navigator.onLine) return "";
  sibuk = true;
  let galat = "";
  try {
    for (const f of await toko("readonly", s => s.getAll())) {
      try {
        const r = await batasWaktu(fetch(FOTO_URL, {
          method: "POST", /* tanpa header khusus, supaya Apps Script tidak menolak permintaan lintas situs */
          body: JSON.stringify({ aksi: "foto", token: await db.token(), temuanId: f.temuanId, jenis: f.kolom, pid: f.pid, dataUrl: await keDataUrl(f.blob) })
        }), 60000);
        const j = await r.json();
        if (!j.ok) throw new Error(j.pesan || "Foto ditolak");
        await batasWaktu(db.tambahFoto(f.temuanId, f.kolom, j.fileId), 20000);
        await toko("readwrite", s => s.delete(f.pid));
      } catch (e) {
        /* temuannya tidak pernah masuk ke database, jadi fotonya tidak punya tujuan */
        if (e.code === "not-found") await batalAntre([f.pid]);
        else galat = e.message;
      }
    }
  } finally { sibuk = false; }
  return galat;
}

export const srcDrive = id => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1200`;
export const srcDriveCadangan = id => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1200`;
