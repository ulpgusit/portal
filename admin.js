/* Halaman admin: kartu beranda, link, pengumuman, pengaturan, dan cadangan. Bagian piket ada di admin-piket.js. */
import { UMUM_AWAL } from "./config.js";
import { bukaData, MODE_COBA } from "./data.js";
import { $, esc, urlAman, hariIni, tglPendek, idBaru, pesan, tulis, artiGalat, IKON, IKON_LINK, ikon, KARTU, kartuNyala, lengkapiPublik, perKategori, logoLink, gambarLogo, aplikasiKita, bukaDalam } from "./util.js";
import { pasang, terimaPiket, berhentiPiket, tabPiket, aksiPiket, kirimPiket } from "./admin-piket.js";

let db, peran = null, publik = lengkapiPublik(null), umum = UMUM_AWAL, pengumuman = [], berhenti = [], siap = false, yakin = "", belum = new Set();
const TAB = [["kartu", "Kartu beranda"], ["piket", "Piket"], ["link", "Link"], ["pengumuman", "Pengumuman"], ["pengaturan", "Pengaturan"], ["cadangan", "Cadangan"]];
const tabBoleh = () => peran === "admin" ? TAB : TAB.filter(t => t[0] === "pengumuman");
let tab = location.hash.slice(1);

function gambar() {
  $("#keluar").hidden = !peran;
  const m = $("#isi");
  if (!siap) return;
  if (peran !== "admin" && peran !== "manajer") {
    m.innerHTML = `<h1>Admin portal</h1><form class="isian" data-form="masuk" style="max-width:420px;margin-top:20px">
      ${peran ? "<p>Anda masuk sebagai petugas. Halaman ini untuk admin dan Manajer atau TL.</p>" : ""}
      <fieldset><legend>Masuk sebagai</legend><div class="ruas"><label><input type="radio" name="peran" value="admin" checked><span>Admin</span></label><label><input type="radio" name="peran" value="manajer"><span>Manajer atau TL</span></label></div></fieldset>
      <div><label class="k" for="pin">PIN</label><input id="pin" name="pin" type="password" inputmode="numeric" required autocomplete="current-password">${MODE_COBA ? `<p class="bantu">Mode coba menerima PIN apa saja.</p>` : ""}</div>
      <p class="galat" role="alert"></p><button class="tbl utama">Masuk</button></form>`;
    return;
  }
  if (belum.size) { m.innerHTML = `<h1>Admin portal</h1><p class="kosong">Memuat pengaturan dari database. Bila lama, periksa sinyal.</p>`; return; }
  if (!tabBoleh().some(t => t[0] === tab)) tab = tabBoleh()[0][0];
  m.innerHTML = `<h1>Admin portal</h1><div class="pilih" role="group" aria-label="Bagian admin">${tabBoleh().map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join("")}</div>
    ${{ kartu: tabKartu, piket: tabPiket, link: tabLink, pengumuman: tabPengumuman, pengaturan: tabPengaturan, cadangan: tabCadangan }[tab]()}`;
}

/* ---------- kartu beranda ---------- */
const tabKartu = () => `<h2>Kartu beranda</h2><p class="redup">Matikan kartu yang sedang tidak diperlukan. Isinya tidak hilang, dan perubahan langsung berlaku untuk semua orang.</p>
  <ul class="atur polos" style="margin-top:14px">${KARTU.map(([id, n]) => { const on = kartuNyala(publik, id); return `<li><b id="kt-${id}">${n}</b><button type="button" class="saklar" role="switch" aria-checked="${on}" aria-labelledby="kt-${id}" data-aksi="kartu" data-id="${id}"><i></i><span>${on ? "ON" : "OFF"}</span></button></li>`; }).join("")}</ul>`;

/* ---------- link ---------- */
const DAFTAR = [["tautan", "Daftar Aplikasi"], ["administrasi", "Administrasi Teknik"]];
const semuaLink = () => DAFTAR.flatMap(([k]) => publik[k] || []);
const kotak = (aksi, id, isi, label, mati) => `<button class="tbl kotak" type="button" data-aksi="${aksi}" data-id="${esc(id)}" aria-label="${esc(label)}"${mati ? " disabled" : ""}>${isi}</button>`;
const tabLink = () => `<p class="redup">Urutan di sini sama dengan urutan di beranda. Daftar ini terlihat tanpa PIN, jadi batasi dokumen rahasia lewat pengaturan berbagi di Google Drive.</p>` + DAFTAR.map(([k, n]) => {
  const t = publik[k] || [];
  return `<section style="margin-top:26px"><div class="kepala"><h2>${n}</h2><button class="tbl utama" type="button" data-aksi="link-baru" data-id="${k}">${IKON.tambah} Tambah link</button></div>
    ${t.length ? perKategori(t).map(([kat, isi]) => `${t.some(l => l.kat) ? `<h3 class="kat">${esc(kat || "Lainnya")}</h3>` : ""}<ul class="atur">${isi.map((l, i) => `<li><span class="muka${l.tampil === false ? " mati" : ""}">${logoLink(l) ? gambarLogo(logoLink(l), 44) : ikon(l.ikon)}</span>
      <div class="${l.tampil === false ? "mati" : ""}"><b>${esc(l.nama)}</b><small>${esc(l.url) || "Alamat belum diisi"}</small>${bukaDalam(l) ? "<small>Dibuka di dalam portal</small>" : ""}${l.tampil === false ? "<small>Disembunyikan dari beranda</small>" : ""}</div>
      <div class="tombol">${kotak("link-naik", l.id, IKON.naik, `Naikkan ${l.nama}`, !i)}${kotak("link-turun", l.id, IKON.turun, `Turunkan ${l.nama}`, i === isi.length - 1)}
      <button class="tbl" type="button" data-aksi="link-ubah" data-id="${esc(l.id)}">Ubah</button><button class="tbl hapus" type="button" data-aksi="link-hapus" data-id="${esc(l.id)}">${yakin === l.id ? "Yakin hapus?" : "Hapus"}</button></div></li>`).join("")}</ul>`).join("") : `<p class="kosong">Belum ada link. Tekan Tambah link untuk mulai.</p>`}</section>`;
}).join("");
const kepala = j => `<div class="dlg-atas"><h2 id="jdlDlg">${j}</h2><button type="button" data-aksi="tutup" aria-label="Tutup">${IKON.tutup}</button></div>`;
function dialogLink(id, di = DAFTAR.find(([k]) => (publik[k] || []).some(x => x.id === id))?.[0]) {
  const l = semuaLink().find(x => x.id === id) || { nama: "", ket: "", url: "", ikon: "tautan", tampil: true };
  $("#dlg").innerHTML = kepala(id ? "Ubah link" : "Tambah link") + `<form class="dlg-isi isian" data-form="link" data-id="${esc(id || "")}">
    <div><label class="k" for="aNama">Nama</label><input id="aNama" name="nama" required maxlength="40" value="${esc(l.nama)}"></div>
    <div><label class="k" for="aUrl">Alamat</label><input id="aUrl" name="url" inputmode="url" maxlength="500" value="${esc(l.url)}" placeholder="https://"><p class="bantu">Salin dari bilah alamat browser saat aplikasinya terbuka.</p></div>
    <div><label class="k" for="aKet">Keterangan singkat</label><input id="aKet" name="ket" maxlength="80" value="${esc(l.ket)}"></div>
    <div><label class="k" for="aDi">Tampil di kartu</label><select id="aDi" name="di">${DAFTAR.map(([k, n]) => `<option value="${k}"${k === di ? " selected" : ""}>${n}</option>`).join("")}</select></div>
    <div><label class="k" for="aKat">Kategori</label><input id="aKat" name="kat" maxlength="40" list="aKatPilih" value="${esc(l.kat)}"><datalist id="aKatPilih">${[...new Set(semuaLink().map(x => x.kat).filter(Boolean))].map(k => `<option value="${esc(k)}">`).join("")}</datalist><p class="bantu">Boleh kosong. Ketik nama baru untuk membuat kategori baru.</p></div>
    <fieldset><legend>Ikon</legend><div class="pilihikon">${IKON_LINK.map(k => `<label><input type="radio" name="ikon" value="${k}" aria-label="${k}"${k === l.ikon ? " checked" : ""}><span>${ikon(k)}</span></label>`).join("")}</div></fieldset>
    <div><label class="k" for="aLogo">Alamat gambar logo</label><input id="aLogo" name="logo" inputmode="url" maxlength="500" value="${esc(l.logo)}" placeholder="https://"><p class="bantu">Boleh kosong. Aplikasi di ulpgusit.github.io otomatis memakai logo situsnya. Yang lain memakai ikon di atas.</p></div>
    <div><label class="centang"><input type="checkbox" name="dalam"${bukaDalam(l) ? " checked" : ""}> Buka di dalam portal</label><p class="bantu">Aplikasi di ulpgusit.github.io selalu bisa. Situs lain bisa menolak, misalnya Google Drive dan aplikasi PLN. Setelah menyimpan, coba buka dari beranda. Bila kosong, matikan lagi.</p></div>
    <label class="centang"><input type="checkbox" name="tampil"${l.tampil === false ? "" : " checked"}> Tampilkan di beranda</label>
    <p class="galat" role="alert"></p><div class="dlg-aksi" style="margin:0"><button class="tbl utama">Simpan link</button><button class="tbl" type="button" data-aksi="tutup">Batal</button></div></form>`;
  $("#dlg").showModal();
}
async function simpanLink(form) {
  const f = Object.fromEntries(new FormData(form));
  let u = f.url.trim();
  if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
  if (u && !(u = urlAman(u))) throw new Error("Alamat tidak dikenali. Contoh yang benar: https://ngasiik.netlify.app/");
  if (f.dalam && u.startsWith("http:") && !aplikasiKita(u)) throw new Error("Alamat http:// tidak bisa dibuka di dalam portal. Matikan pilihan Buka di dalam portal.");
  const logo = f.logo.trim();
  if (logo && !urlAman(logo)) throw new Error("Alamat gambar logo harus diawali https://");
  if (!f.nama.trim()) throw new Error("Isi namanya.");
  const l = { id: form.dataset.id || idBaru(), nama: f.nama.trim(), ket: f.ket.trim(), kat: f.kat.trim(), url: u, ikon: f.ikon || "tautan", tampil: !!f.tampil, dalam: !!f.dalam, ...(logo && { logo }) };
  const baru = {};
  for (const [k] of DAFTAR) {
    const t = [...(publik[k] || [])], i = t.findIndex(x => x.id === l.id);
    if (k === f.di) { if (i < 0) t.push(l); else t[i] = l; } else if (i >= 0) t.splice(i, 1);
    baru[k] = t;
  }
  if (await simpanPublik(baru, "Link disimpan.")) $("#dlg").close();
}
const simpanPublik = (ubah, kabar) => tulis(db.simpanPublik({ ...publik, ...ubah }), kabar);

/* ---------- pengumuman ---------- */
function tabPengumuman() {
  const p = [...pengumuman].sort((a, b) => b.sampai.localeCompare(a.sampai));
  return `<div class="kepala"><h2>Pengumuman</h2><button class="tbl utama" type="button" data-aksi="umum-baru">${IKON.tambah} Tulis pengumuman</button></div>
    <p class="redup">Pengumuman hilang sendiri dari beranda setelah tanggalnya lewat.</p>
    ${p.length ? `<ul class="atur polos" style="margin-top:14px">${p.map(x => `<li><div class="${x.sampai < hariIni() ? "mati" : ""}"><b>${esc(x.judul)}</b><small>${esc(x.isi)}</small><small>${x.sampai < hariIni() ? "Sudah berakhir" : "Berlaku sampai"} ${tglPendek(Date.parse(x.sampai + "T12:00:00+07:00"))}</small></div>
      <div class="tombol"><button class="tbl" type="button" data-aksi="umum-ubah" data-id="${esc(x.id)}">Ubah</button><button class="tbl hapus" type="button" data-aksi="umum-hapus" data-id="${esc(x.id)}">${yakin === x.id ? "Yakin hapus?" : "Hapus"}</button></div></li>`).join("")}</ul>` : `<p class="kosong">Belum ada pengumuman.</p>`}`;
}
function dialogUmum(id) {
  const p = pengumuman.find(x => x.id === id) || { judul: "", isi: "", sampai: hariIni(Date.now() + 2 * 864e5) };
  $("#dlg").innerHTML = kepala(id ? "Ubah pengumuman" : "Tulis pengumuman") + `<form class="dlg-isi isian" data-form="umum" data-id="${esc(id || "")}">
    <div><label class="k" for="uJudul">Judul</label><input id="uJudul" name="judul" required maxlength="120" value="${esc(p.judul)}"></div>
    <div><label class="k" for="uIsi">Isi</label><textarea id="uIsi" name="isi" required maxlength="1000">${esc(p.isi)}</textarea></div>
    <div><label class="k" for="uSampai">Berlaku sampai</label><input id="uSampai" name="sampai" type="date" required min="${hariIni()}" value="${esc(p.sampai)}"></div>
    <p class="galat" role="alert"></p><div class="dlg-aksi" style="margin:0"><button class="tbl utama">Simpan pengumuman</button><button class="tbl" type="button" data-aksi="tutup">Batal</button></div></form>`;
  $("#dlg").showModal();
}

/* ---------- pengaturan ---------- */
function tabPengaturan() {
  const t = umum.target;
  return `<form class="isian" data-form="pengaturan"><h2>Pengaturan</h2>
    <fieldset><legend>Target penyelesaian (hari)</legend><div class="ruas">${["Bahaya", "Segera", "Terjadwal"].map(k => `<div style="flex:1 1 90px"><label class="k" for="t${k}" style="font-weight:500">${k}</label><input id="t${k}" name="t${k}" type="number" min="1" max="365" required value="${Number(t[k])}"></div>`).join("")}</div><p class="bantu">Hanya berlaku untuk laporan baru.</p></fieldset>
    <div><label class="k" for="pJenis">Jenis temuan, satu per baris</label><textarea id="pJenis" name="jenis" rows="8" required>${esc(umum.jenis.join("\n"))}</textarea></div>
    <div><label class="k" for="pPyl">Nama penyulang, satu per baris</label><textarea id="pPyl" name="penyulang" rows="6">${esc(umum.penyulang.join("\n"))}</textarea></div>
    <p class="galat" role="alert"></p><div><button class="tbl utama">Simpan pengaturan</button></div></form>`;
}
const barisUnik = s => [...new Set(s.split("\n").map(x => x.trim().slice(0, 60)).filter(Boolean))];
async function simpanPengaturan(form) {
  const f = Object.fromEntries(new FormData(form)), jenis = barisUnik(f.jenis);
  if (!jenis.length) throw new Error("Isi paling sedikit satu jenis temuan.");
  const u = { jenis, penyulang: barisUnik(f.penyulang), target: { Bahaya: +f.tBahaya, Segera: +f.tSegera, Terjadwal: +f.tTerjadwal } };
  await tulis(db.simpanUmum(u), "Pengaturan disimpan.");
}

/* ---------- cadangan ---------- */
const tabCadangan = () => `<div class="panel"><h2>Unduh cadangan</h2><p>Berisi semua temuan, riwayat, pengumuman, link, dan pengaturan dalam satu file. Foto tidak ikut, karena sudah tersimpan di Google Drive.</p><button class="tbl utama" type="button" data-aksi="unduh">Unduh cadangan</button></div>
  <div class="panel"><h2>Pulihkan dari cadangan</h2><p>Hanya menambahkan data yang hilang. Data yang sudah ada di portal tidak ditimpa. File JSON dari cadangan mingguan di Google Drive juga bisa dipakai.</p>
  <form class="isian" data-form="pulihkan"><div><label class="k" for="cFile">File cadangan (.json)</label><input id="cFile" type="file" name="file" accept=".json,application/json" required></div><p class="galat" role="alert"></p><div><button class="tbl">Pulihkan data yang hilang</button></div></form></div>`;
async function unduh() {
  const isi = { versi: 1, dibuat: new Date().toISOString(), data: await db.semuaData() };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(isi, null, 1)], { type: "application/json" }));
  a.download = `cadangan-portal-${hariIni()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  pesan(`Cadangan diunduh, berisi ${Object.keys(isi.data.temuan).length} temuan.`);
}
async function pulihkan(form) {
  let c;
  try { c = JSON.parse(await form.file.files[0].text()); } catch { throw new Error("File itu bukan cadangan portal."); }
  if (c?.versi !== 1 || !c.data?.temuan) throw new Error("File itu bukan cadangan portal.");
  const ada = await db.semuaData();
  let n = 0, gagal = 0;
  for (const k of ["pengaturan", "pengumuman", "temuan"]) for (const [id, d] of Object.entries(c.data[k] || {})) {
    if (ada[k][id]) continue;
    try { await db.tulisBaru(k, id, d); n++; } catch { gagal++; }
  }
  pesan(gagal ? `${n} data dipulihkan, ${gagal} ditolak database.` : n ? `${n} data dipulihkan.` : "Tidak ada data yang hilang.", !!gagal);
}

/* ---------- kejadian ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-tab]");
  if (t) { tab = t.dataset.tab; yakin = ""; history.replaceState(null, "", "#" + tab); gambar(); return; }
  const a = e.target.closest("[data-aksi]");
  if (!a) return;
  const { aksi, id } = a.dataset, kunci = DAFTAR.find(([k]) => (publik[k] || []).some(l => l.id === id))?.[0];
  const daftar = [...(publik[kunci] || [])], i = daftar.findIndex(l => l.id === id);
  try {
    switch (aksi) {
      case "tutup": $("#dlg").close(); break;
      case "kartu": {
        const on = !kartuNyala(publik, id);
        await simpanPublik({ kartu: { ...publik.kartu, [id]: on } }, `Kartu ${KARTU.find(k => k[0] === id)[1]} ${on ? "dinyalakan" : "dimatikan"}.`);
        document.querySelector(`[data-aksi="kartu"][data-id="${id}"]`)?.focus(); break;
      }
      case "link-baru": dialogLink("", id); break;
      case "link-ubah": dialogLink(id); break;
      case "link-naik": case "link-turun": {
        /* bertukar dengan tetangga di kategori yang sama */
        const arah = aksi === "link-naik" ? -1 : 1;
        let j = i + arah; while (daftar[j] && (daftar[j].kat || "") !== (daftar[i].kat || "")) j += arah;
        if (!daftar[j]) break;
        [daftar[i], daftar[j]] = [daftar[j], daftar[i]];
        await simpanPublik({ [kunci]: daftar }, "Urutan disimpan.");
        document.querySelector(`[data-aksi="${aksi}"][data-id="${CSS.escape(id)}"]`)?.focus(); break;
      }
      /* hapus perlu dua kali tekan */
      case "link-hapus": case "umum-hapus": case "pk-unit-hapus":
        if (yakin !== id) { yakin = id; gambar(); document.querySelector(`[data-aksi="${aksi}"][data-id="${CSS.escape(id)}"]`)?.focus(); setTimeout(() => { if (yakin === id) { yakin = ""; const h = document.querySelector(`[data-aksi="${aksi}"][data-id="${CSS.escape(id)}"]`); if (h) h.textContent = "Hapus"; } }, 4000); break; }
        yakin = "";
        if (aksi === "pk-unit-hapus") await aksiPiket(aksi, id);
        else if (aksi === "link-hapus") await simpanPublik({ [kunci]: daftar.filter(l => l.id !== id) }, "Link dihapus.");
        else await tulis(db.hapusPengumuman(id), "Pengumuman dihapus.");
        break;
      case "umum-baru": dialogUmum(); break;
      case "umum-ubah": dialogUmum(id); break;
      default: if (aksi.startsWith("pk-")) await aksiPiket(aksi, id); break;
      case "unduh": a.disabled = true; try { await unduh(); } finally { a.disabled = false; } break;
    }
  } catch (x) { pesan(artiGalat(x), true); }
});
/* Pilihan "Buka di dalam portal" mengikuti alamat yang diketik, sampai admin mengubahnya sendiri. */
document.addEventListener("input", e => {
  const k = e.target.form?.elements?.dalam;
  if (e.target.name === "dalam") e.target.dataset.dipilih = 1;
  else if (e.target.id === "aUrl" && k && !k.dataset.dipilih) k.checked = aplikasiKita(e.target.value.trim());
});
$("#keluar").addEventListener("click", () => db.keluar());
document.addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, galat = $(".galat", form), tombol = $("button:not([type=button])", form);
  galat.textContent = ""; tombol.disabled = true;
  try {
    switch (form.dataset.form) {
      case "masuk": { const f = new FormData(form); await db.masuk(f.get("peran"), f.get("pin")); if (!localStorage.getItem("gusit-nama")) localStorage.setItem("gusit-nama", f.get("peran") === "admin" ? "Admin" : "Manajer atau TL"); break; }
      case "link": await simpanLink(form); break;
      case "umum": {
        const f = Object.fromEntries(new FormData(form));
        if (!f.judul.trim() || !f.isi.trim()) throw new Error("Judul dan isi harus diisi.");
        if (await tulis(db.simpanPengumuman(form.dataset.id || idBaru(), { judul: f.judul.trim(), isi: f.isi.trim(), sampai: f.sampai, oleh: localStorage.getItem("gusit-nama") || "", dibuat: Date.now() }), "Pengumuman disimpan.")) $("#dlg").close();
        break;
      }
      case "pengaturan": await simpanPengaturan(form); break;
      case "pulihkan": await pulihkan(form); break;
      default: await kirimPiket(form);
    }
  } catch (x) { galat.textContent = artiGalat(x); }
  tombol.disabled = false;
});

/* Perubahan dari perangkat lain tidak boleh menghapus isian yang sedang diketik. */
function gambarAman() { if (["pengaturan", "cadangan", "piket"].includes(tab) && $("#pkKel, [data-form=pengaturan], [data-form=pulihkan]")) return; gambar(); }

$("#pitaCoba").hidden = !MODE_COBA;
try {
  db = await bukaData();
  pasang({ db, publik: () => publik, gambar, yakin: () => yakin, galat: e => pesan(artiGalat(e), true) });
  db.pantauMasuk(p => {
    peran = p; siap = true; berhenti.forEach(f => f()); berhenti = []; berhentiPiket(); belum.clear();
    const galat = e => pesan(artiGalat(e), true);
    if (p === "admin" || p === "manajer") {
      /* Isian baru dibuka setelah data asli datang, supaya isian bawaan tidak tersimpan menimpanya. */
      belum = new Set(p === "admin" ? ["publik", "umum", "piket", "pengumuman"] : ["pengumuman"]);
      const datang = k => { const tadi = belum.size; belum.delete(k); tadi && !belum.size ? gambar() : !belum.size && gambarAman(); };
      berhenti = [
        db.pantauPublik(d => { publik = lengkapiPublik(d); datang("publik"); }, galat),
        db.pantauUmum(d => { umum = { ...UMUM_AWAL, ...d }; datang("umum"); }, galat),
        db.pantauPiket(d => { terimaPiket(d); datang("piket"); }, galat),
        db.pantauPengumuman("", d => { pengumuman = d; datang("pengumuman"); }, galat)
      ];
    }
    gambar();
  });
} catch (e) { $("#isi").innerHTML = `<p class="kosong">Database gagal dimuat. Periksa sinyal dan config.js, lalu muat ulang halaman.</p>`; console.error(e); }
