/* Membaca jadwal dari web Piket Siaga (file schedule.js). Isinya dibaca sebagai data, tidak dijalankan. */
const hm = s => s.split(":").map(Number);
const mulaiShift = (tgl, jam) => Date.parse(`${tgl}T${jam}:00+07:00`);

export async function ambilJadwal(piketUrl) {
  const r = await fetch(new URL("schedule.js", piketUrl.replace(/[^/]*\.html.*$/, "").replace(/\/?$/, "/")), { cache: "no-cache" });
  if (!r.ok) throw new Error("Jadwal piket tidak ditemukan di alamat itu.");
  const t = await r.text();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (!t.includes("PIKET_DATA") || a < 0) throw new Error("Alamat itu bukan web Piket Siaga.");
  return JSON.parse(t.slice(a, b + 1));
}

export function piketSekarang(d, kini = Date.now()) {
  for (let i = 0; i < d.dates.length; i++) for (const s of d.shifts) {
    const mulai = mulaiShift(d.dates[i], s.start);
    let selesai = mulaiShift(d.dates[i], s.end);
    const [h1, m1] = hm(s.start), [h2, m2] = hm(s.end);
    if (h2 * 60 + m2 <= h1 * 60 + m1) selesai += 864e5;
    if (kini < mulai || kini >= selesai) continue;
    const telp = n => d.contacts?.[n]?.phone || "";
    return {
      shift: s.name, jam: `${s.start} sampai ${s.end} WIB`, selesai,
      koordinator: (d.coordinators || []).filter(k => k.days?.[i]).map(k => ({ peran: k.role, nama: k.name, telp: telp(k.name) })),
      regu: (d.areas || []).map(x => ({ area: x.name, nama: String(x.shifts?.[s.name]?.[i] || "").trim() }))
        .filter(x => x.nama).map(x => ({ ...x, telp: telp(x.nama) }))
    };
  }
  return null;
}
