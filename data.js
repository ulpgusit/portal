/* Memilih sumber data. Kedua sumber punya fungsi yang sama, jadi halaman tidak perlu tahu bedanya. */
import { FIREBASE } from "./config.js";

export const MODE_COBA = !FIREBASE;
export const TERBUKA = ["Baru", "Dikerjakan", "Terkendala"];

export async function bukaData() {
  const m = await import(MODE_COBA ? "./data-coba.js" : "./data-firebase.js");
  return m.buat();
}
