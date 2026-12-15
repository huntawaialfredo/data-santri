# Data Santri Musholla Al-Falah

Aplikasi pencatatan data & progres santri (wali, ustadz, admin).

- Tampilan: file statis di folder `public/`, di-host di **Vercel** (otomatis setiap push ke `main`).
- Login & database: **Firebase** (Authentication + Firestore), konfigurasi di `public/firebase-config.js`.
- Aturan keamanan database: `firestore.rules` → kirim dengan `firebase deploy --only firestore:rules`.

Panduan lengkap: [PANDUAN-DEPLOY.md](PANDUAN-DEPLOY.md)
