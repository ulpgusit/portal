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

/* Dipakai sampai admin menyimpan daftar link untuk pertama kali. */
export const PUBLIK_AWAL = {
  piketUrl: "",
  tautan: [
    { id: "piket", nama: "Piket Siaga", ket: "Jadwal piket dan kontak petugas", url: "", ikon: "perisai", tampil: true },
    { id: "megger", nama: "Megger Trafo", ket: "Laporan uji dan tindak lanjut trafo", url: "", ikon: "trafo", tampil: true },
    { id: "inspeksi", nama: "Inspeksi Asiik", ket: "Pembagian regu dan titik inspeksi", url: "", ikon: "daftar", tampil: true },
    { id: "tagging", nama: "Tagging Aset JTM", ket: "Data tiang dan aset jaringan", url: "https://ngasiik.netlify.app/", ikon: "tiang", tampil: true }
  ]
};

export const UMUM_AWAL = {
  jenis: ["Pohon dekat HUTM", "Tiang miring atau rusak", "Kabel kendor atau rantas", "Isolator atau aksesori rusak", "Trafo atau gardu", "Bangunan dekat jaringan", "Lainnya"],
  penyulang: [],
  target: { Bahaya: 1, Segera: 7, Terjadwal: 30 }
};
