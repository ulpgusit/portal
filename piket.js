/* Jadwal piket.
   Yantek, Dinas Gangguan, dan Satpam diatur di Admin > Piket: pola putaran regu ditambah perubahan per tanggal.
   Piket Siaga dibaca dari webnya sendiri (schedule.js), sebagai data, tidak dijalankan. */
import { PIKET_SIAGA_URL } from "./config.js";
import { hariIni } from "./util.js";

export const KELOMPOK = [
  { id: "yantek", nama: "Piket Yantek", unit: "kantor" },
  { id: "gangguan", nama: "Operator Dinas Gangguan", unit: "posisi" },
  { id: "satpam", nama: "Piket Satpam", unit: "pos" }
];
const TIGA = [["pagi", "Pagi", "08:00", "16:00"], ["sore", "Sore", "16:00", "22:00"], ["malam", "Malam", "22:00", "08:00"]];
const DUA = [["pagi", "Pagi", "07:00", "19:00"], ["malam", "Malam", "19:00", "07:00"]];
const shiftDari = a => a.map(([id, nama, mulai, selesai]) => ({ id, nama, mulai, selesai }));
const unitDari = a => a.map(([id, nama]) => ({ id, nama, regu: [], pola: null }));
/* Dipakai sampai admin menyimpan pengaturan piket. Semuanya bisa diubah di admin. */
const AWAL = {
  yantek: { shift: shiftDari(TIGA), unit: unitDari([["ulp", "ULP Gunungsitoli"], ["alasa", "KJ Alasa"], ["gido", "KJ Gido"], ["idanogawo", "KJ Idano Gawo"], ["lahewa", "KJ Lahewa"], ["afulu", "KJ Afulu"], ["lotu", "KJ Lotu"], ["tuhemberua", "KJ Tuhemberua"]]) },
  gangguan: { shift: shiftDari(TIGA), unit: unitDari([["operator", "Operator"]]) },
  satpam: { shift: shiftDari(DUA), unit: unitDari([["kantor", "Kantor ULP"]]) }
};
export const lengkapiPiket = d => ({ kontak: d?.kontak || [], kelompok: Object.fromEntries(KELOMPOK.map(k => [k.id, d?.kelompok?.[k.id] || AWAL[k.id]])) });

/* ---------- pola dan isi jadwal ---------- */
const hariKe = tgl => Date.parse(tgl + "T00:00:00Z") / 864e5;
/** Jam shift satu tempat: jam khususnya bila ada, selain itu jam kelompoknya. */
export const shiftUnit = (konf, unit) => unit.shift?.length ? unit.shift : konf.shift;
export const sehariPenuh = s => s.mulai === s.selesai;
/* arah "mundur": malam, sore, pagi, lalu libur */
const putaran = (unit, shift) => [...(unit.pola.arah === "mundur" ? [...shift].reverse() : shift).flatMap(s => Array(unit.pola.hari).fill(s.id)), ...Array(unit.pola.libur).fill("")];

/** Regu yang bertugas menurut pola. Regu 1 mulai di shift pertama pada tanggal mulai, regu berikutnya berjarak sama di dalam putaran. */
export function dariPola(unit, shift, shiftId, tgl) {
  if (!unit.pola || !unit.regu.length) return "";
  const p = putaran(unit, shift), n = hariKe(tgl) - hariKe(unit.pola.mulai);
  if (n < 0) return "";
  return unit.regu.filter((_, i) => p[(n + Math.round(i * p.length / unit.regu.length)) % p.length] === shiftId).join("; ");
}
/** Menghitung giliran kosong dan giliran berisi lebih dari satu regu dalam satu putaran. */
export function periksaPola(unit, shift) {
  let kosong = 0, dobel = 0;
  if (unit.pola && unit.regu.length) {
    const n = putaran(unit, shift).length;
    for (let h = 0; h < n; h++) for (const s of shift) {
      const tgl = new Date((hariKe(unit.pola.mulai) + h) * 864e5).toISOString().slice(0, 10), isi = dariPola(unit, shift, s.id, tgl);
      if (!isi) kosong++; else if (shift.length > 1 && isi.includes("; ")) dobel++;
    }
  }
  return { kosong, dobel };
}
/* Kunci satu sel di dokumen jadwal bulanan. */
export const kunciSel = (kel, unitId, shiftId, tgl) => `${kel}|${unitId}|${shiftId}|${tgl.slice(8)}`;
export const namaRegu = r => (r.includes(":") ? r.split(":")[0] : r).trim();
/** Perubahan per tanggal mengalahkan pola. Tanda "-" berarti sengaja dikosongkan. */
export function isiSel(kel, unit, shift, shiftId, tgl, isiBulan) {
  const u = isiBulan?.[kunciSel(kel, unit.id, shiftId, tgl)];
  if (u === "-") return "";
  if (!u) return dariPola(unit, shift, shiftId, tgl);
  /* mengetik "Regu A" saja sudah cukup bila regunya terdaftar */
  return u.split(";").map(x => unit.regu.find(r => namaRegu(r).toLowerCase() === x.trim().toLowerCase()) || x.trim()).join("; ");
}
/** "Regu A: Budi, Andi; Regu B: Citra" menjadi daftar regu beserta orangnya. */
export const uraiRegu = teks => teks.split(";").map(x => x.trim()).filter(Boolean).map(x => {
  const i = x.indexOf(":");
  return { regu: i < 0 ? "" : x.slice(0, i).trim(), orang: x.slice(i + 1).split(",").map(o => o.trim()).filter(Boolean) };
});

const mulaiShift = (tgl, jam) => Date.parse(`${tgl}T${jam}:00+07:00`);
function rentang(tgl, mulai, selesai) {
  const a = mulaiShift(tgl, mulai), b = mulaiShift(tgl, selesai);
  return [a, b <= a ? b + 864e5 : b];
}
export const duaHari = kini => [hariIni(kini - 864e5), hariIni(kini)];
/** Shift yang sedang berjalan. Shift malam yang dimulai kemarin ikut dihitung. */
export const shiftAktif = (shift, kini = Date.now()) => duaHari(kini).flatMap(tgl => shift
  .filter(s => { const [a, b] = rentang(tgl, s.mulai, s.selesai); return kini >= a && kini < b; }).map(s => ({ ...s, tgl })));

/* ---------- Piket Siaga ---------- */
export const alamatSiaga = publik => publik.piket ? publik.piket.siaga || "" : publik.piketUrl || PIKET_SIAGA_URL;

/** Alamat boleh berupa web piketnya, atau langsung ke file .js jadwalnya. */
export async function ambilJadwal(url) {
  const file = /\.js(\?.*)?$/.test(url) ? url : new URL("schedule.js", url.replace(/[?#].*$/, "").replace(/[^/]*\.html$/, "").replace(/\/?$/, "/"));
  let r, d;
  try { r = await fetch(file, { cache: "no-cache", signal: AbortSignal.timeout(15000) }); }
  catch { throw new Error("Web Piket Siaga tidak bisa dibaca dari portal. Periksa alamat dan sinyal, atau lihat bagian Piket Siaga di PANDUAN.md."); }
  if (!r.ok) throw new Error("Jadwal tidak ditemukan di alamat itu.");
  const t = await r.text(), a = t.indexOf("{");
  try { d = t.includes("PIKET_DATA") && JSON.parse(t.slice(a, t.lastIndexOf("}") + 1)); } catch { /* ditolak di bawah */ }
  if (!Array.isArray(d?.dates) || !Array.isArray(d.shifts)) throw new Error("Alamat itu tidak berisi jadwal Piket Siaga.");
  return d;
}
export function siagaSekarang(d, kini = Date.now()) {
  for (let i = 0; i < d.dates.length; i++) for (const s of d.shifts) {
    const [mulai, selesai] = rentang(d.dates[i], s.start, s.end);
    if (kini < mulai || kini >= selesai) continue;
    const telp = n => d.contacts?.[n]?.phone || "";
    return {
      shift: s.name, selesai: s.end,
      koordinator: (d.coordinators || []).filter(k => k.days?.[i]).map(k => ({ peran: k.role, nama: k.name, telp: telp(k.name) })),
      regu: (d.areas || []).map(x => ({ area: x.name, nama: String(x.shifts?.[s.name]?.[i] || "").trim() }))
        .filter(x => x.nama).map(x => ({ ...x, telp: telp(x.nama) }))
    };
  }
  return null;
}
