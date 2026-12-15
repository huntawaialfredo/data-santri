/*
  TEMPEL KONFIGURASI FIREBASE DI SINI
  -----------------------------------
  Ambil dari Firebase Console > Project settings > Your apps > SDK setup and configuration.
  Ganti semua nilai "ISI_..." di bawah dengan nilai dari proyek Anda.

  Selama apiKey masih "ISI_...", aplikasi berjalan dalam MODE DEMO
  (data contoh, tidak tersimpan ke database).
*/
window.FIREBASE_CONFIG = {
  apiKey: "ISI_API_KEY",
  authDomain: "ISI_PROJECT_ID.firebaseapp.com",
  projectId: "ISI_PROJECT_ID",
  storageBucket: "ISI_PROJECT_ID.appspot.com",
  messagingSenderId: "ISI_SENDER_ID",
  appId: "ISI_APP_ID"
};
