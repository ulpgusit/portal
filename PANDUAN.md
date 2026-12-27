# Panduan ULP Gusit Portal

Situs statis tanpa build. Data di Firebase (Firestore), foto di Google Drive, cadangan mingguan di Google Sheets.

Selama `config.js` belum diisi, portal berjalan dalam **mode coba**: semua fitur bisa dicoba, tetapi data hanya ada di perangkat itu.

## Memasang

Pakai **akun Google milik ULP**, bukan akun pribadi, dan tambahkan minimal satu pengelola kedua. Kerjakan berurutan.

### 1. Firebase
1. Buka https://console.firebase.google.com, lalu buat proyek baru. Google Analytics tidak diperlukan.
2. **Firestore Database** > Create database. Lokasi `asia-southeast2 (Jakarta)`, mode **production**. Lokasi tidak bisa diubah setelahnya.
3. Tab **Rules**: hapus isinya, tempel seluruh isi `firestore.rules`, lalu **Publish**.
4. **Authentication** > Get started > aktifkan **Email/Password**.
5. Tab **Users** > Add user. Buat empat akun. Password adalah PIN-nya, minimal 6 karakter dan berbeda untuk tiap akun:

   | Email | Dipakai oleh |
   |---|---|
   | `petugas@gusit.portal` | Semua petugas dan operator |
   | `manajer@gusit.portal` | Manajer dan TL |
   | `admin@gusit.portal` | Pengelola portal |
   | `cadangan@gusit.portal` | Skrip cadangan, hanya bisa membaca |

6. Authentication > **Settings** > User actions: matikan **Enable create (sign-up)** dan **Enable delete**.
7. **Project settings** > Your apps > ikon web `</>` > daftarkan aplikasi. Salin `apiKey`, `authDomain`, `projectId`, dan `appId` ke `FIREBASE` di `config.js`.

`apiKey` Firebase memang terlihat di halaman web dan bukan rahasia. Penjaganya adalah PIN dan aturan di langkah 3.

### 2. Foto dan cadangan
1. Buka https://script.google.com > Proyek baru. Hapus isinya, lalu tempel `apps-script/Kode.gs`.
2. **Setelan proyek** > Properti skrip, tambahkan `API_KEY`, `PROJECT_ID` (dari langkah 1.7), dan `PIN_CADANGAN` (PIN akun cadangan).
3. Jalankan `setupAwal` dan setujui izinnya. Log harus berakhir dengan "Siap".
4. **Terapkan** > Deployment baru > Aplikasi web. Jalankan sebagai: **Saya**. Akses: **Siapa saja**.
5. Salin alamat yang berakhiran `/exec` ke `FOTO_URL` di `config.js`.

### 3. Menerbitkan
Unggah semua file ke GitHub Pages atau Netlify, seperti aplikasi lainnya. `apps-script`, `firestore.rules`, dan panduan ini tidak wajib ikut.

### 4. Mengisi lewat halaman admin
Buka `admin.html` (link **Admin** di kaki halaman), masuk sebagai Admin, lalu:
- **Link aplikasi**: isi alamat Piket Siaga, Megger Trafo, dan Inspeksi Asiik.
- **Pengaturan**: isi alamat web Piket Siaga, nama penyulang, jenis temuan, dan target hari.

### 5. Uji sebelum dibagikan
- [ ] Lapor dari HP dengan foto, lalu lihat dari HP lain. Fotonya harus tampil.
- [ ] Lapor saat mode pesawat, lalu nyalakan sinyal. Laporan dan foto harus terkirim.
- [ ] Selesaikan temuan itu dengan PIN petugas.
- [ ] Coba PIN yang salah. Harus ditolak.
- [ ] Unduh cadangan dari admin, dan pastikan folder **ULP GUSIT PORTAL > Cadangan** di Drive berisi file.
- [ ] Coba pulihkan cadangan itu. Harus muncul "Tidak ada data yang hilang".

## Siapa boleh apa

| | Tanpa PIN | Petugas | Manajer/TL | Admin |
|---|---|---|---|---|
| Membuka link dan melihat piket | ya | ya | ya | ya |
| Melihat, melapor, mengerjakan, menyelesaikan temuan | | ya | ya | ya |
| Mengubah tingkat, membatalkan temuan, menulis pengumuman | | | ya | ya |
| Mengatur link, pengaturan, cadangan | | | | ya |

Aturan ini diperiksa oleh database. Selesai wajib disertai hasil, nama, dan foto. Temuan tidak bisa dihapus, hanya dibatalkan, dan riwayatnya tidak bisa diubah.

## Perawatan
- **Mengganti PIN**: Firebase > Authentication > Users > menu akun > Reset password mengirim email ke alamat yang tidak ada, jadi hapus akun itu lalu buat lagi dengan email yang sama dan PIN baru. Perangkat lama harus masuk ulang paling lambat sekitar satu jam kemudian. Bila yang diganti PIN cadangan, perbarui juga `PIN_CADANGAN`.
- **Mengubah `Kode.gs`**: Terapkan > Kelola deployment > pensil > Versi baru, supaya alamat `/exec` tetap.
- **Setelah mengubah file portal**: naikkan angka di `NAMA` pada `sw.js`.
- **Cadangan**: otomatis setiap Senin dini hari. File JSON disimpan 26 minggu terakhir, sheet **Rekap temuan portal** selalu berisi data terbaru.

## Yang perlu diketahui
- PIN dipakai bersama, jadi nama di riwayat adalah nama yang diketik petugas, bukan identitas yang terverifikasi.
- Foto bisa dilihat siapa pun yang memegang link fotonya. Jangan memotret dokumen atau data pelanggan.
- Foto yang belum terkirim hanya ada di HP pelapor. Jangan menghapus data browser sebelum status di kaki halaman bersih.
- Data ini berada di luar sistem PLN. Mintakan persetujuan Manajer lebih dulu.

## Piket sekarang tidak muncul
Portal membaca `schedule.js` dari web Piket Siaga. Di GitHub Pages ini langsung berjalan. Di Netlify, tambahkan file `_headers` di folder Piket Siaga:

```
/schedule.js
  Access-Control-Allow-Origin: *
```

## Mencoba di komputer
Halaman harus dibuka lewat alamat `https://` atau `localhost`. Klik dua kali `index.html` tidak cukup. Mengunggah folder ini ke Netlify sudah cukup untuk mode coba.

Untuk mengulang data contoh, hapus data situs di setelan browser.
