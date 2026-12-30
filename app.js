/* Halaman portal: beranda, temuan, lapor, dan rincian temuan. */
import { FOTO_URL, UMUM_AWAL } from "./config.js";
import { bukaData, MODE_COBA, TERBUKA } from "./data.js";
import { $, esc, HARI, urlAman, hariIni, tglPanjang, tglJam, tglPendek, lama, idBaru, pesan, tulis, artiGalat, IKON, ikon, kartuNyala, lengkapiPublik, perKategori, logoLink, gambarLogo, perbaruiLogo } from "./util.js";
import { adegan, waktuLangit, jamDinding } from "./adegan.js";
import { kecilkan, antrekan, batalAntre, fotoLokal, jumlahAntre, kirimAntrean, srcDrive, srcDriveCadangan } from "./foto.js";
import { KELOMPOK, lengkapiPiket, isiSel, uraiRegu, shiftAktif, duaHari, alamatSiaga, ambilJadwal, siagaSekarang, shiftUnit, sehariPenuh } from "./piket.js";

const simpanan = (k, v) => {
  try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; }
};
let db, peran = null, berhenti = [];
let publik = lengkapiPublik(simpanan("gusit-publik")), umum = UMUM_AWAL;
let temuan = null, arsip = null, batasArsip = 50, pengumuman = [], dariCache = false, antre = 0;
let siaga = null, piket = lengkapiPiket(null), piketSiap = false, bulan = {}, stopBulan = {};
let saring = { grup: "terbuka", cari: "", penyulang: "" };
let terbuka = null, formKerja = "";        /* temuan yang rinciannya sedang dibuka */
let setelahMasuk = null;
const nama = () => localStorage.getItem("gusit-nama") || "";
const manajer = () => peran === "manajer" || peran === "admin";
const NAMA_PERAN = { petugas: "Petugas", manajer: "Manajer atau TL", admin: "Admin" };

/* ---------- hitungan ---------- */
const lewat = t => TERBUKA.includes(t.status) && t.batas < Date.now();
const BOBOT = { Bahaya: 0, Segera: 1, Terjadwal: 2 };
/* prioritas dulu, lalu laporan yang paling lama */
const urut = (a, b) => BOBOT[a.tingkat] - BOBOT[b.tingkat] || a.dibuat - b.dibuat;
function hitung() {
  const t = temuan || [];
  return { semua: t.length, bahaya: t.filter(x => x.tingkat === "Bahaya").length, lewat: t.filter(lewat).length, kendala: t.filter(x => x.status === "Terkendala").length };
}
function sisa(t) {
  if (t.status === "Selesai") return `<span class="sisa beres">Selesai <small>${tglPendek(t.ditutup)}</small></span>`;
  if (t.status === "Dibatalkan") return `<span class="sisa">Dibatalkan <small>${tglPendek(t.ditutup)}</small></span>`;
  const d = t.batas - Date.now();
  return `<span class="sisa${d < 0 ? " lewat" : ""}">${d < 0 ? "Lewat" : "Sisa"} ${lama(Math.abs(d))} <small>${esc(t.status)}</small></span>`;
}
const tempat = t => [t.lokasi, t.penyulang && "Penyulang " + t.penyulang].filter(Boolean).join(", ");
const baris = t => `<a class="baris" href="#/temuan/${esc(t.id)}">
  <span class="tk ${esc(t.tingkat)}">${esc(t.tingkat)}</span>
  <span class="isi"><b>${esc(t.jenis)}</b><small>${esc(t.uraian)}</small><small>${esc(tempat(t))}</small>${TERBUKA.includes(t.status) ? `<small>Dilaporkan ${lama(Date.now() - t.dibuat)} lalu</small>` : ""}
  ${t.status === "Terkendala" && t.kendala ? `<small class="kend">Kendala: ${esc(t.kendala)}</small>` : ""}${t.menunggu ? "<small>Menunggu sinyal untuk dikirim</small>" : ""}</span>
  ${sisa(t)}</a>`;

/* ---------- beranda ---------- */
/* kelompok piket yang sedang dibuka */
let pilihPiket = "";
function ringkasTemuan() {
  if (!peran || !nyala("temuan")) return "Satu pintu untuk semua aplikasi dan jadwal piket kita.";
  if (!temuan) return "Memuat temuan lapangan.";
  const h = hitung();
  if (!h.semua) return "Tidak ada temuan terbuka.";
  return h.lewat ? `${h.lewat} temuan sudah lewat target.` : "Semua temuan masih dalam target.";
}
function beranda() {
  const h = hitung(), depan = nama().split(" ")[0];
  const angka = (n, teks, grup, kelas) => `<a class="${n ? kelas : "nol"}" href="#/temuan" data-grup="${grup}"><b>${n}</b><span>${teks}</span></a>`;
  return `<section class="buka"><div class="lebar buka-isi">
    <div class="sapa"><p class="tgl">${tglPanjang(Date.now())}</p><h1>Ya'ahowu, ${esc(peran && depan ? depan : "Gunungsitoli")}</h1><p class="lanjut">${ringkasTemuan()}</p>
      <div class="aksi">${peran ? `<button class="tbl utama" data-aksi="lapor">Lapor temuan</button><button class="tbl" data-aksi="rekap">Bagikan rekap</button>` : `<button class="tbl utama" data-aksi="masuk">Masuk dengan PIN</button>`}</div></div>
    <div class="sisi"><p class="jam-besar" data-jam aria-hidden="true"></p>
      ${peran && temuan && nyala("temuan") ? `<div class="angka">${angka(h.bahaya, "Bahaya", "terbuka", "bahaya")}${angka(h.lewat, "Lewat target", "lewat", "lewat")}${angka(h.semua, "Terbuka", "terbuka", "semua")}</div>` : ""}</div>
  </div>${adegan}</section>
  <div class="lebar papan">
    ${kartuLink("aplikasi", "Aplikasi kita", publik.tautan)}${kartuLink("administrasi", "Administrasi Teknik", publik.administrasi)}
    <div class="dua">${nyala("temuan") ? `<section class="kartu" aria-labelledby="jdlPerlu"><div class="kepala"><h2 id="jdlPerlu">Temuan belum selesai</h2>${peran ? `<a class="tlink" href="#/temuan" data-grup="terbuka">Lihat semua${temuan ? ` (${temuan.length})` : ""}</a>` : ""}</div>
      ${perluPerhatian()}</section>` : ""}${bagianPengumuman()}</div>
    ${bagianPiket()}
  </div>`;
}
const nyala = id => kartuNyala(publik, id);
const tampilLink = daftar => (daftar || []).filter(l => l.tampil !== false);
/* Ikon kategori bawaan. Kategori buatan admin memakai ikon link pertamanya. */
const IKON_KAT = { "Isian laporan": "dokumen", "Pantauan pekerjaan": "mata", "Kinerja dan target": "sasaran", "Data aset dan material": "kotak", "Aplikasi PLN": "petir" };
function kartuLink(id, judul, daftar) {
  if (!nyala(id)) return "";
  const link = tampilLink(daftar);
  /* daftar berkategori biasanya panjang, jadi yang tampil hanya kategorinya */
  const isi = !link.length ? `<p class="kosong">Belum ada link.${peran === "admin" ? ` <a href="admin.html#link">Tambah link</a>` : ""}</p>`
    : link.some(l => l.kat) ? `<ul class="kategori">${perKategori(link).map(([k, l], i) => `<li><button type="button" class="w${i % 5}" data-aksi="kategori" data-id="${id}" data-kat="${esc(k)}"><span class="bulat">${ikon(IKON_KAT[k] || l[0].ikon)}</span><span><b>${esc(k || "Lainnya")}</b><small>${l.length} link</small></span></button></li>`).join("")}</ul>`
    : `<ul class="ubin">${link.map((l, i) => {
      const u = urlAman(l.url), g = logoLink(l), muka = `${g ? gambarLogo(g, 84) : `<span class="bulat">${ikon(l.ikon)}</span>`}<span><b>${esc(l.nama)}</b><small>${u ? esc(l.ket) : "Alamat belum diisi admin"}</small></span>`;
      return `<li>${u ? `<a class="w${i % 5}" href="${esc(u)}" target="_blank" rel="noopener">${muka}</a>` : `<div class="lepas">${muka}</div>`}</li>`;
    }).join("")}</ul>`;
  return `<section aria-labelledby="jdl-${id}"><h2 id="jdl-${id}">${judul}</h2>${isi}</section>`;
}
function dialogKategori(id, kat) {
  const isi = tampilLink(id === "administrasi" ? publik.administrasi : publik.tautan).filter(l => (l.kat || "") === kat);
  $("#dlgLink").innerHTML = kepala("jdlLink", esc(kat || "Lainnya")) + `<div class="dlg-isi"><ul class="ringkas">${isi.map(l => {
    const u = urlAman(l.url), muka = `<span class="bulat">${ikon(l.ikon)}</span><span><b>${esc(l.nama)}</b><small>${u ? esc(l.ket) : "Alamat belum diisi admin"}</small></span>`;
    return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${muka}</a>` : `<div>${muka}</div>`}</li>`;
  }).join("")}</ul></div>`;
  buka($("#dlgLink"));
}function perluPerhatian() {
  if (!peran) return `<div class="kosong">Temuan lapangan memuat foto, lokasi, dan nama petugas, jadi hanya terbuka dengan PIN.<br><button class="tbl" data-aksi="masuk">Masuk</button></div>`;
  if (!temuan) return `<p class="kosong">Memuat temuan.</p>`;
  if (!temuan.length) return `<p class="kosong">Semua temuan sudah ditutup. Temuan baru dari lapangan akan muncul di sini.</p>`;
  return `<div class="daftar">${[...temuan].sort(urut).slice(0, 8).map(baris).join("")}</div>`;
}
const noWa = s => String(s || "").replace(/\D/g, "").replace(/^0/, "62");
/* inisial nama dengan warna yang selalu sama untuk orang yang sama */
const wajah = n => `<span class="wajah w${[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5}" aria-hidden="true">${esc(n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join(""))}</span>`;
const orang = (atas, bawah, telp) => `<li>${wajah(atas)}<div><b>${esc(atas)}</b><small>${esc(bawah)}</small></div>${telp ? `<a class="wa" href="https://wa.me/${noWa(telp)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(atas)}">${IKON.wa}</a>` : ""}</li>`;/* Shift yang sedang berjalan di tiap kantor, posisi, atau pos. */
const jadwalSiap = () => piketSiap && duaHari(Date.now()).every(t => bulan[t.slice(0, 7)]);
/** Semua giliran yang sedang berjalan di satu kelompok. Tiap tempat boleh punya jam sendiri. */
const giliranKini = k => { const konf = piket.kelompok[k.id]; return konf.unit.flatMap(u => { const shift = shiftUnit(konf, u); return shiftAktif(shift).map(s => ({ u, s, regu: uraiRegu(isiSel(k.id, u, shift, s.id, s.tgl, bulan[s.tgl.slice(0, 7)])) })); }); };
function isiKelompok(k) {
  if (!jadwalSiap()) return `<p class="kosong">Memuat jadwal.</p>`;
  const semua = giliranKini(k);
  if (!semua.length) return `<p class="kosong">Tidak ada shift pada jam ini.</p>`;
  if (!semua.some(g => g.regu.length)) return `<p class="kosong">Jadwal untuk shift ini belum diisi.${peran === "admin" ? ` <a href="admin.html#piket">Isi jadwal</a>` : ""}</p>`;
  const telp = new Map(piket.kontak.map(o => [o.nama.toLowerCase(), o.telp])), grup = new Map();
  /* yang siaga 24 jam (pengawas dan koordinator) di bawah petugas shift */
  const jam = g => sehariPenuh(g.s) ? g.s.nama : `Shift ${g.s.nama}, sampai ${g.s.selesai} WIB`;
  /* semua petugas shift satu deretan: jam kelompok jadi judul, tempat yang jamnya berbeda menulis jamnya sendiri */
  const urutan = g => sehariPenuh(g.s) ? 2 : g.u.shift?.length ? 1 : 0;
  let utama = "";
  for (const g of semua.sort((a, b) => urutan(a) - urutan(b))) {
    const judul = sehariPenuh(g.s) ? jam(g) : utama ||= jam(g);
    grup.set(judul, [...(grup.get(judul) || []), g]);
  }
  return [...grup].map(([judul, isi]) => {
    const kosong = isi.filter(g => !g.regu.length).map(g => g.u.nama);
    return `<p class="redup">${esc(judul)}</p><ul class="tempat">${isi.filter(g => g.regu.length).map(g => `<li><b>${esc(g.u.nama)}</b>${jam(g) === judul ? "" : `<small class="beda">${esc(jam(g))}</small>`}${g.regu.map(r => `<div class="orang">${r.regu ? `<small>${esc(r.regu)}</small>` : ""}${r.orang.map(n => {
      const no = noWa(telp.get(n.toLowerCase()));
      return no ? `<a href="https://wa.me/${no}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(n)}">${wajah(n)}${esc(n)}${IKON.wa}</a>` : `<span>${wajah(n)}${esc(n)}</span>`;
    }).join("")}</div>`).join("")}</li>`).join("")}</ul>${kosong.length ? `<p class="belum">Belum diisi: ${esc(kosong.join(", "))}</p>` : ""}`;
  }).join("");
}
function isiSiaga(url) {
  const web = `<a href="${esc(urlAman(url))}" target="_blank" rel="noopener">Buka jadwal lengkap</a>`;
  if (siaga?.url !== url) return `<p class="kosong">Memuat jadwal.</p>`;
  if (!siaga.data) return `<p class="kosong">Jadwal belum bisa dimuat. ${web}</p>`;
  const p = siagaSekarang(siaga.data);
  if (!p) return `<p class="kosong">Tidak ada piket siaga saat ini. ${web}</p>`;
  return `<p class="redup">Shift ${esc(p.shift)}, sampai ${esc(p.selesai)} WIB</p>${p.regu.length ? `<ul class="kontak">${p.regu.map(r => orang(r.nama, r.area, r.telp)).join("")}</ul>` : ""}
    ${p.koordinator.length ? `<h3>Koordinator</h3><ul class="kontak">${p.koordinator.map(o => orang(o.nama, o.peran, o.telp)).join("")}</ul>` : ""}<p class="web">${web}</p>`;
}
/* Keterangan pendek di tombol kelompok: shift dan jumlah petugas yang sedang bertugas. */
function statusKelompok(k) {
  if (!peran) return { teks: "Perlu PIN", lampu: "kunci" };
  if (!jadwalSiap()) return { teks: "Memuat jadwal", lampu: "" };
  const semua = giliranKini(k), jaga = semua.filter(g => !sehariPenuh(g.s)), dihitung = jaga.length ? jaga : semua;
  const n = dihitung.reduce((a, g) => a + g.regu.reduce((c, r) => c + (r.orang.length || 1), 0), 0), s = dihitung[0]?.s;
  return n ? { teks: `${n} petugas, ${sehariPenuh(s) ? "24 jam" : `sampai ${s.selesai}`}`, lampu: "nyala" } : { teks: semua.length ? "Belum diisi" : "Tidak ada shift", lampu: "" };
}
function statusSiaga(url) {
  if (siaga?.url !== url) return { teks: "Memuat jadwal", lampu: "" };
  const p = siaga.data && siagaSekarang(siaga.data);
  return p ? { teks: `${p.koordinator.length + p.regu.length} petugas, sampai ${p.selesai}`, lampu: "nyala" } : { teks: siaga.data ? "Tidak ada siaga" : "Belum bisa dimuat", lampu: "" };
}
const TOMBOL_PIKET = { yantek: ["Yantek", "alat"], gangguan: ["Dinas Gangguan", "petir"], siaga: ["Piket Siaga", "perisai"], satpam: ["Satpam", "orang"] };
function bagianPiket() {
  const url = alamatSiaga(publik), daftar = ["yantek", "gangguan", "siaga", "satpam"].filter(id => nyala(id) && (id !== "siaga" || url));
  if (!daftar.length) return "";
  const status = Object.fromEntries(daftar.map(id => [id, id === "siaga" ? statusSiaga(url) : statusKelompok(KELOMPOK.find(k => k.id === id))]));
  /* yang terbuka lebih dulu: kelompok yang jadwalnya sudah ada isinya */
  const dipilih = daftar.includes(pilihPiket) ? pilihPiket : daftar.find(id => status[id].lampu === "nyala") || (!peran && daftar.includes("siaga") ? "siaga" : daftar[0]);
  const kel = KELOMPOK.find(k => k.id === dipilih);
  const isi = dipilih === "siaga" ? isiSiaga(url) : peran ? isiKelompok(kel) : `<div class="kosong"><p>Nama petugas ${esc(kel.nama)} terbuka setelah masuk dengan PIN.</p><button class="tbl" data-aksi="masuk">Masuk</button></div>`;
  return `<section aria-labelledby="jdlPiket"><h2 id="jdlPiket">Piket sekarang</h2><div class="piket"><div class="piket-pilih">${daftar.map((id, i) => {
    const s = status[id];
    return `<button type="button" class="w${i}" data-aksi="piket" data-id="${id}" aria-pressed="${id === dipilih}"><span class="bulat">${ikon(TOMBOL_PIKET[id][1])}</span><span><b>${TOMBOL_PIKET[id][0]}</b><small><i class="lampu ${s.lampu}"></i>${esc(s.teks)}</small></span></button>`;
  }).join("")}</div><div class="piket-isi">${isi}</div></div></section>`;
}
function bagianPengumuman() {
  if (!peran || !nyala("pengumuman")) return "";
  const p = pengumuman.filter(x => x.sampai >= hariIni()).sort((a, b) => a.sampai.localeCompare(b.sampai));
  return `<section class="kartu" aria-labelledby="jdlUmum"><div class="kepala"><h2 id="jdlUmum">Pengumuman</h2>${manajer() ? `<a class="tlink" href="admin.html#pengumuman">Tulis</a>` : ""}</div>
    ${p.length ? `<ul class="umum">${p.map(x => `<li><h3>${esc(x.judul)}</h3><p>${esc(x.isi)}</p><small>Berlaku sampai ${tglPendek(Date.parse(x.sampai + "T12:00:00+07:00"))}</small></li>`).join("")}</ul>` : `<p class="kosong">Tidak ada pengumuman yang berlaku.</p>`}</section>`;
}

/* ---------- daftar temuan ---------- */
const GRUP = [["terbuka", "Terbuka"], ["lewat", "Lewat target"], ["kendala", "Terkendala"], ["arsip", "Sudah ditutup"]];
function isiDaftar() {
  let t = saring.grup === "arsip" ? arsip : temuan;
  if (!t) return `<p class="kosong">Memuat temuan.</p>`;
  if (saring.grup === "lewat") t = t.filter(lewat);
  if (saring.grup === "kendala") t = t.filter(x => x.status === "Terkendala");
  const q = saring.cari.toLowerCase().split(/\s+/).filter(Boolean);
  t = t.filter(x => (!saring.penyulang || x.penyulang === saring.penyulang) &&
    q.every(k => `${x.jenis} ${x.uraian} ${x.lokasi} ${x.penyulang} ${x.pelapor} ${x.pj} ${x.id}`.toLowerCase().includes(k)));
  if (saring.grup !== "arsip") t = [...t].sort(urut);
  const lagi = saring.grup === "arsip" && arsip.length >= batasArsip ? `<button class="tbl" data-aksi="arsip-lagi">Muat lebih banyak</button>` : "";
  return (t.length ? t.map(baris).join("") : `<p class="kosong">${saring.cari || saring.penyulang ? "Tidak ada yang cocok dengan pencarian." : "Tidak ada temuan di kelompok ini."}</p>`) + lagi;
}
function halamanTemuan() {
  if (!peran) return `<div class="lebar hal"><h1>Temuan lapangan</h1>${perluPerhatian()}</div>`;
  const pyl = [...new Set([...umum.penyulang, ...[...(temuan || []), ...(arsip || [])].map(t => t.penyulang)].filter(Boolean))].sort();
  return `<div class="lebar hal"><div class="kepala"><h1>Temuan lapangan</h1><button class="tbl" data-aksi="rekap">${IKON.wa} Bagikan rekap</button></div>
    <div class="saring"><input id="cari" type="search" placeholder="Cari lokasi, jenis, atau nama" aria-label="Cari temuan" value="${esc(saring.cari)}">
    <select id="pilihPyl" aria-label="Penyulang"><option value="">Semua penyulang</option>${pyl.map(p => `<option${p === saring.penyulang ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></div>
    <div class="pilih" role="group" aria-label="Kelompok temuan">${GRUP.map(([k, n]) => `<button type="button" data-grup="${k}" aria-pressed="${k === saring.grup}">${n}</button>`).join("")}</div>
    <div class="daftar" id="daftar">${isiDaftar()}</div></div>`;
}
async function muatArsip() {
  try { arsip = await db.arsip(batasArsip); } catch (e) { arsip = arsip || []; pesan(artiGalat(e), true); }
  if ($("#daftar")) $("#daftar").innerHTML = isiDaftar();
}

/* ---------- gambar halaman ---------- */
const rute = () => location.hash.replace(/^#\/?/, "").split("/");
let gambarTerakhir = "";
function gambar() {
  const hal = rute()[0] === "temuan" ? "temuan" : "beranda";
  const fokusCari = document.activeElement?.id === "cari" && hal === "temuan";
  const html = hal === "temuan" ? halamanTemuan() : beranda();
  if (html !== gambarTerakhir) {
    if (fokusCari) $("#daftar").innerHTML = isiDaftar();
    else {
      const rinci = [...document.querySelectorAll("#isi details[open]")].map(d => d.dataset.rinci);
      $("#isi").innerHTML = html;
      document.querySelectorAll("#isi details").forEach(d => { d.open = rinci.includes(d.dataset.rinci); });
    }
    gambarTerakhir = html;
  }
  document.querySelectorAll("[data-menu]").forEach(a => a.dataset.menu === hal ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $("#tombolAkun").textContent = peran ? nama().split(" ")[0] || NAMA_PERAN[peran] : "Masuk";
  document.body.classList.toggle("tanpa-lapor", !peran);
  document.body.dataset.hal = hal;
  gambarJam();
  gambarStatus();
}
/* jam dan warna langit tidak ikut menggambar ulang halaman */
function gambarJam() {
  const j = $("[data-jam]"); if (j) j.textContent = jamDinding();
  if (document.body.dataset.langit === waktuLangit()) return;
  document.body.dataset.langit = waktuLangit();
  $("meta[name=theme-color]").content = getComputedStyle(document.body).getPropertyValue("--l1").trim();
}
function gambarStatus() {
  const tunda = (temuan || []).filter(t => t.menunggu).length;
  const b = [];
  if (!navigator.onLine) b.push("Tanpa sinyal, menampilkan data terakhir");
  else if (MODE_COBA) b.push("Mode coba");
  else if (peran) b.push(dariCache ? "Menyambung ke database" : "Tersambung");
  else b.push("Belum masuk");
  if (tunda) b.push(`${tunda} perubahan menunggu dikirim`);
  if (antre && !MODE_COBA) b.push(FOTO_URL ? `${antre} foto menunggu dikirim` : `${antre} foto tertahan karena penyimpanan foto belum dipasang`);
  $("#status").textContent = b.join(". ") + ".";
}

/* ---------- dialog ---------- */
const kepala = (id, judul) => `<div class="dlg-atas"><h2 id="${id}">${judul}</h2><button type="button" data-aksi="tutup" aria-label="Tutup">${IKON.tutup}</button></div>`;
const buka = d => { if (!d.open) d.showModal(); };

function dialogMasuk(lanjut) {
  setelahMasuk = lanjut || null;
  const d = $("#dlgMasuk");
  d.innerHTML = kepala("jdlMasuk", "Masuk") + `<form class="dlg-isi isian" data-form="masuk">
    <fieldset><legend>Masuk sebagai</legend><div class="ruas">${Object.entries(NAMA_PERAN).map(([k, n], i) => `<label><input type="radio" name="peran" value="${k}"${i ? "" : " checked"}><span>${n}</span></label>`).join("")}</div></fieldset>
    <div><label class="k" for="mNama">Nama Anda</label><input id="mNama" name="nama" required maxlength="80" autocomplete="name" value="${esc(nama())}" list="orang"><p class="bantu">Dicatat di setiap laporan dan perubahan.</p></div>
    <div><label class="k" for="mPin">PIN</label><input id="mPin" name="pin" type="password" inputmode="numeric" required autocomplete="current-password">${MODE_COBA ? `<p class="bantu">Mode coba menerima PIN apa saja.</p>` : ""}</div>
    ${daftarOrang()}<p class="galat" role="alert"></p><button class="tbl utama">Masuk</button></form>`;
  buka(d);
}
function dialogAkun() {
  const d = $("#dlgMasuk");
  d.innerHTML = kepala("jdlMasuk", "Akun di perangkat ini") + `<form class="dlg-isi isian" data-form="nama">
    <p>Masuk sebagai ${NAMA_PERAN[peran]}.</p>
    <div><label class="k" for="mNama">Nama Anda</label><input id="mNama" name="nama" required maxlength="80" value="${esc(nama())}"></div>
    <div class="dlg-aksi"><button class="tbl utama">Simpan nama</button><button class="tbl" type="button" data-aksi="keluar">Keluar</button></div></form>`;
  buka(d);
}
const daftarOrang = () => `<datalist id="orang">${[...new Set([...piket.kontak.map(o => o.nama), ...Object.keys(siaga?.data?.contacts || {})])].map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;

/* ---------- lapor ---------- */
let fotoForm = [];
const pemilihFoto = teks => `<label class="ambil">${IKON.kamera}<span>${teks}</span><input type="file" accept="image/*" multiple data-foto></label><div class="kecilfoto" data-pratinjau></div>`;
function gambarFotoForm(form) {
  $("[data-pratinjau]", form).innerHTML = fotoForm.map((f, i) => `<span><img src="${f.src}" alt="Foto ${i + 1}"><button type="button" data-buang="${i}" aria-label="Buang foto ${i + 1}">${IKON.tutup}</button></span>`).join("");
}
function bersihFoto() { fotoForm.forEach(f => URL.revokeObjectURL(f.src)); fotoForm = []; }

function dialogLapor() {
  if (!peran) return dialogMasuk(dialogLapor);
  const d = $("#dlgLapor");
  bersihFoto();
  const t = umum.target;
  d.innerHTML = kepala("jdlLapor", "Lapor temuan") + `<form class="dlg-isi isian" data-form="lapor">
    <fieldset><legend>Foto</legend>${pemilihFoto("Ambil atau pilih foto")}</fieldset>
    <div><label class="k" for="lJenis">Jenis temuan</label><select id="lJenis" name="jenis" required><option value="">Pilih jenis</option>${umum.jenis.map(j => `<option>${esc(j)}</option>`).join("")}</select></div>
    <fieldset><legend>Tingkat</legend><div class="ruas">${Object.keys(BOBOT).map(k => `<label class="${k}"><input type="radio" name="tingkat" value="${k}" required><span>${k}<small>target ${Number(t[k])} hari</small></span></label>`).join("")}</div></fieldset>
    <div><label class="k" for="lUraian">Apa yang ditemukan</label><textarea id="lUraian" name="uraian" required maxlength="1000" placeholder="Contoh: dahan durian menyentuh kabel fasa T"></textarea></div>
    <div><label class="k" for="lLokasi">Lokasi</label><input id="lLokasi" name="lokasi" required maxlength="200" placeholder="Desa, patokan, atau nomor tiang">
      <p class="bantu"><button type="button" class="tlink" data-aksi="gps">Tambahkan titik GPS</button> <span data-gps></span></p></div>
    <div class="dua-isian"><div><label class="k" for="lPyl">Penyulang</label><input id="lPyl" name="penyulang" maxlength="60" list="pyl" placeholder="Boleh kosong"><datalist id="pyl">${umum.penyulang.map(p => `<option value="${esc(p)}">`).join("")}</datalist></div>
    <div><label class="k" for="lPelapor">Pelapor</label><input id="lPelapor" name="pelapor" required maxlength="80" value="${esc(nama())}"></div></div>
    <p class="galat" role="alert"></p><button class="tbl utama">Kirim laporan</button></form>`;
  buka(d);
}
async function kirimLapor(form) {
  const f = Object.fromEntries(new FormData(form)), n = Date.now(), id = idBaru(), blobs = fotoForm.map(x => x.blob);
  if (!f.uraian.trim() || !f.lokasi.trim() || !f.pelapor.trim()) throw new Error("Uraian, lokasi, dan pelapor harus diisi.");
  if (!blobs.length && !form.dataset.tanpaFoto) { form.dataset.tanpaFoto = 1; throw new Error("Belum ada foto. Tambahkan foto, atau tekan Kirim laporan sekali lagi untuk mengirim tanpa foto."); }
  const d = {
    jenis: f.jenis, uraian: f.uraian.trim(), tingkat: f.tingkat, lokasi: f.lokasi.trim(), penyulang: f.penyulang.trim(),
    gps: form.dataset.gps ? JSON.parse(form.dataset.gps) : null, pelapor: f.pelapor.trim(), dibuat: n, batas: n + Number(umum.target[f.tingkat]) * HARI,
    status: "Baru", pj: "", kendala: "", hasil: "", penyelesai: "", fotoSebelum: [], fotoSesudah: [],
    jumlahFotoSebelum: blobs.length, jumlahFotoSesudah: 0, riwayat: [{ w: n, oleh: f.pelapor.trim(), aksi: "Dilaporkan", ket: "" }]
  };
  const pids = await antrekan(id, "fotoSebelum", blobs);
  if (await tulis(db.buatTemuan(id, d), "Laporan terkirim.")) { $("#dlgLapor").close(); bersihFoto(); location.hash = "#/temuan/" + id; kirimFoto(); }
  else await batalAntre(pids);
}

/* ---------- rincian ---------- */
async function bukaTemuan(id) {
  let t = (temuan || []).find(x => x.id === id) || (arsip || []).find(x => x.id === id);
  if (!t) { try { t = await db.satuTemuan(id); } catch (e) { pesan(artiGalat(e), true); } }
  if (rute()[1] !== id) return;
  if (!t) { pesan("Temuan itu tidak ditemukan.", true); location.hash = "#/temuan"; return; }
  terbuka = t; formKerja = "";
  await gambarTemuan(); buka($("#dlgTemuan"));
}
async function setFoto(t, kolom, judul, total) {
  const lok = (await fotoLokal(t.id)).filter(f => f.kolom === kolom), ada = t[kolom] || [];
  const kurang = Math.max(0, total - ada.length - lok.length);
  if (!ada.length && !lok.length && !kurang) return "";
  return `<div class="fotoset"><h3>${judul}</h3><div class="foto">
    ${ada.map((id, i) => `<a href="${esc(srcDrive(id))}" target="_blank" rel="noopener"><img src="${esc(srcDrive(id))}" data-drive="${esc(id)}" alt="${judul} ${i + 1}" loading="lazy" referrerpolicy="no-referrer"></a>`).join("")}
    ${lok.map((f, i) => `<a href="${f.src}" target="_blank"><img src="${f.src}" alt="${judul}, tersimpan di perangkat ini ${i + 1}"></a>`).join("")}
    ${kurang ? `<span class="tunggu">${kurang} foto belum terkirim dari HP petugas</span>` : ""}</div></div>`;
}
async function gambarTemuan() {
  const t = terbuka, d = $("#dlgTemuan"), buka = TERBUKA.includes(t.status);
  const [sebelum, sesudah] = await Promise.all([setFoto(t, "fotoSebelum", "Foto temuan", t.jumlahFotoSebelum), setFoto(t, "fotoSesudah", "Foto sesudah dikerjakan", t.jumlahFotoSesudah)]);
  if (terbuka !== t) return;
  const f = (a, b) => b ? `<dt>${a}</dt><dd>${b}</dd>` : "";
  d.innerHTML = kepala("jdlTemuan", esc(t.jenis)) + `<div class="dlg-isi">
    <div class="tanda"><span class="tk ${esc(t.tingkat)}">${esc(t.tingkat)}</span>${sisa(t)}</div>
    <p class="uraian">${esc(t.uraian)}</p>
    ${t.status === "Terkendala" ? `<p class="kendala"><b>Kendala:</b> ${esc(t.kendala)}</p>` : ""}
    <dl class="fakta">${f("Lokasi", esc(t.lokasi) + (t.gps ? ` <a href="https://www.google.com/maps?q=${Number(t.gps.lat)},${Number(t.gps.lng)}" target="_blank" rel="noopener">Buka di peta</a>` : ""))}
      ${f("Penyulang", esc(t.penyulang))}${f("Pelapor", `${esc(t.pelapor)}, ${tglJam(t.dibuat)}`)}${buka ? f("Target", tglJam(t.batas)) : ""}
      ${f("Dikerjakan oleh", esc(t.pj))}${t.status === "Selesai" ? f("Hasil", esc(t.hasil)) + f("Diselesaikan", esc(t.penyelesai)) : ""}${f("Kode", esc(t.id))}</dl>
    ${sebelum}${sesudah}
    <div class="kerja" id="kerja">${bagianKerja(t)}</div>
    <div class="jejak"><h3>Riwayat</h3><ol>${t.riwayat.map(r => `<li>${esc(r.aksi)} oleh ${esc(r.oleh)}${r.ket ? `: ${esc(r.ket)}` : ""}<small>${tglJam(r.w)}</small></li>`).join("")}</ol></div></div>`;
}
function bagianKerja(t) {
  const tutup = `<button class="tbl" type="button" data-kerja="">Batal</button><p class="galat" role="alert"></p>`;
  const isi = (n, l, v = "", a = "") => `<div><label class="k" for="k-${n}">${l}</label><input id="k-${n}" name="${n}" required maxlength="300" value="${esc(v)}" ${a}></div>`;
  const form = (jenis, badan, tombol) => `<form class="isian" data-form="kerja" data-jenis="${jenis}">${badan}<div class="dlg-aksi"><button class="tbl utama">${tombol}</button>${tutup}</div></form>`;
  switch (formKerja) {
    case "kerjakan": return form("kerjakan", isi("pj", "Dikerjakan oleh", t.pj || nama()), "Mulai kerjakan");
    case "kendala": return form("kendala", isi("kendala", "Apa kendalanya", t.kendala, 'list="kendalaUmum"') + `<datalist id="kendalaUmum"><option value="Menunggu jadwal padam"><option value="Menunggu material"><option value="Menunggu izin pemilik"><option value="Akses jalan sulit"></datalist>`, "Tandai terkendala");
    case "selesai": return form("selesai", `<fieldset><legend>Foto sesudah dikerjakan (wajib)</legend>${pemilihFoto("Ambil atau pilih foto")}</fieldset>` + isi("hasil", "Apa yang dikerjakan") + isi("penyelesai", "Diselesaikan oleh", t.pj || nama()), "Selesaikan");
    case "tingkat": return form("tingkat", `<fieldset><legend>Tingkat baru</legend><div class="ruas">${Object.keys(BOBOT).map(k => `<label class="${k}"><input type="radio" name="tingkat" value="${k}"${k === t.tingkat ? " checked" : ""}><span>${k}<small>target ${Number(umum.target[k])} hari</small></span></label>`).join("")}</div><p class="bantu">Target dihitung ulang dari tanggal laporan.</p></fieldset>`, "Ubah tingkat");
    case "batalkan": return form("batalkan", isi("alasan", "Alasan dibatalkan", "", 'placeholder="Contoh: laporan ganda"'), "Batalkan temuan");
    case "buka": return form("buka", isi("alasan", "Alasan dibuka kembali", "", 'placeholder="Contoh: dahan tumbuh lagi"'), "Buka kembali");
  }
  const tb = (k, n, c = "") => `<button class="tbl ${c}" type="button" data-kerja="${k}">${n}</button>`;
  const wa = `<button class="tbl" type="button" data-aksi="bagikan">${IKON.wa} Bagikan</button>`;
  if (!TERBUKA.includes(t.status)) return `<div class="dlg-aksi" style="margin:0">${t.status === "Selesai" || manajer() ? tb("buka", "Buka kembali") : ""}${wa}</div>`;
  return `<div class="dlg-aksi" style="margin:0">${tb("selesai", "Selesaikan", "utama")}${tb("kerjakan", t.status === "Baru" ? "Kerjakan" : t.status === "Terkendala" ? "Lanjutkan" : "Ganti petugas")}${tb("kendala", t.status === "Terkendala" ? "Ubah kendala" : "Terkendala")}${wa}
    ${manajer() ? tb("tingkat", "Ubah tingkat") + tb("batalkan", "Batalkan", "hapus") : ""}</div>`;
}
async function simpanKerja(form) {
  const t = terbuka, f = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])), n = Date.now();
  if (Object.values(f).some(v => v === "")) throw new Error("Isian tidak boleh kosong.");
  let patch, aksi, ket = "", oleh = nama(), kabar, pids = [];
  switch (form.dataset.jenis) {
    case "kerjakan": patch = { status: "Dikerjakan", pj: f.pj, kendala: "" }; aksi = "Dikerjakan"; ket = "petugas " + f.pj; kabar = "Status menjadi Dikerjakan."; break;
    case "kendala": patch = { status: "Terkendala", kendala: f.kendala }; aksi = "Terkendala"; ket = f.kendala; kabar = "Ditandai terkendala."; break;
    case "selesai":
      if (!fotoForm.length) throw new Error("Tambahkan foto sesudah dikerjakan.");
      patch = { status: "Selesai", hasil: f.hasil, penyelesai: f.penyelesai, kendala: "", ditutup: n, jumlahFotoSesudah: t.jumlahFotoSesudah + fotoForm.length };
      aksi = "Selesai"; ket = f.hasil; oleh = f.penyelesai; kabar = "Temuan diselesaikan.";
      pids = await antrekan(t.id, "fotoSesudah", fotoForm.map(x => x.blob)); break;
    case "tingkat": patch = { tingkat: f.tingkat, batas: t.dibuat + Number(umum.target[f.tingkat]) * HARI }; aksi = "Tingkat diubah"; ket = `${t.tingkat} menjadi ${f.tingkat}`; kabar = "Tingkat diubah."; break;
    case "batalkan": patch = { status: "Dibatalkan", ditutup: n }; aksi = "Dibatalkan"; ket = f.alasan; kabar = "Temuan dibatalkan."; break;
    case "buka": patch = { status: "Baru", ditutup: null, kendala: "" }; aksi = "Dibuka kembali"; ket = f.alasan; kabar = "Temuan dibuka kembali."; break;
  }
  const catatan = { w: n, oleh, aksi, ket };
  if (!await tulis(db.ubahTemuan(t.id, patch, catatan), kabar)) { await batalAntre(pids); return; }
  bersihFoto(); formKerja = ""; arsip = null;
  const baru = { ...t, ...patch, riwayat: [...t.riwayat, catatan] };
  if (patch.ditutup === null) delete baru.ditutup;
  terbuka = baru; await gambarTemuan(); $("#dlgTemuan").scrollTop = 0;
  if (saring.grup === "arsip") muatArsip();
  kirimFoto();
}
async function kirimFoto() {
  if (!db) return;
  const g = await kirimAntrean(db);
  antre = await jumlahAntre();
  if (g) pesan(`Foto belum terkirim: ${g}`, true);
  gambarStatus();
}

/* ---------- WhatsApp ---------- */
const kirimWa = teks => open("https://wa.me/?text=" + encodeURIComponent(teks), "_blank", "noopener");
const alamatTemuan = id => location.href.split("#")[0] + "#/temuan/" + id;
function bagikan(t) {
  kirimWa([`*Temuan ${t.tingkat}: ${t.jenis}*`, t.uraian, `Lokasi: ${tempat(t)}`, t.gps ? `Peta: https://www.google.com/maps?q=${t.gps.lat},${t.gps.lng}` : "",
    `Status: ${t.status}${t.status === "Terkendala" ? ` (${t.kendala})` : ""}`, TERBUKA.includes(t.status) ? `Target: ${tglJam(t.batas)}` : "", `Pelapor: ${t.pelapor}`, alamatTemuan(t.id)].filter(Boolean).join("\n"));
}
function rekap() {
  if (!temuan) return;
  const h = hitung(), t = [...temuan].sort(urut), maks = 15;
  kirimWa([`*Rekap temuan ULP Gunungsitoli*`, tglPanjang(Date.now()), "", `Terbuka ${h.semua}, bahaya ${h.bahaya}, lewat target ${h.lewat}, terkendala ${h.kendala}`, "",
    ...t.slice(0, maks).map((x, i) => `${i + 1}. [${x.tingkat}] ${x.jenis}, ${tempat(x)}. ${x.status}${x.kendala ? ` (${x.kendala})` : ""}, ${lewat(x) ? "lewat" : "sisa"} ${lama(Math.abs(x.batas - Date.now()))}`),
    t.length > maks ? `dan ${t.length - maks} temuan lainnya` : "", "", location.href.split("#")[0]].join("\n"));
}

/* ---------- kejadian ---------- */
document.addEventListener("click", async e => {
  const g = e.target.closest("[data-grup]");
  if (g) {
    saring.grup = g.dataset.grup;
    if (saring.grup === "arsip" && !arsip) muatArsip();
    if (rute()[0] === "temuan") gambar();
    return;
  }
  const b = e.target.closest("[data-buang]");
  if (b) { const form = b.closest("form"); URL.revokeObjectURL(fotoForm.splice(+b.dataset.buang, 1)[0].src); gambarFotoForm(form); return; }
  const k = e.target.closest("[data-kerja]");
  if (k) { formKerja = k.dataset.kerja; bersihFoto(); $("#kerja").innerHTML = bagianKerja(terbuka); $("#kerja input, #kerja button")?.focus(); return; }
  const a = e.target.closest("[data-aksi]");
  if (!a) return;
  switch (a.dataset.aksi) {
    case "masuk": dialogMasuk(); break;
    case "akun": peran ? dialogAkun() : dialogMasuk(); break;
    case "keluar": $("#dlgMasuk").close(); await db.keluar(); break;
    case "lapor": dialogLapor(); break;
    case "piket": pilihPiket = a.dataset.id; gambar(); $(`[data-aksi=piket][data-id=${pilihPiket}]`)?.focus({ preventScroll: true }); break;
    case "kategori": dialogKategori(a.dataset.id, a.dataset.kat); break;
    case "tutup": a.closest("dialog").close(); break;
    case "bagikan": bagikan(terbuka); break;
    case "rekap": rekap(); break;
    case "arsip-lagi": batasArsip += 50; muatArsip(); break;
    case "gps": ambilGps(a); break;
  }
});
function ambilGps(tombol) {
  const form = tombol.closest("form"), ket = $("[data-gps]", form);
  if (!navigator.geolocation) { ket.textContent = "Perangkat ini tidak punya GPS."; return; }
  ket.textContent = "Mencari titik...";
  navigator.geolocation.getCurrentPosition(p => {
    form.dataset.gps = JSON.stringify({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), akurasi: Math.round(p.coords.accuracy) });
    tombol.textContent = "Perbarui titik GPS"; ket.textContent = `Titik tersimpan, akurasi ${Math.round(p.coords.accuracy)} m.`;
  }, g => { ket.textContent = g.code === 1 ? "Izin lokasi ditolak. Aktifkan di setelan browser, atau tulis lokasinya saja." : "Titik belum didapat. Coba di tempat terbuka."; },
  { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
}
document.addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, galat = $(".galat", form), tombol = $("button:not([type=button])", form);
  if (galat) galat.textContent = "";
  tombol.disabled = true;
  try {
    const f = new FormData(form), nm = String(f.get("nama") || "").trim();
    switch (form.dataset.form) {
      case "masuk": {
        if (!nm) throw new Error("Isi nama Anda.");
        localStorage.setItem("gusit-nama", nm);
        const l = setelahMasuk; await db.masuk(f.get("peran"), f.get("pin"));
        peran = f.get("peran"); $("#dlgMasuk").close(); gambar(); if (l) l(); break;
      }
      case "nama": if (nm) localStorage.setItem("gusit-nama", nm); $("#dlgMasuk").close(); gambar(); break;
      case "lapor": await kirimLapor(form); break;
      case "kerja": await simpanKerja(form); break;
    }
  } catch (x) { if (galat?.isConnected) { galat.textContent = artiGalat(x); galat.scrollIntoView({ block: "nearest" }); } else pesan(artiGalat(x), true); }
  tombol.disabled = false;
});
document.addEventListener("change", async e => {
  if (e.target.matches("[data-foto]")) {
    const form = e.target.closest("form"), berkas = [...e.target.files]; e.target.value = "";
    for (const b of berkas) {
      if (fotoForm.length >= 5) { pesan("Paling banyak 5 foto sekali kirim.", true); break; }
      try { const blob = await kecilkan(b); fotoForm.push({ blob, src: URL.createObjectURL(blob) }); } catch (x) { pesan(x.message, true); }
    }
    if (form.isConnected) gambarFotoForm(form);
  }
  if (e.target.id === "pilihPyl") { saring.penyulang = e.target.value; $("#daftar").innerHTML = isiDaftar(); }
});
document.addEventListener("input", e => { if (e.target.id === "cari") { saring.cari = e.target.value; $("#daftar").innerHTML = isiDaftar(); } });
document.addEventListener("error", e => {
  const im = e.target;
  if (im.tagName === "IMG" && im.dataset.drive) { im.src = srcDriveCadangan(im.dataset.drive); delete im.dataset.drive; }
}, true);
$("#dlgTemuan").addEventListener("close", () => { terbuka = null; bersihFoto(); if (rute()[1]) history.replaceState(null, "", "#/temuan"); gambar(); });

let halLama = rute()[0];
function pindah() {
  const [hal, id] = rute();
  gambar();
  if (hal !== halLama) { scrollTo(0, 0); halLama = hal; }
  if (id && peran && db) { if (terbuka?.id !== id) bukaTemuan(decodeURIComponent(id)); }
  else if (id && !peran && siapMasuk) dialogMasuk();
  else if (!id && $("#dlgTemuan").open) $("#dlgTemuan").close();
}
addEventListener("hashchange", pindah);
addEventListener("online", () => { gambarStatus(); kirimFoto(); muatSiaga(); });
addEventListener("offline", gambarStatus);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { pantauBulan(); gambar(); kirimFoto(); perbaruiLogo(publik.tautan, gambar); } });
setInterval(() => { if (!document.hidden) { pantauBulan(); gambar(); } }, 60000);
setInterval(() => { if (!document.hidden) muatSiaga(); }, 1800000);
setInterval(kirimFoto, 180000);
setInterval(gambarJam, 5000);
document.querySelectorAll("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d && d.id === "dlgLink") d.close(); }));

/* ---------- mulai ---------- */
async function muatSiaga() {
  const url = alamatSiaga(publik);
  if (!url || !nyala("siaga")) return;
  let data;
  try { data = await ambilJadwal(url); }
  catch { data = [siaga, simpanan("gusit-siaga")].find(x => x?.data && x.url === url)?.data || null; }
  if (alamatSiaga(publik) !== url) return; /* alamatnya sudah diganti */
  siaga = { url, data };
  if (data) simpanan("gusit-siaga", siaga);
  gambar();
}
/* Jadwal hari ini dan kemarin, karena shift malam bisa melewati pergantian bulan. */
function pantauBulan() {
  if (!peran || !db) return;
  const perlu = new Set(duaHari(Date.now()).map(t => t.slice(0, 7)));
  for (const b of Object.keys(stopBulan)) if (!perlu.has(b)) { stopBulan[b](); delete stopBulan[b]; delete bulan[b]; }
  for (const b of perlu) stopBulan[b] ||= db.pantauJadwal(b, d => { bulan[b] = d?.isi || {}; gambar(); }, e => pesan(artiGalat(e), true));
}let siapMasuk = false;
function mulaiPantau() {
  berhenti.forEach(f => f()); berhenti = [];
  Object.values(stopBulan).forEach(f => f()); stopBulan = {}; bulan = {};
  temuan = null; arsip = null; pengumuman = []; piket = lengkapiPiket(null); piketSiap = false;
  if (!peran) return;
  pantauBulan();
  const galat = e => pesan(artiGalat(e), true);
  berhenti = [
    db.pantauUmum(d => { umum = { ...UMUM_AWAL, ...d }; gambar(); }, galat),
    db.pantauPiket(d => { piket = lengkapiPiket(d); piketSiap = true; gambar(); }, galat),
    db.pantauPengumuman(hariIni(), d => { pengumuman = d; gambar(); }, galat),
    db.pantauTemuan((d, cache) => {
      temuan = d; dariCache = cache; gambar();
      const b = terbuka && d.find(x => x.id === terbuka.id);
      if (b && !formKerja && JSON.stringify(b) !== JSON.stringify(terbuka)) { terbuka = b; gambarTemuan(); }
    }, galat)
  ];
}
$("#pitaCoba").hidden = !MODE_COBA;
gambar();
try {
  db = await bukaData();
  db.pantauPublik(d => {
    publik = lengkapiPublik(d); simpanan("gusit-publik", publik); gambar(); perbaruiLogo(publik.tautan, gambar);
    if (alamatSiaga(publik) !== siaga?.url) muatSiaga();
  }, () => {});
  let peranLama;
  db.pantauMasuk(p => {
    peran = p; siapMasuk = true;
    if (p !== peranLama) { peranLama = p; mulaiPantau(); if (!p && $("#dlgTemuan").open) $("#dlgTemuan").close(); }
    pindah(); kirimFoto();
  });
} catch (e) {
  $("#status").textContent = navigator.onLine ? "Database gagal dimuat. Periksa config.js, lalu muat ulang halaman." : "Tanpa sinyal. Link aplikasi tetap bisa dibuka.";
  console.error(e);
}
if ("serviceWorker" in navigator && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register("sw.js");
