/* Satu-satunya file yang perlu diisi saat memasang portal. Langkahnya ada di PANDUAN.md. */

/* Tempel firebaseConfig dari Firebase Console di sini.
   Selama masih null, portal berjalan dalam MODE COBA: data hanya tersimpan di perangkat ini. */
export const FIREBASE = {
  apiKey: "AIzaSyC2KCqUuGT5Ps0q3gBRui2aCEeAk9lJ6eg",
  authDomain: "ulp-gusit-portal.firebaseapp.com",
  projectId: "ulp-gusit-portal",
  storageBucket: "ulp-gusit-portal.firebasestorage.app",
  messagingSenderId: "450313624109",
  appId: "1:450313624109:web:e1447904e4cb026f0af6a4",
  measurementId: "G-M64T28E1HC"
};
/* Contoh:
export const FIREBASE = {
  apiKey: "AIza...",
  authDomain: "nama-proyek.firebaseapp.com",
  projectId: "nama-proyek",
  appId: "1:123:web:abc"
};
*/

/* Alamat /exec dari Apps Script (penyimpan foto ke Google Drive). */
export const FOTO_URL = "https://script.google.com/macros/s/AKfycbyx2T5RKzc6FOaS0dbbLUXxM9k-_ewinEf5qZ2spNlO9J_ndTXzrMkZ1E6GsM-Y53YzUQ/exec";

/* Akun bersama per peran. Harus sama dengan yang tertulis di firestore.rules. */
export const AKUN = {
  petugas: "petugas@gusit.portal",
  manajer: "manajer@gusit.portal",
  admin: "admin@gusit.portal"
};

/* Alamat web Piket Siaga, dipakai sampai admin mengubahnya di Admin > Piket. */
export const PIKET_SIAGA_URL = "https://ulpgusit.github.io/piketsiaga/";

/* Dipakai sampai admin menyimpan daftar link untuk pertama kali. */
export const PUBLIK_AWAL = {
  tautan: [
    { id: "piket", nama: "Piket Siaga", ket: "Jadwal piket dan kontak petugas", url: "", ikon: "perisai", tampil: true },
    { id: "megger", nama: "Megger Trafo", ket: "Laporan uji dan tindak lanjut trafo", url: "", ikon: "trafo", tampil: true },
    { id: "inspeksi", nama: "Inspeksi Asiik", ket: "Pembagian regu dan titik inspeksi", url: "", ikon: "daftar", tampil: true },
    { id: "tagging", nama: "Tagging Aset JTM", ket: "Data tiang dan aset jaringan", url: "https://ngasiik.netlify.app/", ikon: "tiang", tampil: true }
  ]
};

/* Salinan logo, dipakai bila logo dari situsnya belum terbaca. Kiri: potongan alamat aplikasinya (huruf kecil). Kanan: berkas di assets/logo.
   Logo aplikasi lain bisa diisi di Admin > Link. */
export const LOGO = [
  ["ulpgusit.github.io/ugd", "ugd.png"], ["ulpgusit.github.io/datagardu", "data-gardu.png"], ["ulpgusit.github.io/meggertrafo", "megger-trafo.png"],
  ["ulpgusit.github.io/asset-tagging", "tagging-aset.svg"], ["ngasiik.netlify.app", "tagging-aset.svg"], ["ulpgusit.github.io/asetjtm", "peta-aset.svg"]
];

/* Isi awal kartu Administrasi Teknik, disalin dari teknikulpgunungsitoli.carrd.co pada 27 Desember 2026.
   Dipakai sampai admin menyimpan perubahan pertama di menu Link atau Kartu beranda. */
const lembar = (id, gid) => `https://docs.google.com/spreadsheets/d/${id}/edit?gid=${gid}#gid=${gid}`;
const skrip = id => `https://script.google.com/macros/s/${id}/exec`;
const isian = "Isian laporan", pantau = "Pantauan pekerjaan", kinerja = "Kinerja dan target", data = "Data aset dan material", pln = "Aplikasi PLN";
export const ADMINISTRASI_AWAL = [
  [isian, "form-gardu", "Form Inspeksi Gardu", "Isi hasil inspeksi gardu, perlu akun Google", "https://forms.gle/gazY5rHBrJ2GN59m7", "dokumen"],
  [isian, "ukur-tmp", "Pengukuran TR TMP", "Isi dan pantau ukur tegangan pelanggan, sebelum tanggal 25", skrip("AKfycbwKXLkHk9e1Rn6bnZBAyT8RuyyktOL-zl5rBAbdIQ-AFQZdz_Cq0_iZYU5wp7pU6MH_5g"), "petir"],
  [isian, "info-tmp", "Info TMP", "Sebelum tanggal 13, perlu jaringan PLN", "http://10.68.35.108:8081/e-tmp/logout", "surat"],
  [pantau, "hasil-gardu", "Inspeksi Gardu ULP Gusit", "Hasil inspeksi: overload, tidak seimbang, rembes", lembar("1OnlErup8MvS4wbFJMho0mBXHl9alrM89ENOZHcEJdNs", "490293019"), "trafo"],
  [pantau, "har-rintis", "Pemeliharaan dan Perintisan", "Terakhir dikerjakan per penyulang dan lateral", lembar("1ZxZGU6x8MKvV1eguKe8UwEITTHk3CR2raV0_NuXX76c", "1360709688"), "alat"],
  [pantau, "rekap-har", "Rekap HAR Tiang", "Perbaikan tiang miring dan keropos", lembar("1fLDcMwxWtMovLyZv-mkCACah26MRWtkW", "821412385"), "tiang"],
  [pantau, "trafo-rusak", "Monitoring Trafo Rusak UID", "Data trafo rusak, termasuk lembar Nias 2026", lembar("1WTCNyRfHDJD06jhPVpu2BOloOKptAGp4", "256982165"), "trafo"],
  [pantau, "drive-inspeksi", "Drive Inspeksi Jaringan dan Pohon", "Folder Google Drive, perlu akun Google", "https://drive.google.com/drive/folders/1ALkZg0o8LSL0nPujc7rlAOL-YpUPibOK?usp=sharing", "dokumen"],
  [kinerja, "4dx", "4DX 2026 UIDSU", "Komitmen, entri ULP, dan dashboard", lembar("19GL4a8KXddyLcn8qvPpVhATsRAwN2S6_R2afl9wBSLY", "1775944722"), "grafik"],
  [kinerja, "wig", "WIG UP3 Nias", "Rekap entri dan komitmen mingguan ULP", lembar("1foVCbKAF2Im4AyZ-EEEJ2-uSMlWJYi3RaV8r4_ddvs8", "876129500"), "grafik"],
  [kinerja, "lead", "Lead Measure UP3 Nias", "SAIDI dan SAIFI harian: inspeksi, tebang, trafo", lembar("13T5opef97-HT8K3xJ8VXawuymFILXrvMwko3iuRCiuE", "231480740"), "grafik"],
  [data, "tikor-gardu", "Tikor Gardu", "Data trafo dan titik koordinat per penyulang", lembar("1WJ5-h6K22xHahqS8mHUtZbavifXa9KLWgDm7tPbKdpA", "367156882"), "peta"],
  [data, "tikor-aset", "Tikor Aset Gusit", "Peta tagging aset di Google My Maps", "https://www.google.com/maps/d/edit?mid=1AcNXSNundtMhzoZxaoyhDeEAfkkKcVU&ll=1.389737994460158%2C97.36528433104843&z=15", "peta"],
  [data, "section", "Section dan Lateral", "Daftar lateral, penyulang, dan koordinat", lembar("1at_3TyUuLBl24yRNJ0h07j8Km6oVHQjIlmJ6C-hf37M", "1122282950"), "tiang"],
  [data, "proteksi", "Proteksi UP2D Sumut", "Setelan proteksi GI, GH, dan recloser", lembar("1TX92cac4LCCMQx90f9h_XZr_huhu_h8yq7UYkjE8j6Q", "1396370217"), "perisai"],
  [data, "material", "Katalog Material AGO", "Nomor material, stok ULP, dan reservasi", lembar("1aqo6osHcliSWT6y3iLkae7NPRy75mJeL", "1121924471"), "daftar"],
  /* dua ini aplikasi yang berdiri sendiri di Apps Script, sengaja tidak ditampilkan di portal */
  [data, "unduh-peta", "Download Peta Aset", "Unduh peta aset berformat KML", skrip("AKfycbxEVkQnDntCQ5cn-_sqA6y9U30dJVeonRGPpV0aNOi6XWPjC5yoUz8wOp0tU46Y7FAb") + "?unduh=1", "peta", false],
  [data, "app-gardu", "App Gardu Gusit", "Aplikasi data gardu", skrip("AKfycbxEVkQnDntCQ5cn-_sqA6y9U30dJVeonRGPpV0aNOi6XWPjC5yoUz8wOp0tU46Y7FAb"), "trafo", false],
  [pln, "distribusi", "Portal Distribusi", "Perlu jaringan PLN", "http://10.16.10.70/portal/", "tautan"],
  [pln, "vcc", "Virtual Command Center", "VCC PLN", "https://new-vcc.pln.co.id/", "grafik"],
  [pln, "apkt", "APKT PLN", "Aplikasi pelayanan gangguan", "https://new-apkt.pln.co.id/", "petir"],
  [pln, "mims", "MIMS", "Aplikasi material PLN", "https://mims.pln.co.id/mims/login", "daftar"],
  [pln, "webmail", "Webmail PLN", "Email kantor", "https://webmail.pln.co.id/owa/#path=/mail", "surat"]
].map(([kat, id, nama, ket, url, ikon, tampil = true]) => ({ id: "adm-" + id, kat, nama, ket, url, ikon, tampil }));

export const UMUM_AWAL = {
  jenis: ["Pohon dekat HUTM", "Tiang miring atau rusak", "Kabel kendor atau rantas", "Isolator atau aksesori rusak", "Trafo atau gardu", "Bangunan dekat jaringan", "Lainnya"],
  penyulang: [],
  target: { Bahaya: 1, Segera: 7, Terjadwal: 30 }
};
