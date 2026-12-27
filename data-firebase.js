/* Sumber data Firebase (Firestore + Authentication). */
import { FIREBASE, AKUN } from "./config.js";
import { TERBUKA } from "./data.js";

const V = "https://www.gstatic.com/firebasejs/13.5.1/";

export async function buat() {
  const [A, U, F] = await Promise.all([
    import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")
  ]);
  const app = A.initializeApp(FIREBASE);
  const auth = U.getAuth(app);
  const fs = F.initializeFirestore(app, {
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() })
  });
  const kol = n => F.collection(fs, n);
  const dok = (n, id) => F.doc(fs, n, id);
  const isi = s => s.docs.map(d => ({ ...d.data(), id: d.id, menunggu: d.metadata.hasPendingWrites }));

  /* null berarti hapus kolomnya */
  const siapkan = patch => Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === null ? F.deleteField() : v]));

  /* Tanpa sinyal, dokumen yang belum pernah diunduh terlihat seperti tidak ada. Jangan dianggap kosong:
     admin bisa menimpa data asli dengan isian bawaan. */
  const pantauDok = (id, cb, galat) => {
    let lama;
    return F.onSnapshot(dok("pengaturan", id), { includeMetadataChanges: true }, s => {
      if (!s.exists() && s.metadata.fromCache) return;
      const d = s.exists() ? s.data() : null, j = JSON.stringify(d);
      if (j !== lama) { lama = j; cb(d); }
    }, galat);
  };

  return {
    mode: "firebase",

    pantauMasuk(cb) {
      return U.onAuthStateChanged(auth, u => {
        const peran = u && Object.keys(AKUN).find(k => AKUN[k] === u.email);
        cb(peran || null);
      });
    },
    async masuk(peran, pin) {
      try { await U.signInWithEmailAndPassword(auth, AKUN[peran], pin); }
      catch (e) {
        const p = {
          "auth/network-request-failed": "Tidak ada sambungan. Masuk pertama kali perlu internet.",
          "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.",
          "auth/operation-not-allowed": "Metode Email/Password belum diaktifkan di Firebase.",
        };
        if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"].includes(e.code)) throw new Error("PIN salah untuk peran ini.");
        if (String(e.code).includes("api-key")) throw new Error("apiKey di config.js tidak benar.");
        throw new Error(p[e.code] || `Belum bisa masuk (${e.code}). Hubungi admin portal.`);
      }
    },
    keluar: () => U.signOut(auth),
    token: () => auth.currentUser.getIdToken(),

    pantauPublik: (cb, galat) => pantauDok("publik", cb, galat),
    pantauUmum: (cb, galat) => pantauDok("umum", cb, galat),
    /* piket: kantor, shift, regu, kontak. jadwal-YYYY-MM: perubahan per tanggal. */
    pantauPiket: (cb, galat) => pantauDok("piket", cb, galat),
    simpanPiket: d => F.setDoc(dok("pengaturan", "piket"), d),
    pantauJadwal: (bulan, cb, galat) => pantauDok("jadwal-" + bulan, cb, galat),
    simpanJadwal: (bulan, ubah) => F.setDoc(dok("pengaturan", "jadwal-" + bulan), { isi: siapkan(ubah) }, { merge: true }),
    simpanPublik: d => F.setDoc(dok("pengaturan", "publik"), d),
    simpanUmum: d => F.setDoc(dok("pengaturan", "umum"), d),

    pantauTemuan: (cb, galat) => F.onSnapshot(F.query(kol("temuan"), F.where("status", "in", TERBUKA)),
      { includeMetadataChanges: true }, s => cb(isi(s), s.metadata.fromCache), galat),
    async satuTemuan(id) {
      const s = await F.getDoc(dok("temuan", id));
      return s.exists() ? { ...s.data(), id: s.id } : null;
    },
    async arsip(batas) {
      return isi(await F.getDocs(F.query(kol("temuan"), F.orderBy("ditutup", "desc"), F.limit(batas))));
    },
    buatTemuan: (id, d) => F.setDoc(dok("temuan", id), d),
    ubahTemuan: (id, patch, catatan) => F.updateDoc(dok("temuan", id), { ...siapkan(patch), riwayat: F.arrayUnion(catatan) }),
    tambahFoto: (id, kolom, fileId) => F.updateDoc(dok("temuan", id), { [kolom]: F.arrayUnion(fileId) }),

    pantauPengumuman: (hari, cb, galat) => F.onSnapshot(F.query(kol("pengumuman"), F.where("sampai", ">=", hari)), s => cb(isi(s)), galat),
    simpanPengumuman: (id, d) => F.setDoc(dok("pengumuman", id), d),
    hapusPengumuman: id => F.deleteDoc(dok("pengumuman", id)),

    async semuaData() {
      const hasil = {};
      for (const n of ["pengaturan", "pengumuman", "temuan"]) {
        const s = await F.getDocsFromServer(kol(n));
        hasil[n] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
      }
      return hasil;
    },
    tulisBaru: (n, id, d) => F.setDoc(dok(n, id), d)
  };
}
