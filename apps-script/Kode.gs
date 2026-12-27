/**
 * ULP Gusit Portal: penyimpan foto ke Google Drive dan cadangan mingguan ke Google Sheets.
 * Isi tiga Properti skrip dulu (Setelan proyek > Properti skrip):
 *   API_KEY       apiKey dari firebaseConfig
 *   PROJECT_ID    projectId dari firebaseConfig
 *   PIN_CADANGAN  PIN akun cadangan@gusit.portal
 * Lalu jalankan setupAwal sekali.
 */
const FOLDER_UTAMA = "ULP GUSIT PORTAL";
const AKUN_BOLEH = ["petugas@gusit.portal", "manajer@gusit.portal", "admin@gusit.portal"];
const AKUN_CADANGAN = "cadangan@gusit.portal";
const SIMPAN_CADANGAN = 26; // jumlah file JSON mingguan yang disimpan, sekitar setengah tahun

function doGet() { return jawab_({ ok: true, pesan: "Penyimpan foto ULP Gusit Portal aktif." }); }

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.aksi !== "foto") throw new Error("Permintaan tidak dikenali.");
    periksaToken_(b.token);
    return jawab_({ ok: true, fileId: simpanFoto_(b) });
  } catch (x) {
    return jawab_({ ok: false, pesan: x.message });
  }
}
function jawab_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function properti_(n) {
  const v = PropertiesService.getScriptProperties().getProperty(n);
  if (!v) throw new Error("Properti skrip " + n + " belum diisi.");
  return v.trim();
}

/** Hanya HP yang sudah masuk dengan PIN portal yang boleh mengirim foto. */
function periksaToken_(token) {
  if (!token) throw new Error("Belum masuk ke portal.");
  const sidik = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token)));
  const simpan = CacheService.getScriptCache();
  if (simpan.get(sidik)) return;
  const j = panggil_("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(properti_("API_KEY")),
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: token }) });
  const email = j.users && j.users[0] && j.users[0].email;
  if (AKUN_BOLEH.indexOf(email) < 0) throw new Error("Akun ini tidak boleh mengirim foto.");
  simpan.put(sidik, "1", 600);
}

function panggil_(url, opsi) {
  opsi.muteHttpExceptions = true;
  const r = UrlFetchApp.fetch(url, opsi), kode = r.getResponseCode();
  let j = {};
  try { j = JSON.parse(r.getContentText()); } catch (x) { /* jawaban bukan JSON */ }
  if (kode >= 300) throw new Error("Firebase menolak (" + kode + "): " + ((j.error && j.error.message) || "tanpa keterangan"));
  return j;
}

function folder_(induk, nama) {
  const it = induk.getFoldersByName(nama);
  return it.hasNext() ? it.next() : induk.createFolder(nama);
}
function amanNama_(s) { return String(s || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60); }

/** Satu foto per permintaan. pid yang sama tidak membuat file ganda. */
function simpanFoto_(b) {
  const cocok = String(b.dataUrl || "").match(/^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/);
  if (!cocok) throw new Error("Format foto tidak dikenali.");
  if (cocok[1].length > 4000000) throw new Error("Ukuran foto terlalu besar.");
  const id = amanNama_(b.temuanId), pid = amanNama_(b.pid);
  if (!id || !pid) throw new Error("Data foto tidak lengkap.");
  const nama = id + "_" + (b.jenis === "fotoSesudah" ? "sesudah" : "sebelum") + "_" + pid + ".jpg";

  const kunci = LockService.getScriptLock();
  kunci.waitLock(30000);
  try {
    const bulan = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM");
    const foto = folder_(folder_(DriveApp.getRootFolder(), FOLDER_UTAMA), "Foto temuan");
    const lama = foto.searchFiles("title = '" + nama + "'");
    if (lama.hasNext()) return lama.next().getId();
    const diBulan = folder_(foto, bulan), ada = diBulan.getFilesByName(nama);
    const file = ada.hasNext() ? ada.next() : diBulan.createFile(Utilities.newBlob(Utilities.base64Decode(cocok[1]), "image/jpeg", nama));
    // Diperlukan supaya foto tampil di portal. Yang memegang link foto bisa melihatnya.
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getId();
  } finally {
    kunci.releaseLock();
  }
}

// ------------------------------------------------------------------ cadangan

function nilai_(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(nilai_);
  if ("mapValue" in v) return isi_(v.mapValue.fields || {});
  return null;
}
function isi_(f) { const o = {}; Object.keys(f).forEach(function (k) { o[k] = nilai_(f[k]); }); return o; }

function ambilKoleksi_(nama, token) {
  const hasil = {};
  let hal = "";
  do {
    const j = panggil_("https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(properti_("PROJECT_ID")) +
      "/databases/(default)/documents/" + nama + "?pageSize=300" + (hal ? "&pageToken=" + encodeURIComponent(hal) : ""),
      { method: "get", headers: { Authorization: "Bearer " + token } });
    (j.documents || []).forEach(function (d) { hasil[d.name.split("/").pop()] = isi_(d.fields || {}); });
    hal = j.nextPageToken || "";
  } while (hal);
  return hasil;
}

/** Dijalankan otomatis setiap Senin dini hari. Boleh dijalankan manual kapan saja. */
function cadanganMingguan() {
  const m = panggil_("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + encodeURIComponent(properti_("API_KEY")),
    { method: "post", contentType: "application/json", payload: JSON.stringify({ email: AKUN_CADANGAN, password: properti_("PIN_CADANGAN"), returnSecureToken: true }) });
  const data = {};
  ["pengaturan", "pengumuman", "temuan"].forEach(function (n) { data[n] = ambilKoleksi_(n, m.idToken); });

  const folder = folder_(folder_(DriveApp.getRootFolder(), FOLDER_UTAMA), "Cadangan");
  const tgl = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
  folder.createFile("cadangan-portal-" + tgl + ".json", JSON.stringify({ versi: 1, dibuat: new Date().toISOString(), data: data }), "application/json");
  tulisSheet_(folder, data.temuan);
  rapikanLama_(folder);
  Logger.log("Cadangan selesai: " + Object.keys(data.temuan).length + " temuan.");
}

function tulisSheet_(folder, temuan) {
  const it = folder.getFilesByName("Rekap temuan portal");
  let ss;
  if (it.hasNext()) ss = SpreadsheetApp.open(it.next());
  else { ss = SpreadsheetApp.create("Rekap temuan portal"); DriveApp.getFileById(ss.getId()).moveTo(folder); }
  const waktu = function (ms) { return ms ? Utilities.formatDate(new Date(ms), "Asia/Jakarta", "yyyy-MM-dd HH:mm") : ""; };
  const foto = function (a) { return (a || []).map(function (id) { return "https://drive.google.com/file/d/" + id + "/view"; }).join("\n"); };
  const judul = ["Kode", "Dilaporkan", "Jenis", "Tingkat", "Uraian", "Lokasi", "Penyulang", "Koordinat", "Pelapor", "Status", "Target", "Dikerjakan oleh", "Kendala", "Hasil", "Diselesaikan oleh", "Ditutup", "Foto temuan", "Foto sesudah", "Riwayat"];
  const baris = Object.keys(temuan).sort(function (a, b) { return temuan[b].dibuat - temuan[a].dibuat; }).map(function (id) {
    const t = temuan[id];
    return [id, waktu(t.dibuat), t.jenis, t.tingkat, t.uraian, t.lokasi, t.penyulang, t.gps ? t.gps.lat + ", " + t.gps.lng : "", t.pelapor, t.status,
      waktu(t.batas), t.pj, t.kendala, t.hasil, t.penyelesai, waktu(t.ditutup), foto(t.fotoSebelum), foto(t.fotoSesudah),
      (t.riwayat || []).map(function (r) { return waktu(r.w) + " " + r.aksi + " oleh " + r.oleh + (r.ket ? ": " + r.ket : ""); }).join("\n")]
      // teks dari lapangan tidak boleh terbaca sebagai rumus
      .map(function (v) { v = v == null ? "" : String(v); return /^[=+\-@]/.test(v) ? "'" + v : v; });
  });
  const sh = ss.getSheets()[0];
  sh.clearContents();
  const semua = [judul].concat(baris);
  sh.getRange(1, 1, semua.length, judul.length).setNumberFormat("@").setValues(semua);
  sh.setFrozenRows(1);
}

/** File JSON lama dipindah ke Sampah Drive, bukan dihapus permanen. */
function rapikanLama_(folder) {
  const it = folder.searchFiles("title contains 'cadangan-portal-'"), semua = [];
  while (it.hasNext()) semua.push(it.next());
  semua.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); })
    .slice(SIMPAN_CADANGAN).forEach(function (f) { f.setTrashed(true); });
}

/** Jalankan sekali setelah Properti skrip diisi. Sekaligus membuat cadangan pertama. */
function setupAwal() {
  folder_(folder_(DriveApp.getRootFolder(), FOLDER_UTAMA), "Foto temuan");
  cadanganMingguan();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "cadanganMingguan") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("cadanganMingguan").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(2).inTimezone("Asia/Jakarta").create();
  Logger.log("Siap. Cadangan otomatis berjalan setiap Senin dini hari.");
}
