/* Bagian Piket di halaman admin: jadwal bulanan, regu dan pola, kantor dan jam shift, kontak, alamat Piket Siaga. */
import { $, esc, urlAman, hariIni, idBaru, pesan, tulis, IKON } from "./util.js";
import { KELOMPOK, lengkapiPiket, dariPola, periksaPola, kunciSel, namaRegu, alamatSiaga, ambilJadwal } from "./piket.js";

const BAGIAN = [["jadwal", "Jadwal"], ["regu", "Regu dan pola"], ["kantor", "Tempat dan jam"], ["kontak", "Kontak"]];
const lihat = { kel: "yantek", unit: "", bulan: hariIni().slice(0, 7), bagian: "jadwal" };
let A;                     /* { db, publik(), gambar(), galat, yakin(), simpanPublik } dari admin.js */
let piket = lengkapiPiket(null), isiBulan = null, stopBulan = null, bulanDipantau = "";

export const pasang = a => { A = a; };
export const terimaPiket = d => { piket = lengkapiPiket(d); };
export function berhentiPiket() { stopBulan?.(); stopBulan = null; bulanDipantau = ""; isiBulan = null; }

const info = () => KELOMPOK.find(k => k.id === lihat.kel);
const kel = () => piket.kelompok[lihat.kel];
const unit = () => kel().unit.find(u => u.id === lihat.unit) || kel().unit[0];
const besar = s => s[0].toUpperCase() + s.slice(1);
const tglDi = (bulan, h) => `${bulan}-${String(h).padStart(2, "0")}`;
const jumlahHari = b => new Date(Date.UTC(+b.slice(0, 4), +b.slice(5), 0)).getUTCDate();
const fmt = (tgl, o) => new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...o }).format(new Date(tgl + "T00:00:00Z"));

function pantauBulan() {
  if (bulanDipantau === lihat.bulan) return;
  berhentiPiket(); const b = bulanDipantau = lihat.bulan;
  stopBulan = A.db.pantauJadwal(b, d => {
    if (b !== bulanDipantau) return;
    const pertama = !isiBulan; isiBulan = d?.isi || {};
    if (pertama) A.gambar(); else segarkanSel();
  }, A.galat);
}
/* Perubahan dari perangkat lain masuk ke tabel, kecuali kotak yang sedang diketik. */
function segarkanSel() {
  document.querySelectorAll("[data-sel]").forEach(i => { if (i !== document.activeElement) i.value = isiBulan[i.dataset.sel] || ""; });
}

/* ---------- tampilan ---------- */
export function tabPiket() {
  const pilihan = [...KELOMPOK.slice(0, 2), { id: "siaga", nama: "Piket Siaga" }, KELOMPOK[2]];
  return `<h2>Jadwal piket</h2>
    <label class="k" for="pkKel">Kelompok</label><select id="pkKel" data-pk="kel">${pilihan.map(k => `<option value="${k.id}"${k.id === lihat.kel ? " selected" : ""}>${esc(k.nama)}</option>`).join("")}</select>
    ${lihat.kel === "siaga" ? bagianSiaga() : `<div class="pilih" role="group" aria-label="Bagian jadwal">${BAGIAN.map(([k, n]) => `<button type="button" data-aksi="pk-bagian" data-id="${k}" aria-pressed="${k === lihat.bagian}">${n}</button>`).join("")}</div>
    ${{ jadwal: bagianJadwal, regu: bagianRegu, kantor: bagianKantor, kontak: bagianKontak }[lihat.bagian]()}`}`;
}
const pilihUnit = () => `<div><label class="k" for="pkUnit">${besar(info().unit)}</label><select id="pkUnit" data-pk="unit">${kel().unit.map(u => `<option value="${esc(u.id)}"${u.id === unit().id ? " selected" : ""}>${esc(u.nama)}</option>`).join("")}</select></div>`;
const tanpaUnit = () => `<p class="kosong">Belum ada ${info().unit}. Tambahkan di bagian Tempat dan jam.</p>`;

function bagianJadwal() {
  const u = unit(), k = kel(), b = lihat.bulan;
  if (!u) return tanpaUnit();
  pantauBulan();
  const nama = [...new Set([...u.regu.map(namaRegu), ...piket.kontak.filter(o => o.unit === u.nama).map(o => o.nama), ...piket.kontak.map(o => o.nama)])];
  const baris = Array.from({ length: jumlahHari(b) }, (_, i) => {
    const t = tglDi(b, i + 1), tampil = fmt(t, { weekday: "short", day: "numeric" });
    return `<tr${t === hariIni() ? ` class="kini"` : ""}><th scope="row">${tampil}</th>${k.shift.map(s => {
      const kunci = kunciSel(lihat.kel, u.id, s.id, t);
      return `<td><input data-sel="${esc(kunci)}" data-pola="${esc(dariPola(u, k.shift, s.id, t))}" list="pkNama" maxlength="200" value="${esc(isiBulan?.[kunci])}" placeholder="${esc(dariPola(u, k.shift, s.id, t))}" aria-label="${esc(tampil)}, ${esc(s.nama)}"></td>`;
    }).join("")}</tr>`;
  }).join("");
  return `<div class="bulan">${pilihUnit()}<div class="geser"><button class="tbl kotak" type="button" data-aksi="pk-bulan" data-id="-1" aria-label="Bulan sebelumnya">${IKON.kiri}</button><b>${fmt(b + "-01", { month: "long", year: "numeric" })}</b><button class="tbl kotak" type="button" data-aksi="pk-bulan" data-id="1" aria-label="Bulan berikutnya">${IKON.kanan}</button></div></div>
    <p class="redup">${u.pola && u.regu.length ? "Tulisan abu-abu berasal dari pola. Ketik nama untuk mengganti satu giliran, hapus untuk kembali ke pola, atau isi tanda - bila kosong." : "Ketik nama petugas di tiap giliran, pisahkan dengan koma. Supaya terisi sendiri setiap bulan, isi bagian Regu dan pola."} Perubahan tersimpan sendiri. Salinan sel dari Excel bisa ditempel di sini.</p>
    ${isiBulan ? `<div class="gulung"><table class="jadwal"><thead><tr><th scope="col">Tanggal</th>${k.shift.map(s => `<th scope="col">${esc(s.nama)}<small>${esc(s.mulai)} sampai ${esc(s.selesai)}</small></th>`).join("")}</tr></thead><tbody>${baris}</tbody></table></div>
    <datalist id="pkNama">${nama.map(n => `<option value="${esc(n)}">`).join("")}</datalist>` : `<p class="kosong">Memuat jadwal.</p>`}`;
}

function bagianRegu() {
  const u = unit(), k = kel();
  if (!u) return tanpaUnit();
  const c = periksaPola(u, k.shift), orang = piket.kontak.filter(o => o.unit === u.nama).map(o => o.nama);
  return `<form class="isian" data-form="pk-regu">${pilihUnit()}
    <div><label class="k" for="pkRegu">Regu, satu per baris</label><textarea id="pkRegu" name="regu" rows="5" placeholder="Regu A: Budi, Andi&#10;Regu B: Citra, Dedi">${esc(u.regu.join("\n"))}</textarea><p class="bantu">Urutan baris menentukan urutan putaran.${orang.length ? ` Petugas di sini menurut kontak: ${esc(orang.join(", "))}.` : ""}</p></div>
    <div><label class="k" for="pkMulai">Tanggal regu pertama mulai di shift ${esc(k.shift[0].nama)}</label><input id="pkMulai" name="mulai" type="date" value="${esc(u.pola?.mulai)}"><p class="bantu">Kosongkan bila jadwalnya tidak berpola dan diisi per tanggal.</p></div>
    <div class="dua-isian"><div><label class="k" for="pkHari">Lama di tiap shift (hari)</label><input id="pkHari" name="hari" type="number" min="1" max="31" required value="${u.pola?.hari || 2}"></div>
    <div><label class="k" for="pkLibur">Libur setelah satu putaran (hari)</label><input id="pkLibur" name="libur" type="number" min="0" max="31" required value="${u.pola?.libur ?? 2}"></div></div>
    <p class="bantu">Contoh: lama 2 hari dan libur 2 hari berarti ${esc(k.shift.map(s => `2 ${s.nama.toLowerCase()}`).join(", "))}, lalu 2 libur.</p>
    ${c.kosong || c.dobel ? `<p class="kendala">Dalam satu putaran ada ${[c.kosong && `${c.kosong} giliran tanpa petugas`, c.dobel && `${c.dobel} giliran berisi lebih dari satu regu`].filter(Boolean).join(" dan ")}. Sesuaikan jumlah regu, lama shift, atau hari libur.</p>` : ""}
    <p class="galat" role="alert"></p><div><button class="tbl utama">Simpan regu dan pola</button></div></form>`;
}

function bagianKantor() {
  const k = kel(), n = info().unit, y = A.yakin();
  return `<div class="kepala"><h3>Daftar ${n}</h3><button class="tbl utama" type="button" data-aksi="pk-unit-baru">${IKON.tambah} Tambah ${n}</button></div>
    ${k.unit.length ? `<ul class="atur polos">${k.unit.map((u, i) => `<li><div><b>${esc(u.nama)}</b><small>${u.regu.length ? `${u.regu.length} regu` : "Regu belum diisi"}</small></div>
      <div class="tombol"><button class="tbl kotak" type="button" data-aksi="pk-unit-naik" data-id="${esc(u.id)}" aria-label="Naikkan ${esc(u.nama)}"${i ? "" : " disabled"}>${IKON.naik}</button><button class="tbl kotak" type="button" data-aksi="pk-unit-turun" data-id="${esc(u.id)}" aria-label="Turunkan ${esc(u.nama)}"${i < k.unit.length - 1 ? "" : " disabled"}>${IKON.turun}</button>
      <button class="tbl" type="button" data-aksi="pk-unit-ubah" data-id="${esc(u.id)}">Ubah nama</button><button class="tbl hapus" type="button" data-aksi="pk-unit-hapus" data-id="${esc(u.id)}">${y === u.id ? "Yakin hapus?" : "Hapus"}</button></div></li>`).join("")}</ul>` : `<p class="kosong">Belum ada ${n}.</p>`}
    <form class="isian" data-form="pk-shift" style="margin-top:30px"><h3>Jam shift ${esc(info().nama)}</h3>
    ${[0, 1, 2, 3].map(i => { const s = k.shift[i] || {}; return `<div class="jam"><input name="n${i}" aria-label="Nama shift ${i + 1}" maxlength="20" placeholder="Tidak dipakai" value="${esc(s.nama)}"><input name="a${i}" type="time" aria-label="Mulai shift ${i + 1}" value="${esc(s.mulai)}"><input name="b${i}" type="time" aria-label="Selesai shift ${i + 1}" value="${esc(s.selesai)}"></div>`; }).join("")}
    <p class="bantu">Waktu WIB. Berlaku untuk semua ${n} di kelompok ini. Kosongkan nama shift yang tidak dipakai. Untuk piket 24 jam, isi jam mulai dan selesai yang sama.</p>
    <p class="galat" role="alert"></p><div><button class="tbl utama">Simpan jam shift</button></div></form>`;
}

const bagianKontak = () => `<form class="isian" data-form="pk-kontak">
    <div><label class="k" for="pkKontak">Kontak petugas, satu per baris</label><textarea id="pkKontak" name="kontak" rows="12" placeholder="Budi Zebua = 081234567890 = KJ Alasa">${esc(piket.kontak.map(o => [o.nama, o.telp, o.unit].join(" = ").replace(/( = )+$/, "")).join("\n"))}</textarea>
    <p class="bantu">Tulis nama, nomor WhatsApp, lalu tempat tugas, dipisah tanda sama dengan. Tempat tugas boleh kosong. Tombol WhatsApp muncul bila nama di jadwal sama dengan nama di sini. Berlaku untuk semua kelompok, dan hanya terlihat setelah masuk dengan PIN.</p></div>
    <p class="galat" role="alert"></p><div class="dlg-aksi" style="margin:0"><button class="tbl utama">Simpan kontak</button><button class="tbl" type="button" data-aksi="pk-kontak-ambil">Ambil dari Piket Siaga</button></div></form>`;

const bagianSiaga = () => { const u = alamatSiaga(A.publik()); return `<form class="isian" data-form="pk-siaga" style="margin-top:18px">
    <p>Jadwal Piket Siaga diatur di webnya sendiri.${urlAman(u) ? ` <a href="${esc(urlAman(u))}" target="_blank" rel="noopener">Buka web Piket Siaga</a>` : ""}</p>
    <div><label class="k" for="pkUrl">Alamat web Piket Siaga</label><input id="pkUrl" name="url" inputmode="url" maxlength="500" value="${esc(u)}" placeholder="https://"><p class="bantu">Di luar acara, matikan kartunya di menu Kartu beranda.</p></div>
    <p class="galat" role="alert"></p><div><button class="tbl utama">Simpan alamat</button></div></form>`; };

/* ---------- menyimpan ---------- */
async function simpan(ubah, kabar) {
  const p = structuredClone(piket); ubah(p.kelompok[lihat.kel], p);
  if (!await tulis(A.db.simpanPiket(p), kabar)) return false;
  piket = p; A.gambar(); return true;
}
async function simpanSel(pasangan) {
  const ubah = {};
  for (const [i, v] of pasangan) { const t = v.trim().slice(0, 200); i.value = t && t !== i.dataset.pola ? t : ""; ubah[i.dataset.sel] = i.value || null; }
  await tulis(A.db.simpanJadwal(lihat.bulan, ubah), "Jadwal disimpan.");
}

document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.pk === "kel") { lihat.kel = t.value; lihat.unit = ""; A.gambar(); $("#pkKel")?.focus(); }
  else if (t.dataset.pk === "unit") { lihat.unit = t.value; A.gambar(); $("#pkUnit")?.focus(); }
  else if (t.dataset.sel) await simpanSel([[t, t.value]]);
});
document.addEventListener("paste", async e => {
  const awal = e.target, teks = e.clipboardData?.getData("text") || "";
  if (!awal.dataset?.sel || !/[\t\n]/.test(teks.trimEnd())) return;
  e.preventDefault();
  const tr = awal.closest("tr"), kolom = [...tr.querySelectorAll("input")].indexOf(awal), semua = [...tr.parentNode.children], mulai = semua.indexOf(tr), pasangan = [];
  teks.replace(/\r/g, "").replace(/\n$/, "").split("\n").forEach((b, y) => b.split("\t").forEach((v, x) => {
    const i = semua[mulai + y]?.querySelectorAll("input")[kolom + x]; if (i) pasangan.push([i, v]);
  }));
  await simpanSel(pasangan);
});

function dialogUnit(id) {
  const u = kel().unit.find(x => x.id === id), n = info().unit;
  $("#dlg").innerHTML = `<div class="dlg-atas"><h2 id="jdlDlg">${u ? "Ubah nama" : "Tambah"} ${n}</h2><button type="button" data-aksi="tutup" aria-label="Tutup">${IKON.tutup}</button></div><form class="dlg-isi isian" data-form="pk-unit" data-id="${esc(id || "")}">
    <div><label class="k" for="pkNamaUnit">Nama ${n}</label><input id="pkNamaUnit" name="nama" required maxlength="40" value="${esc(u?.nama)}"></div>
    <p class="galat" role="alert"></p><div class="dlg-aksi" style="margin:0"><button class="tbl utama">Simpan</button><button class="tbl" type="button" data-aksi="tutup">Batal</button></div></form>`;
  $("#dlg").showModal();
}

/** Tombol. Hapus sudah dikonfirmasi dua kali tekan oleh admin.js. */
export async function aksiPiket(aksi, id) {
  switch (aksi) {
    case "pk-bagian": lihat.bagian = id; A.gambar(); break;
    case "pk-bulan": { const d = new Date(Date.UTC(+lihat.bulan.slice(0, 4), +lihat.bulan.slice(5) - 1 + +id, 1)); lihat.bulan = d.toISOString().slice(0, 7); A.gambar(); document.querySelector(`[data-aksi="pk-bulan"][data-id="${id}"]`)?.focus(); break; }
    case "pk-unit-baru": dialogUnit(); break;
    case "pk-unit-ubah": dialogUnit(id); break;
    case "pk-unit-naik": case "pk-unit-turun":
      await simpan(k => { const i = k.unit.findIndex(u => u.id === id), j = i + (aksi === "pk-unit-naik" ? -1 : 1); [k.unit[i], k.unit[j]] = [k.unit[j], k.unit[i]]; }, "Urutan disimpan."); break;
    case "pk-unit-hapus": await simpan(k => { k.unit = k.unit.filter(u => u.id !== id); }, `${besar(info().unit)} dihapus.`); break;
    case "pk-kontak-ambil": {
      const d = await ambilJadwal(alamatSiaga(A.publik())), lama = bacaKontak($("#pkKontak").value), ada = new Set(lama.map(o => o.nama.toLowerCase()));
      const baru = Object.entries(d.contacts || {}).filter(([n]) => !ada.has(n.toLowerCase())).map(([nama, o]) => ({ nama, telp: o.phone || "", unit: o.unit || "" }));
      if (!baru.length) { pesan("Semua kontak Piket Siaga sudah ada di sini."); break; }
      await simpan((_, p) => { p.kontak = [...lama, ...baru]; }, `${baru.length} kontak ditambahkan.`); break;
    }
  }
}
function bacaKontak(teks) {
  return teks.split("\n").map(b => b.split("=").map(x => x.trim())).filter(b => b[0]).map(([nama, telp = "", tempat = ""]) => {
    telp = telp.replace(/[^\d+]/g, "");
    if (telp && !/^\+?\d{8,15}$/.test(telp)) throw new Error(`Nomor untuk ${nama} tidak benar.`);
    return { nama: nama.slice(0, 80), telp, unit: tempat.slice(0, 40) };
  });
}

/** Isian. Mengembalikan false bila formulirnya bukan milik bagian piket. */
export async function kirimPiket(form) {
  const f = Object.fromEntries(new FormData(form));
  switch (form.dataset.form) {
    case "pk-regu": {
      const regu = f.regu.split("\n").map(x => x.replace(/;/g, ",").trim().slice(0, 200)).filter(Boolean), id = unit().id;
      if (f.mulai && !regu.length) throw new Error("Isi regunya dulu supaya pola bisa berjalan.");
      await simpan(k => { Object.assign(k.unit.find(u => u.id === id), { regu, pola: f.mulai ? { mulai: f.mulai, hari: +f.hari, libur: +f.libur } : null }); }, "Regu dan pola disimpan. Hasilnya ada di bagian Jadwal."); break;
    }
    case "pk-shift": {
      const lama = kel().shift, shift = [];
      for (let i = 0; i < 4; i++) {
        const nama = f["n" + i].trim(); if (!nama) continue;
        if (!f["a" + i] || !f["b" + i]) throw new Error(`Isi jam mulai dan selesai untuk shift ${nama}.`);
        shift.push({ id: lama[i]?.id || idBaru(), nama, mulai: f["a" + i], selesai: f["b" + i] });
      }
      if (!shift.length) throw new Error("Isi paling sedikit satu shift.");
      await simpan(k => { k.shift = shift; }, "Jam shift disimpan."); break;
    }
    case "pk-unit": {
      const nama = f.nama.trim(), id = form.dataset.id;
      if (!nama) throw new Error("Isi namanya.");
      if (kel().unit.some(u => u.id !== id && u.nama.toLowerCase() === nama.toLowerCase())) throw new Error("Nama itu sudah dipakai.");
      if (await simpan(k => { const u = k.unit.find(x => x.id === id); if (u) u.nama = nama; else k.unit.push({ id: idBaru(), nama, regu: [], pola: null }); }, "Nama disimpan.")) $("#dlg").close();
      break;
    }
    case "pk-kontak": { const kontak = bacaKontak(f.kontak); await simpan((_, p) => { p.kontak = kontak; }, "Kontak disimpan."); break; }
    case "pk-siaga": {
      const isi = f.url.trim(), url = isi && urlAman(isi);
      if (isi && !url) throw new Error("Alamat tidak dikenali. Awali dengan https://");
      if (url) await ambilJadwal(url);
      const { piketUrl, ...sisa } = A.publik(); /* piketUrl: bentuk lama */
      await tulis(A.db.simpanPublik({ ...sisa, piket: { siaga: url } }), "Alamat disimpan."); A.gambar(); break;
    }
    default: return false;
  }
  return true;
}
