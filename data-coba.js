/* Sumber data mode coba. Semuanya di localStorage perangkat ini, tidak dikirim ke mana pun. */
import { PUBLIK_AWAL, UMUM_AWAL } from "./config.js";
import { TERBUKA } from "./data.js";

const KUNCI = "gusit-coba", JAM = 3600e3, HARI = 24 * JAM;

function contoh() {
  const n = Date.now();
  const t = (jenis, uraian, tingkat, lokasi, umur, status, lain = {}) => {
    const dibuat = n - umur;
    const r = [{ w: dibuat, oleh: "Petugas Contoh", aksi: "Dilaporkan", ket: "" }];
    if (status !== "Baru") r.push({ w: dibuat + JAM, oleh: lain.pj || "Regu Contoh", aksi: status, ket: lain.kendala || lain.hasil || "" });
    return {
      jenis, uraian: "Contoh: " + uraian, tingkat, lokasi, penyulang: "", gps: null, pelapor: "Petugas Contoh",
      dibuat, batas: dibuat + UMUM_AWAL.target[tingkat] * HARI, status, pj: "", kendala: "", hasil: "", penyelesai: "",
      fotoSebelum: [], fotoSesudah: [], jumlahFotoSebelum: 0, jumlahFotoSesudah: 0, riwayat: r, ...lain
    };
  };
  const hari = d => new Date(n + d * HARI).toISOString().slice(0, 10);
  return {
    publik: PUBLIK_AWAL, umum: UMUM_AWAL,
    temuan: {
      contoh1: t("Pohon dekat HUTM", "dahan menyentuh kabel saat angin kencang", "Bahaya", "Dekat simpang pasar", 30 * JAM, "Baru"),
      contoh2: t("Tiang miring atau rusak", "tiang miring setelah longsor kecil", "Segera", "Tepi jalan desa, dekat jembatan", 9 * HARI, "Terkendala", { pj: "Regu Contoh A", kendala: "Menunggu tiang pengganti" }),
      contoh3: t("Pohon dekat HUTM", "deretan bambu tumbuh mendekati jaringan", "Terjadwal", "Belakang sekolah dasar", 4 * HARI, "Dikerjakan", { pj: "Regu Contoh B" }),
      contoh4: t("Kabel kendor atau rantas", "andongan rendah di atas halaman rumah", "Segera", "Permukiman tepi pantai", 5 * HARI, "Selesai", { hasil: "Kabel dikencangkan", penyelesai: "Regu Contoh A", ditutup: n - 20 * JAM })
    },
    pengumuman: { p1: { judul: "Contoh: pemadaman terencana", isi: "Pemeliharaan jaringan pukul 09.00 sampai 12.00 WIB.", sampai: hari(3), oleh: "Admin", dibuat: n } }
  };
}

export async function buat() {
  let S;
  try { S = JSON.parse(localStorage.getItem(KUNCI)); } catch { S = null; }
  if (!S) S = contoh();
  const pendengar = new Set();
  const kabari = () => pendengar.forEach(f => f());
  const simpan = () => { localStorage.setItem(KUNCI, JSON.stringify(S)); kabari(); };
  addEventListener("storage", e => { if (e.key === KUNCI && e.newValue) { S = JSON.parse(e.newValue); kabari(); } });

  const pantau = (ambil, cb) => {
    let lama;
    const f = () => { const b = JSON.stringify(ambil() ?? null); if (b !== lama) { lama = b; cb(JSON.parse(b)); } };
    pendengar.add(f); queueMicrotask(f);
    return () => pendengar.delete(f);
  };
  const daftar = o => Object.entries(o).map(([id, d]) => ({ ...d, id }));
  let kabarMasuk = () => {};

  return {
    mode: "coba",
    pantauMasuk(cb) { kabarMasuk = cb; queueMicrotask(() => cb(localStorage.getItem("gusit-coba-peran"))); },
    async masuk(peran, pin) {
      if (!pin) throw new Error("Isi PIN. Di mode coba, PIN apa saja diterima.");
      localStorage.setItem("gusit-coba-peran", peran); kabarMasuk(peran);
    },
    async keluar() { localStorage.removeItem("gusit-coba-peran"); kabarMasuk(null); },
    token: async () => "",

    pantauPublik: cb => pantau(() => S.publik, cb),
    pantauUmum: cb => pantau(() => S.umum, cb),
    async simpanPublik(d) { S.publik = d; simpan(); },
    async simpanUmum(d) { S.umum = d; simpan(); },
    pantauPiket: cb => pantau(() => S.piket, cb),
    async simpanPiket(d) { S.piket = d; simpan(); },
    pantauJadwal: (bulan, cb) => pantau(() => S["jadwal-" + bulan], cb),
    async simpanJadwal(bulan, ubah) {
      const j = S["jadwal-" + bulan] ||= { isi: {} };
      for (const [k, v] of Object.entries(ubah)) { if (v === null) delete j.isi[k]; else j.isi[k] = v; }
      simpan();
    },

    pantauTemuan: cb => pantau(() => daftar(S.temuan).filter(t => TERBUKA.includes(t.status)), d => cb(d, false)),
    async satuTemuan(id) { return S.temuan[id] ? { ...S.temuan[id], id } : null; },
    async arsip(batas) { return daftar(S.temuan).filter(t => t.ditutup).sort((a, b) => b.ditutup - a.ditutup).slice(0, batas); },
    async buatTemuan(id, d) { S.temuan[id] = d; simpan(); },
    async ubahTemuan(id, patch, catatan) {
      const t = S.temuan[id];
      for (const [k, v] of Object.entries(patch)) { if (v === null) delete t[k]; else t[k] = v; }
      t.riwayat.push(catatan); simpan();
    },
    async tambahFoto(id, kolom, fileId) { const a = S.temuan[id][kolom]; if (!a.includes(fileId)) a.push(fileId); simpan(); },

    pantauPengumuman: (hari, cb) => pantau(() => daftar(S.pengumuman).filter(p => p.sampai >= hari), cb),
    async simpanPengumuman(id, d) { S.pengumuman[id] = d; simpan(); },
    async hapusPengumuman(id) { delete S.pengumuman[id]; simpan(); },

    async semuaData() { const { pengumuman, temuan, ...pengaturan } = S; return JSON.parse(JSON.stringify({ pengaturan, pengumuman, temuan })); },
    async tulisBaru(n, id, d) { if (n === "pengaturan") S[id] = d; else S[n][id] = d; simpan(); }
  };
}
