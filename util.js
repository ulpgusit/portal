/* Fungsi kecil yang dipakai portal dan admin. */
import { PUBLIK_AWAL, ADMINISTRASI_AWAL, LOGO } from "./config.js";
export const $ = (s, el = document) => el.querySelector(s);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const HARI = 864e5;

/** Hanya alamat http/https yang boleh jadi link. */
export function urlAman(u) {
  try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; }
}

/* Aplikasi kita sendiri, pasti bisa tampil di dalam portal. Situs lain bisa saja menolak. */
export const aplikasiKita = u => /^https:\/\/ulpgusit\.github\.io\//.test(urlAman(u)) || (!!urlAman(u) && new URL(urlAman(u)).origin === location.origin);
/** Apakah link dibuka di dalam portal. Pilihan admin didahulukan. Alamat http tidak pernah bisa, karena browser memblokirnya. */
export const bukaDalam = l => aplikasiKita(l.url) ? l.dalam !== false : urlAman(l.url).startsWith("https:") && l.dalam === true;

const TZ = "Asia/Jakarta";
export const hariIni = (ms = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
export const tglPanjang = ms => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(ms);
export const tglJam = ms => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(ms) + " WIB";
export const tglPendek = ms => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(ms);

export const jamDinding = (ms = Date.now()) => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(ms);

export function lama(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return m + " menit";
  if (m < 48 * 60) return Math.round(m / 60) + " jam";
  return Math.round(m / 1440) + " hari";
}

export function idBaru() {
  const a = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", b = crypto.getRandomValues(new Uint8Array(8));
  return "T" + [...b].map(x => a[x % a.length]).join("");
}

let waktuPesan;
export function pesan(teks, salah = false) {
  const el = $("#pesan");
  /* popover menaruh pesan di atas dialog yang sedang terbuka */
  if (el.showPopover) { try { el.hidePopover(); } catch { /* belum terbuka */ } }
  el.textContent = teks; el.classList.toggle("salah", salah);
  if (el.showPopover) el.showPopover();
  clearTimeout(waktuPesan);
  waktuPesan = setTimeout(() => { if (el.hidePopover) { try { el.hidePopover(); } catch { /* sudah tertutup */ } } }, salah ? 7000 : 3500);
}

/** Tanpa sinyal, Firestore menyimpan di HP dan janjinya baru selesai saat terkirim. Jadi jangan ditunggu selamanya. */
export async function tulis(janji, berhasil) {
  const hasil = await Promise.race([
    janji.then(() => "ok", e => e),
    new Promise(ya => setTimeout(() => ya("tunda"), navigator.onLine ? 6000 : 300))
  ]);
  if (hasil === "ok") { pesan(berhasil); return true; }
  if (hasil === "tunda") {
    pesan("Tersimpan di perangkat ini. Dikirim otomatis saat ada sinyal.");
    janji.catch(e => pesan(artiGalat(e), true));
    return true;
  }
  pesan(artiGalat(hasil), true);
  return false;
}
export function artiGalat(e) {
  if (e?.code === "permission-denied") return "Ditolak oleh database. Peran Anda tidak boleh melakukan ini, atau datanya belum lengkap.";
  if (e?.code === "unavailable") return "Database tidak terjangkau. Periksa sinyal.";
  if (e?.code === "resource-exhausted") return "Jatah gratis database hari ini habis. Coba lagi besok.";
  return e?.message || "Terjadi kesalahan.";
}

/* Kartu beranda yang bisa dinyalakan atau dimatikan admin. Tanpa catatan berarti menyala. */
export const KARTU = [
  ["yantek", "Piket Yantek"], ["gangguan", "Operator Dinas Gangguan"], ["siaga", "Piket Siaga"], ["satpam", "Piket Satpam"],
  ["aplikasi", "Daftar Aplikasi"], ["administrasi", "Administrasi Teknik"], ["temuan", "Temuan belum selesai"], ["pengumuman", "Pengumuman"]
];
export const lengkapiPublik = d => ({ administrasi: ADMINISTRASI_AWAL, ...(d || PUBLIK_AWAL) });
/** Link dikelompokkan menurut kategori, urut dari yang pertama muncul. Yang tanpa kategori di akhir. */
export function perKategori(daftar) {
  const m = new Map();
  for (const l of daftar) { const k = l.kat || ""; m.set(k, [...(m.get(k) || []), l]); }
  return [...m].sort((a, b) => !a[0] - !b[0]);
}
/* Logo yang terakhir dibaca dari situs aplikasinya: { alamat link: { src, w } } */
let logoSitus = {};
try { logoSitus = JSON.parse(localStorage.getItem("gusit-logo")) || {}; } catch { /* dibaca ulang dari situsnya */ }
/** Logo aplikasi. Urutannya: yang diisi admin, yang dipakai situsnya sekarang, lalu salinan di assets/logo. */
export function logoLink(l) {
  const u = String(l.url || "").toLowerCase(), bawaan = LOGO.find(([k]) => u.includes(k));
  const salinan = bawaan ? "assets/logo/" + bawaan[1] : "", src = urlAman(l.logo) || logoSitus[l.url]?.src || salinan;
  return src ? { src, salinan } : null;
}
export const gambarLogo = (g, ukuran) => `<img src="${esc(g.src)}" data-salinan="${esc(g.salinan)}" alt="" width="${ukuran}" height="${ukuran}">`;
document.addEventListener("error", e => {
  const im = e.target;
  if (im.tagName !== "IMG" || im.dataset.salinan === undefined) return;
  const s = im.dataset.salinan; delete im.dataset.salinan;
  if (s && im.getAttribute("src") !== s) im.src = s; else im.style.visibility = "hidden";
}, true);
/* Browser hanya mengizinkan portal membaca situs yang satu alamat dengannya (ulpgusit.github.io). */
const situsKita = u => { try { return new URL(u).origin === location.origin; } catch { return false; } };
/** Membaca <head> situs aplikasi, lalu mengembalikan alamat ikonnya. */
async function cariLogo(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("HTTP " + r.status);
  const baca = r.body.getReader(), huruf = new TextDecoder();
  let teks = "";
  while (!/<\/head/i.test(teks) && teks.length < 200000) { const { done, value } = await baca.read(); if (done) break; teks += huruf.decode(value, { stream: true }); }
  baca.cancel().catch(() => {});
  const dok = new DOMParser().parseFromString(teks, "text/html");
  /* ikon untuk layar HP didahulukan: ukurannya besar dan latarnya penuh */
  for (const pilih of ['link[rel~="apple-touch-icon"]', 'link[rel~="icon"][type*="svg"]', 'link[rel~="icon"]']) {
    const href = dok.querySelector(pilih)?.getAttribute("href"), src = href && urlAman(new URL(href, r.url).href);
    if (!src) continue;
    const im = new Image(); im.src = src;
    try { await im.decode(); return src; } catch { /* berkasnya rusak atau tidak ada, coba ikon berikutnya */ }
  }
  return "";
}
let sedangCari = false;
/** Memeriksa logo tiap situs, paling sering sejam sekali. Bila gagal, logo yang terakhir diketahui tetap dipakai. */
export async function perbaruiLogo(daftar, berubah) {
  if (sedangCari || !navigator.onLine) return;
  const perlu = (daftar || []).filter(l => l.tampil !== false && !l.logo && situsKita(l.url) && !(Date.now() - logoSitus[l.url]?.w < 36e5));
  if (!perlu.length) return;
  sedangCari = true;
  let beda = false;
  await Promise.all(perlu.map(async l => {
    try { const src = await cariLogo(l.url); beda ||= src !== (logoSitus[l.url]?.src || ""); logoSitus[l.url] = { src, w: Date.now() }; } catch { /* dicoba lagi nanti */ }
  }));
  sedangCari = false;
  localStorage.setItem("gusit-logo", JSON.stringify(logoSitus));
  if (beda) berubah();
}

export const kartuNyala = (publik, id) => publik.kartu?.[id] !== false;

const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IKON = {
  perisai: I('<path d="M12 3 5 6v5.500c0 4.300 2.900 7.700 7 9.500 4.100-1.800 7-5.200 7-9.500V6z"/><path d="m9 12 2.200 2.200L15.200 10"/>'),
  trafo: I('<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/><path d="M1.500 12h2M20.500 12h2"/>'),
  daftar: I('<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3.500 6 1.200 1.200L7 5M3.500 12l1.200 1.200L7 11M3.500 18l1.200 1.200L7 17"/>'),
  tiang: I('<path d="M12 3v18M5 7h14M7 11.500h10M6 7V4.500M18 7V4.500M9 21h6"/>'),
  peta: I('<path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>'),
  dokumen: I('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
  grafik: I('<path d="M4 4v16h16"/><path d="m7.500 15 3.500-4.500 3 2.500 4.500-6"/>'),
  petir: I('<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>'),
  alat: I('<path d="M14.500 6.500a4 4 0 0 1 5-3.300l-2.700 2.700 1.300 1.300 2.700-2.700a4 4 0 0 1-5.300 5L8 17a2.100 2.100 0 1 1-3-3z"/>'),
  orang: I('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>'),
  surat: I('<path d="M3.500 6h17v12.500h-17z"/><path d="m4 6.500 8 6.500 8-6.500"/>'),
  tautan: I('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700L12 7"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700L12 17"/>'),
  mata: I('<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  sasaran: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="m12 12 8-8"/>'),
  kotak: I('<path d="m12 3 8.500 4.500v9L12 21l-8.500-4.500v-9z"/><path d="M3.500 7.500 12 12l8.500-4.500M12 12v9"/>'),
  menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  cari: I('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  rumah: I('<path d="M4 11 12 4l8 7v9h-5.500v-5.500h-5V20H4z"/>'),
  petak: I('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'),
  kalender: I('<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>'),
  corong: I('<path d="M4 10v4h3.500L14 18.500v-13L7.500 10z"/><path d="M17 9.500a3.500 3.500 0 0 1 0 5M19.500 7a7 7 0 0 1 0 10"/>'),
  atur: I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  keluar: I('<path d="M8 16 17 7M9.500 7H17v7.500"/>'),
  ulang: I('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400L20 9"/><path d="M20 4.500V9h-4.500"/>'),
  tambah: I('<path d="M12 5v14M5 12h14"/>'),
  tutup: I('<path d="m6 6 12 12M18 6 6 18"/>'),
  kamera: I('<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>'),
  naik: I('<path d="m6 14 6-6 6 6"/>'),
  turun: I('<path d="m6 10 6 6 6-6"/>'),
  kiri: I('<path d="m14 6-6 6 6 6"/>'),
  kanan: I('<path d="m10 6 6 6-6 6"/>'),
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.200a9.700 9.700 0 0 0-8.400 14.600L2.300 21.700l5-1.300A9.700 9.700 0 1 0 12 2.200zm0 17.600c-1.500 0-2.900-.4-4.100-1.100l-.3-.2-3 .8.800-2.900-.2-.3A7.900 7.900 0 1 1 12 19.800zm4.400-5.900c-.2-.1-1.400-.7-1.600-.8-.2-.1-.4-.1-.5.100l-.8.900c-.1.200-.3.200-.5.100a6.500 6.500 0 0 1-3.200-2.800c-.1-.2 0-.4.100-.5l.6-.7c.1-.2.100-.300 0-.5l-.7-1.700c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.300 2.900 2.900 0 0 0-.9 2.200c0 1.300.9 2.500 1.100 2.700.1.200 1.800 2.900 4.500 3.900 2.200.9 2.700.7 3.200.6.700-.1 1.400-.6 1.600-1.200.2-.6.2-1 .1-1.100z"/></svg>'
};
export const IKON_LINK = ["perisai", "trafo", "daftar", "tiang", "peta", "dokumen", "grafik", "petir", "alat", "orang", "surat", "tautan"];
export const ikon = n => IKON[n] || IKON.tautan;
