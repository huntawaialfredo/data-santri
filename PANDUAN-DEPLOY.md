# Panduan Deploy: Data Santri Musholla Al-Falah

Isi folder ini:

```
data-santri/
├── public/                 ← isi website (yang di-upload ke Firebase Hosting)
│   ├── index.html
│   ├── style.css
│   ├── app.js              ← logika aplikasi
│   ├── juz-data.js         ← daftar surat per juz (untuk dropdown)
│   ├── firebase-config.js  ← TEMPEL KONFIGURASI FIREBASE DI SINI
│   ├── manifest.webmanifest, icon.svg
├── firebase.json           ← pengaturan hosting
├── firestore.rules         ← aturan keamanan database (siapa boleh baca/tulis apa)
└── PANDUAN-DEPLOY.md       ← file ini
```

Selama `firebase-config.js` belum diisi, aplikasi berjalan dalam **mode demo** (data contoh).
Anda bisa membuka `public/index.html` langsung di browser untuk mencoba.

---

## A. Persiapan (sekali saja)

1. Siapkan akun Google (disarankan akun khusus musholla).
2. Install **Node.js** versi LTS dari https://nodejs.org (Next → Next → Finish).

## B. Membuat proyek Firebase (di browser)

3. Buka https://console.firebase.google.com → **Create a project** → nama: `data-santri-alfalah`
   (Google Analytics boleh dimatikan).
4. Di halaman proyek klik ikon **`</>`** (Web) → beri nama → **Register app**.
   Salin bagian `firebaseConfig = { ... }`.
5. Buka file `public/firebase-config.js`, ganti nilai `ISI_...` dengan nilai dari langkah 4. Simpan.
6. Menu **Build → Authentication → Get started** → pilih **Email/Password** → **Enable** → **Save**.
7. Menu **Build → Firestore Database → Create database** →
   lokasi **asia-southeast2 (Jakarta)** → **Production mode**.

## C. Upload ke internet (di laptop)

Buka **Command Prompt** (Windows) / **Terminal** (Mac):

```
npm install -g firebase-tools
firebase login
cd <lokasi folder data-santri>
firebase use --add
```

Pilih proyek `data-santri-alfalah`, beri alias `default`. Lalu:

```
firebase deploy
```

Selesai! Alamat aplikasi muncul di akhir, misalnya `https://data-santri-alfalah.web.app`.
Perintah ini sekaligus meng-upload aturan keamanan database (`firestore.rules`).

## D. Pengaturan awal

8. Buka alamat aplikasi → **Belum punya akun? Daftar** → isi nama Anda dan pilih tanggal lahir Anda.
   (Akun daftar sendiri menunggu konfirmasi Admin; untuk admin pertama ini tidak berlaku setelah role diubah ke `admin`.)
   Saat muncul halaman "Lengkapi data santri", klik **Keluar**.
9. Di Firebase Console → **Firestore Database → users** → klik dokumen akun Anda →
   ubah kolom `role` dari `wali` menjadi `admin` (huruf kecil semua, tanpa tanda kutip atau spasi). JANGAN isi form "Lengkapi data santri".
   (Langkah manual ini hanya sekali, untuk admin pertama. ID dokumen akun Anda tertera di halaman "Lengkapi data santri".)
   Lalu masuk lewat tab **Ustadz / Admin**: nama Anda + password = tanggal lahir Anda (DDMMYY, contoh 050890).
10. Sekarang semua diatur dari aplikasi:
    - **Pengaturan → Akun pengurus → Tambah akun**: buat akun Ustadz / Admin kedua (password sementara diberikan Admin, wajib diganti saat login pertama).
      Disarankan punya **2 akun admin**, supaya jika satu lupa password, admin lain bisa membuatkan password sementara.
    - **Data Santri → Tambah santri** (akun wali otomatis dibuat: login = nama santri, password = tanggal lahir format **DDMMYY**, contoh 050817.
      Setelah disimpan ada tombol **Kirim cara masuk ke wali (WhatsApp)**.)
    - **Pengaturan → Kontak Admin**: isi nomor WhatsApp Admin (dipakai tombol "Hubungi Admin" untuk wali yang baru mendaftar)
    - **Pengaturan → Rekening infaq** dan **Jadwal Kajian → Tambah jadwal**
11. Bagikan alamat aplikasi ke wali santri. Di HP: buka di Chrome → menu ⋮ → **Tambahkan ke layar utama**.

### Pendaftaran wali baru (perlu konfirmasi Admin)
- Wali yang mendaftar sendiri lewat **Daftar** harus mengisi data santri, lalu melihat halaman "Menunggu konfirmasi Admin".
- Admin melihat **Pendaftaran baru** di Beranda dan di **Pengaturan** → **Setujui** (akun langsung bisa dipakai) atau **Tolak** (akun dihapus).
- Santri yang ditambahkan Admin/Ustadz lewat **Data Santri** langsung aktif tanpa konfirmasi.
- Ustadz bisa menambah dan mengubah data santri; menghapus tetap hanya Admin.

### Pemberitahuan (ikon lonceng)
- Ketuk lonceng: daftar pemberitahuan muncul dan angka merah hilang. Ketuk satu pemberitahuan untuk langsung membuka bagian yang dimaksud.
- **Bersihkan** mengosongkan daftar di lonceng; semuanya tetap ada di **Lihat semua riwayat** (disimpan 30 hari, bisa dihapus).

### Masuk dengan sidik jari
- Setelah masuk dengan password, aplikasi menawarkan **Aktifkan sidik jari** (bisa juga lewat Profil / Pengaturan → Masuk dengan sidik jari).
- Berikutnya cukup ketuk ikon sidik jari di samping tombol **Masuk**. Berlaku per HP (Chrome Android / Safari iPhone dengan sensor sidik jari atau Face ID); satu HP menyimpan satu akun.
- Sidik jari tidak dikirim ke aplikasi. Jika password diganti di HP lain atau direset Admin, sidik jari otomatis dimatikan dan perlu diaktifkan lagi.

### Lupa password
- Pengguna menekan **Lupa password?** di halaman login dan mengisi nama + nomor WhatsApp.
- Admin melihat permintaan di **Pengaturan → Permintaan lupa password** → **Buat password sementara** →
  kirim lewat tombol WhatsApp. Saat login dengan password sementara, pengguna diminta membuat password baru.
- Admin juga bisa langsung menekan **Reset password** di daftar akun.

## Update dari versi sebelumnya

1. Simpan cadangan folder lama.
2. Ganti semua file dengan versi baru, **kecuali `public/firebase-config.js`** (jangan ditimpa).
3. Jalankan `firebase deploy` (sekaligus memperbarui aturan keamanan database).
4. Login sekali sebagai Admin (tab **Ustadz / Admin**): data lama dirapikan otomatis, termasuk menghapus data santri yang tidak sengaja terhubung ke akun Admin/Ustadz.

## Catatan Iqro

Meteran dan posisi otomatis memakai asumsi **40 halaman per jilid Iqro**. Jika buku yang dipakai berbeda,
ubah angka `window.IQRO_HALAMAN = 40;` di file `public/juz-data.js`, lalu `firebase deploy`.

## E. Jika ada perubahan program

1. Simpan cadangan folder ini dulu (salin & beri tanggal).
2. Ganti file yang berubah.
3. (Opsional) Coba di laptop: `firebase emulators:start --only hosting` → buka http://localhost:5000
4. Upload: `firebase deploy`
5. Jika ada masalah: Firebase Console → **Hosting → Release history → ⋮ → Rollback**.

Data santri **tidak** hilang saat deploy ulang; data tersimpan di Firestore, terpisah dari program.

## Catatan

- Akun Admin & Ustadz dibuat dari **Pengaturan**, tidak terhubung ke data santri.
- Nama akun yang sama persis tidak bisa dipakai dua kali (tambahkan nama belakang agar berbeda).
- Menghapus akun wali di aplikasi juga menghapus data santri & progresnya, dan akun itu tidak bisa login lagi.
- Paket gratis Firebase tidak mengizinkan aplikasi menghapus "akun login" secara permanen, jadi setiap
  hapus akun / reset password meninggalkan entri lama di Firebase Console → Authentication. Entri itu sudah
  tidak terpakai dan boleh dihapus manual kapan saja (tidak wajib).
- Saat Admin login pertama kali setelah versi ini di-deploy, data lama dirapikan otomatis.
- Password awal (tanggal lahir) mudah ditebak: sarankan wali menggantinya di **Pengaturan → Ubah password**.
- Notifikasi muncul di dalam aplikasi (ikon lonceng) saat aplikasi dibuka. Untuk mengingatkan wali,
  pakai menu **Ingatkan wali** (membuka WhatsApp dengan pesan yang sudah terisi).
- Halaman login wali menampilkan pilihan nama santri (nama & blok) setelah 3 huruf diketik.

---

## F. Pindah hosting ke GitHub + Vercel (Firebase hanya untuk database & login)

Setelah pindah, **tampilan aplikasi** di-upload otomatis oleh Vercel setiap kali Anda mengirim perubahan ke GitHub.
**Data & login tetap di Firebase** (tidak ada yang dipindah, data santri aman).

### 1. Simpan folder ke GitHub (sekali saja)
1. Buat akun di https://github.com lalu pasang **GitHub Desktop** (https://desktop.github.com).
2. GitHub Desktop → **File → Add local repository** → pilih folder `data-santri`
   → klik **create a repository** → nama `data-santri` → **Create repository**.
3. Klik **Publish repository** → biarkan centang **Keep this code private** → **Publish**.

### 2. Hubungkan ke Vercel (sekali saja)
1. Buka https://vercel.com → **Sign Up → Continue with GitHub** (paket **Hobby**, gratis).
2. **Add New… → Project** → pilih repository `data-santri` → **Import**.
3. **Project Name**: tulis nama alamat yang diinginkan, mis. `santri-alfalah`
   → aplikasi akan ada di `https://santri-alfalah.vercel.app`.
4. Framework Preset: **Other**. Pengaturan lain biarkan (sudah diatur oleh file `vercel.json`). Klik **Deploy**.

### 3. Izinkan alamat baru di Firebase
Firebase Console → **Authentication → Settings → Authorized domains → Add domain** → isi `santri-alfalah.vercel.app`.

### 4. Cara update aplikasi setelah ini
1. Ganti file di folder (kecuali `public/firebase-config.js`).
2. GitHub Desktop: tulis keterangan singkat di kolom **Summary** → **Commit to main** → **Push origin**.
3. Tunggu ±1 menit, Vercel meng-upload otomatis. Riwayat & rollback: Vercel → Project → **Deployments**.

**Aturan keamanan database** (`firestore.rules`) tidak ikut ke Vercel. Jika file itu berubah, jalankan:
```
cd /d "D:\DATA D\!! Application Project\Santri TPQ\data-santri"
firebase deploy --only firestore:rules
```
Perintah `firebase deploy` (tanpa `--only`) sekarang aman: ia mengirim aturan database **dan** halaman pemberitahuan
"sudah pindah alamat" (folder `pindah-alamat/`) ke alamat lama `data-santri-979e8.web.app`.

### Catatan
- Alamat lama `data-santri-979e8.web.app` menampilkan pemberitahuan pindah alamat + tombol ke alamat baru
  (otomatis dialihkan setelah 10 detik). Isi halaman ada di `pindah-alamat/index.html`, dikirim dengan `firebase deploy --only hosting`.
- `firebase-config.js` ikut tersimpan di GitHub. Isinya bukan password (keamanan dijaga oleh `firestore.rules`), tapi repository tetap disarankan **private**.
