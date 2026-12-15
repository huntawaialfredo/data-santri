/* Data Santri Musholla Al-Falah
   Satu kode untuk dua mode:
   - MODE DEMO  : jika firebase-config.js masih berisi "ISI_..." (data contoh di memori)
   - MODE ONLINE: jika firebase-config.js sudah diisi (Firebase Auth + Firestore)          */
(function () {
'use strict';

/* =========================================================
   1. UTILITAS
   ========================================================= */
const CFG = window.FIREBASE_CONFIG || {};
const DEMO = !CFG.apiKey || String(CFG.apiKey).indexOf('ISI_') === 0;
const EMAIL_DOMAIN = 'alfalah.app';
const FB_VER = '10.12.2';
const JUZ = window.JUZ_DATA || {};
const TINGKATAN = ['Iqro', 'Alquran', 'Tahfidz', 'Alquran & Tahfidz'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const z2 = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate());
const todayISO = () => iso(new Date());
const toDate = (s) => new Date(s + 'T00:00:00');
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtLong = (s) => { if (!s) return '-'; const d = toDate(s); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); };
const fmtMid = (s) => { if (!s) return '-'; const d = toDate(s); return HARI3[d.getDay()] + ', ' + d.getDate() + ' ' + BLN3[d.getMonth()]; };
const fmtDMY = (s) => { if (!s) return '-'; const p = s.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const slug = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
// Huruf Kapital Tiap Kata
// Huruf kapital tiap kata sesuai EYD: kata sandang nama (bin, binti, van, ...) tetap huruf kecil, kecuali di awal
const NAME_LOWER = ['bin', 'binti', 'van', 'der', 'den', 'de', 'von'];
const titleCase = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase().split(' ').map((w, i) => (i > 0 && NAME_LOWER.includes(w)) ? w : w.replace(/(^|[\-(.])([a-z\u00C0-\u024F])/g, (m, a, b) => a + b.toUpperCase())).join(' ');
const normSantri = (x) => x ? Object.assign(x, { nama: titleCase(x.nama), namaWali: titleCase(x.namaWali), panggilan: titleCase(x.panggilan) }) : x;
// nama panggilan (untuk beranda); bila kosong pakai kata pertama nama lengkap
const panggil = (x) => (x && (x.panggilan || titleCase(x.nama).split(' ')[0])) || '';
const USTADZ_RE = /^(ustadzah|ustadz|ustad|ust\.?)\s+/i;
// nama tampilan: akun ustadz otomatis diberi sebutan "Ustadz" bila belum ada
const dispName = (u) => { const n = titleCase(u && u.name); return u && u.role === 'ustadz' && !USTADZ_RE.test(n) ? 'Ustadz ' + n : n; };
// pengurus cukup mengetik nama; sistem mencoba juga dengan / tanpa sebutan Ustadz
const staffSlugs = (nama) => { const bare = String(nama).trim().replace(USTADZ_RE, ''); return [...new Set([slug(nama), slug(bare), 'ustadz' + slug(bare), 'ustadzah' + slug(bare)])].filter(Boolean); };
const uid = () => Math.random().toString(36).slice(2, 10);
const roleLabel = (r) => ({ admin: 'Admin', ustadz: 'Ustadz', wali: 'Wali santri' }[r] || r);

/* password tanggal lahir: DDMMYYYY -> YYYY-MM-DD */
function passToISO(p) {
  const m = String(p || '').replace(/\D/g, '').match(/^(\d{2})(\d{2})(\d{4})$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return y + '-' + z2(mo) + '-' + z2(d);
}
const isoToPass6 = (s) => { const x = isoToPass(s); return x.slice(0, 4) + x.slice(6); };
const isoToPass = (s) => { const p = s.split('-'); return p[2] + p[1] + p[0]; };

/* ikon garis (stroke) */
const ICONS = {
  logo: '<path d="M12 2c0 2.5-3 3.5-3 6h6c0-2.5-3-3.5-3-6z"/><path d="M5 22V12a7 7 0 0 1 14 0v10"/><path d="M3 22h18"/><path d="M10 22v-4a2 2 0 0 1 4 0v4"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  checkbox: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  warn: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  bank: '<path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 12 0v1"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  finger: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  typo: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'
};
const ic = (n, extra) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"' + (extra ? ' ' + extra : '') + '>' + (ICONS[n] || '') + '</svg>';

/* pemeriksaan ayat terhadap juz/surat */
function surahRange(juz, surat) { const l = JUZ[juz] || []; const f = l.find((s) => s[0] === surat); return f ? [f[1], f[2]] : null; }
function checkAyat(juz, surat, ayat) {
  const r = surahRange(juz, surat); if (!r) return 'Pilih surat terlebih dahulu.';
  const nums = String(ayat || '').match(/\d+/g);
  if (!nums) return 'Isi ayat, contoh: 1-15.';
  for (const n of nums) { if (+n < r[0] || +n > r[1]) return 'Ayat ' + n + ' di luar rentang ' + surat + ' pada juz ' + juz + ' (' + r[0] + '–' + r[1] + ').'; }
  return null;
}

/* =========================================================
   2. DATA CONTOH (MODE DEMO)
   ========================================================= */
function buildDemo() {
  let seed = 20261202;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const today = todayISO();
  const santri = [
    { id: 's1', nama: 'Ahmad Fauzan', panggilan: 'Fauzan', jk: 'Laki-laki', namaWali: 'Bapak Ridwan', tglLahir: '2017-08-05', blok: 'A', noRumah: '7', wa: '0812-1000-0001', tingkatan: 'Iqro', start: { iqro: { jilid: 3, halaman: 30 } } },
    { id: 's2', nama: 'Aisyah Putri', panggilan: 'Aisyah', jk: 'Perempuan', namaWali: 'Bapak Sulaiman', tglLahir: '2015-03-14', blok: 'C', noRumah: '12', wa: '0812-1000-0002', tingkatan: 'Alquran & Tahfidz', start: { alquran: { juz: 3, surat: 'Al-Baqarah', ayat: 260 }, tahfidz: { juz: 30, surat: "An-Naba'", ayat: 1 } } },
    { id: 's3', nama: 'Zahra Amelia', panggilan: 'Zahra', jk: 'Perempuan', namaWali: 'Bapak Hendra', tglLahir: '2014-11-09', blok: 'D', noRumah: '15', wa: '0812-1000-0003', tingkatan: 'Alquran', start: { alquran: { juz: 7, surat: "Al-An'am", ayat: 1 } } },
    { id: 's4', nama: 'Rizki Maulana', panggilan: 'Rizki', jk: 'Laki-laki', namaWali: 'Ibu Fitri', tglLahir: '2018-01-21', blok: 'B', noRumah: '3', wa: '0812-1000-0004', tingkatan: 'Iqro', start: { iqro: { jilid: 2, halaman: 4 } } },
    { id: 's5', nama: 'Muhammad Hafiz', panggilan: 'Hafiz', jk: 'Laki-laki', namaWali: 'Bapak Bambang', tglLahir: '2013-06-02', blok: 'A', noRumah: '21', wa: '0812-1000-0005', tingkatan: 'Tahfidz', start: { tahfidz: { juz: 30, surat: 'Al-Mutaffifin', ayat: 1 } } },
    { id: 's6', nama: 'Nabila Rahma', panggilan: 'Nabila', jk: 'Perempuan', namaWali: 'Bapak Yusuf', tglLahir: '2016-09-30', blok: 'D', noRumah: '4', wa: '0812-1000-0006', tingkatan: 'Iqro', start: { iqro: { jilid: 5, halaman: 20 } } },
    { id: 's7', nama: 'Fathan Akbar', panggilan: 'Fathan', jk: 'Laki-laki', namaWali: 'Bapak Agus', tglLahir: '2015-12-11', blok: 'B', noRumah: '18', wa: '0812-1000-0007', tingkatan: 'Alquran', start: { alquran: { juz: 1, surat: 'Al-Baqarah', ayat: 40 } } },
    { id: 's8', nama: 'Salsabila', jk: 'Perempuan', namaWali: 'Bapak Darmawan', tglLahir: '2014-04-25', blok: 'C', noRumah: '2', wa: '0812-1000-0008', tingkatan: 'Alquran & Tahfidz', start: { alquran: { juz: 12, surat: 'Hud', ayat: 10 }, tahfidz: { juz: 30, surat: 'Al-Buruj', ayat: 1 } } }
  ];
  const users = [
    { uid: 'u-admin', name: 'Admin Musholla', role: 'admin', pass: 'admin123' },
    { uid: 'u-ustadz', name: 'Hasan', role: 'ustadz', pass: 'ustadz123' }
  ];
  users.push({ uid: 'u-ustadzah', name: 'Ustadzah Aminah', role: 'ustadz', pass: 'aminah123' });
  users.forEach((u) => { u.slug = slug(u.name); });
  santri.forEach((s) => { s.waliUid = s.id; users.push({ uid: s.id, name: s.nama, slug: slug(s.nama), role: 'wali', santriId: s.id, pass: isoToPass(s.tglLahir) }); });

  // tanggal sesi: Senin–Kamis & Sabtu selama 6 pekan terakhir + hari ini
  const dates = [];
  for (let i = 42; i >= 1; i--) { const d = addDays(today, -i); const w = toDate(d).getDay(); if ([1, 2, 3, 4, 6].includes(w)) dates.push(d); }
  dates.push(today);
  const todayFor = ['s1', 's2', 's3', 's5'];
  const notes = ['', '', '', 'Bacaan lancar.', 'Perhatikan panjang-pendek bacaan.', 'Makhraj huruf sudah baik.', 'Ulangi di rumah ya.', 'Hafalan lancar, perhatikan mad.'];
  const progres = [];
  santri.forEach((s) => {
    const pos = JSON.parse(JSON.stringify(s.start));
    const myDates = dates.filter((d) => d !== today || todayFor.includes(s.id));
    myDates.forEach((d, idx) => {
      const fromEnd = myDates.length - 1 - idx;
      let hadir = rnd() > 0.1;
      if (s.id === 's4' && fromEnd < 3) hadir = false;           // tidak hadir 3x berturut
      if (s.id === 's1' && fromEnd === 0) hadir = true;
      const status = rnd() > 0.18 ? 'Lanjut' : 'Diulang';
      const rec = { id: s.id + '_' + d, santriId: s.id, waliUid: s.id, santriNama: s.nama, tanggal: d, hadir, tingkatan: s.tingkatan, status: hadir ? status : '', catatan: hadir ? notes[Math.floor(rnd() * notes.length)] : '', ustadz: 'Ustadz Hasan', verified: true, verifiedAt: d + 'T20:00:00' };
      if (hadir) {
        if (pos.iqro) { rec.iqro = { jilid: pos.iqro.jilid, halaman: pos.iqro.halaman }; if (status === 'Lanjut') { pos.iqro.halaman += 2; if (pos.iqro.halaman > 40) { pos.iqro.halaman = 1; pos.iqro.jilid = Math.min(6, pos.iqro.jilid + 1); } } }
        ['alquran', 'tahfidz'].forEach((k) => {
          const p = pos[k]; if (!p) return;
          const step = k === 'alquran' ? 6 : 4;
          let r = surahRange(p.juz, p.surat);
          let a1 = p.ayat, a2 = Math.min(r[1], a1 + step - 1);
          rec[k] = { juz: p.juz, surat: p.surat, ayat: a1 + '-' + a2 };
          if (status === 'Lanjut') {
            p.ayat = a2 + 1;
            if (p.ayat > r[1]) { const list = JUZ[p.juz]; const i = list.findIndex((x) => x[0] === p.surat); if (list[i + 1]) { p.surat = list[i + 1][0]; p.ayat = list[i + 1][1]; } else if (JUZ[p.juz + 1]) { p.juz += 1; p.surat = JUZ[p.juz][0][0]; p.ayat = JUZ[p.juz][0][1]; } else { p.ayat = r[1]; } }
          }
        });
      }
      if (fromEnd === 0 && ['s1', 's2', 's3'].includes(s.id)) rec.verified = false;
      if (s.id === 's3' && fromEnd < 3) rec.verified = false;   // belum verifikasi 3x berturut
      if (!rec.verified) rec.verifiedAt = null;
      progres.push(rec);
    });
  });
  // satu verifikasi barusan dari wali Ahmad (kemarin)
  const kajian = [
    { id: 'k1', judul: "Tafsir Juz 'Amma", pemateri: 'Ustadz Hasan', tanggal: today, waktu: "Ba'da Maghrib", tempat: 'Musholla Al-Falah', untuk: 'Umum', keterangan: 'Membawa mushaf masing-masing.' },
    { id: 'k2', judul: 'Fiqih Thaharah untuk Anak', pemateri: 'Ustadz Hasan', tanggal: addDays(today, 3), waktu: '08.00 WIB', tempat: 'Musholla Al-Falah', untuk: 'Santri & wali', keterangan: '' },
    { id: 'k3', judul: 'Adab Menuntut Ilmu', pemateri: 'Ustadz tamu', tanggal: addDays(today, 6), waktu: "Ba'da Isya", tempat: 'Musholla Al-Falah', untuk: 'Bapak-bapak', keterangan: '' },
    { id: 'k4', judul: 'Keutamaan Sedekah', pemateri: 'Ustadz Hasan', tanggal: addDays(today, -5), waktu: "Ba'da Maghrib", tempat: 'Musholla Al-Falah', untuk: 'Ibu-ibu', keterangan: '' }
  ];
  santri.forEach((s) => { delete s.start; });
  const requests = [{ id: 'r1', nama: 'Rizki Maulana', wa: '0812-1000-0004', pesan: 'Lupa password, mohon dibantu.', createdAt: addDays(today, -1) + 'T19:30:00' }];
  return { users, santri, progres, kajian, requests, settings: { infaq: { bank: '[NAMA BANK]', rekening: '[NO. REKENING]', atasNama: 'Musholla Al-Falah Victoria Permai' } } };
}

/* =========================================================
   3. LAPISAN DATA: DEMO
   ========================================================= */
const genTemp = () => String(Math.floor(100000 + Math.random() * 900000));
function DemoBackend() {
  const D = buildDemo();
  D.kontak = { nama: 'Admin Musholla', wa: '0812-0000-0001' };
  let current = null;
  let listener = () => {};
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
  const fail = (code) => { const e = new Error(code); e.code = code; return Promise.reject(e); };
  const prof = (u) => ({ uid: u.uid, name: u.name, role: u.role, santriId: u.santriId || null, mustChange: !!u.mustChange, approved: u.approved !== false });
  const bySlug = (nama) => D.users.find((x) => x.slug === slug(nama));
  return {
    mode: 'demo',
    async init(cb) { listener = cb; cb(null); },
    async login(nama, pass, staff) {
      const u = staff ? D.users.find((x) => x.role !== 'wali' && staffSlugs(nama).includes(x.slug)) || bySlug(nama) : bySlug(nama);
      if (!u || u.pass !== String(pass).replace(/\s/g, '')) return fail('auth/invalid-credential');
      current = u.uid; listener(prof(u)); return wait(true);
    },
    async loginAs(role) { const u = role === 'wali' ? D.users.find((x) => x.uid === 's1') : D.users.find((x) => x.role === role); current = u.uid; listener(prof(u)); },
    async register(nama, pass) {
      if (bySlug(nama)) return fail('auth/email-already-in-use');
      const u = { uid: 'w-' + uid(), name: nama, slug: slug(nama), role: 'wali', pass: String(pass), approved: false, createdAt: new Date().toISOString() };
      D.users.push(u); current = u.uid; listener(prof(u)); return wait(true);
    },
    async logout() { current = null; listener(null); },
    async changePassword(oldP, newP) { const u = D.users.find((x) => x.uid === current); if (u.pass !== oldP) return fail('auth/invalid-credential'); u.pass = newP; return wait(true); },
    async setNewPassword(newP) { const u = D.users.find((x) => x.uid === current); u.pass = newP; u.mustChange = false; return wait(true); },
    async getSantri(id) { const s = D.santri.find((x) => x.id === id); return wait(s ? clone(s) : null); },
    async listSantri() { return wait(clone(D.santri)); },
    async saveSantri(id, data) { const s = D.santri.find((x) => x.id === id); Object.assign(s, data); return wait(true); },
    async createOwnSantri(data) { const u = D.users.find((x) => x.uid === current); const id = 's-' + uid(); D.santri.push(Object.assign({ id, waliUid: current }, data, u.approved === false ? { pending: true } : {})); u.santriId = id; return wait(id); },
    async checkApproved() { const u = D.users.find((x) => x.uid === current); return wait(!!u && u.approved !== false); },
    async approveUser(id) { const u = D.users.find((x) => x.uid === id); if (u) { u.approved = true; const s = D.santri.find((x) => x.id === u.santriId); if (s) { delete s.pending; s.approvedAt = new Date().toISOString(); s.approvedBy = current; } } return wait(true); },
    async deleteSantri(id) {
      const s = D.santri.find((x) => x.id === id);
      D.santri = D.santri.filter((x) => x.id !== id); D.progres = D.progres.filter((p) => p.santriId !== id);
      if (s) D.users = D.users.filter((u) => u.uid !== s.waliUid);
      return wait(true);
    },
    async createSantriAccount(data) {
      if (bySlug(data.nama)) return fail('auth/email-already-in-use');
      const id = 's-' + uid(), wid = 'w-' + uid();
      D.users.push({ uid: wid, name: data.nama, slug: slug(data.nama), role: 'wali', santriId: id, pass: isoToPass(data.tglLahir) });
      D.santri.push(Object.assign({ id, waliUid: wid }, data)); return wait({ id, password: isoToPass(data.tglLahir) });
    },
    async createStaffAccount(d) {
      if (bySlug(d.nama)) return fail('auth/email-already-in-use');
      D.users.push({ uid: 'u-' + uid(), name: d.nama, slug: slug(d.nama), role: d.role, pass: d.password, mustChange: true }); return wait(true);
    },
    async listUsers() { return wait(D.users.map((u) => ({ uid: u.uid, name: u.name, role: u.role, santriId: u.santriId || null, approved: u.approved !== false, createdAt: u.createdAt || null }))); },
    async deleteProgres(id) { D.progres = D.progres.filter((p) => p.id !== id); return wait(true); },
    async getKontak() { return wait(clone(D.kontak || null)); },
    async saveKontak(v) { D.kontak = clone(v); return wait(true); },
    async getNotifState() { return wait(clone((D.notif || {})[current] || null)); },
    async saveNotifState(v) { D.notif = D.notif || {}; D.notif[current] = clone(v); return wait(true); },
    async setRole(id, role) { const u = D.users.find((x) => x.uid === id); if (u) u.role = role; return wait(true); },
    async deleteUser(id) {
      const u = D.users.find((x) => x.uid === id); if (!u) return wait(true);
      if (u.santriId) return this.deleteSantri(u.santriId);
      D.users = D.users.filter((x) => x.uid !== id); return wait(true);
    },
    async resetPassword(id) { const u = D.users.find((x) => x.uid === id); const t = genTemp(); u.pass = t; u.mustChange = true; return wait(t); },
    async requestReset(d) { D.requests.push(Object.assign({ id: 'r-' + uid(), createdAt: new Date().toISOString() }, d)); return wait(true); },
    async listResetRequests() { return wait(clone(D.requests)); },
    async deleteResetRequest(id) { D.requests = D.requests.filter((r) => r.id !== id); return wait(true); },
    async migrateLegacy() { return false; },
    async listDirectory() { return wait(D.santri.map((x) => ({ nama: x.nama, blok: x.blok || '' }))); },
    async listProgres(q) { let l = D.progres; if (q && q.santriId) l = l.filter((p) => p.santriId === q.santriId); if (q && q.waliUid) l = l.filter((p) => p.waliUid === q.waliUid); if (q && q.from) l = l.filter((p) => p.tanggal >= q.from); return wait(clone(l)); },
    async saveProgres(rec) { const id = rec.santriId + '_' + rec.tanggal; const i = D.progres.findIndex((p) => p.id === id); const r = Object.assign({}, rec, { id }); if (i >= 0) D.progres[i] = r; else D.progres.push(r); return wait(id); },
    async verifyProgres(id) { const p = D.progres.find((x) => x.id === id); if (p) { p.verified = true; p.verifiedAt = new Date().toISOString(); } return wait(true); },
    async listKajian() { return wait(clone(D.kajian)); },
    async saveKajian(data) { if (data.id) { const i = D.kajian.findIndex((k) => k.id === data.id); D.kajian[i] = clone(data); } else D.kajian.push(Object.assign({ id: 'k-' + uid() }, data)); return wait(true); },
    async deleteKajian(id) { D.kajian = D.kajian.filter((k) => k.id !== id); return wait(true); },
    async getSetting(key) { return wait(clone(D.settings[key] || null)); },
    async saveSetting(key, val) { D.settings[key] = clone(val); return wait(true); }
  };
}

/* =========================================================
   4. LAPISAN DATA: FIREBASE
   Koleksi: users/{uid}, logins/{slug}, santri/{id}, progres/{santriId_tanggal},
            kajian/{id}, settings/{key}, resetRequests/{id}
   ========================================================= */
function FirebaseBackend() {
  let A, F, FS, app, auth, db, listener = () => {}, busy = false;
  const base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
  const withId = (snap) => Object.assign({ id: snap.id }, snap.data());
  const now = () => new Date().toISOString();
  async function load() {
    const mods = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    A = mods[0]; F = mods[1]; FS = mods[2];
    app = A.initializeApp(CFG); auth = F.getAuth(app); db = FS.getFirestore(app);
  }
  async function profile(u) {
    const snap = await FS.getDoc(FS.doc(db, 'users', u.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const ok = ['admin', 'ustadz', 'wali'].includes(d.role);
    return { uid: u.uid, name: d.name, role: ok ? d.role : 'wali', roleRaw: d.role, roleBad: !ok, santriId: d.santriId || null, mustChange: !!d.mustChange, approved: d.approved !== false };
  }
  async function loginEmail(sl) {
    try { const d = await FS.getDoc(FS.doc(db, 'logins', sl)); if (d.exists()) return { email: d.data().email, exists: true }; } catch (e) { /* abaikan */ }
    return { email: sl + '@' + EMAIL_DOMAIN, exists: false };
  }
  // buat akun Auth tanpa mengganggu login admin (lewat aplikasi kedua)
  async function createAuth(sl, password, forceSuffix) {
    const sec = A.initializeApp(CFG, 'sec-' + Date.now() + uid());
    const secAuth = F.getAuth(sec);
    try {
      let email = sl + (forceSuffix ? '-' + uid().slice(0, 5) : '') + '@' + EMAIL_DOMAIN, cred;
      try { cred = await F.createUserWithEmailAndPassword(secAuth, email, password); }
      catch (e) { if (!/email-already-in-use/.test(e.code || '')) throw e; email = sl + '-' + uid().slice(0, 5) + '@' + EMAIL_DOMAIN; cred = await F.createUserWithEmailAndPassword(secAuth, email, password); }
      await F.signOut(secAuth);
      return { uid: cred.user.uid, email };
    } finally { try { await A.deleteApp(sec); } catch (e) { /* abaikan */ } }
  }
  async function ensureFreeName(nama) { const l = await loginEmail(slug(nama)); if (l.exists) { const e = new Error('auth/email-already-in-use'); e.code = 'auth/email-already-in-use'; throw e; } }
  async function batchUpdate(refs, data) {
    for (let i = 0; i < refs.length; i += 400) { const b = FS.writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.update(r, data)); await b.commit(); }
  }
  async function batchDelete(refs) {
    for (let i = 0; i < refs.length; i += 400) { const b = FS.writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
  }
  const api = {
    mode: 'firebase',
    async init(cb) {
      listener = cb; await load();
      F.onAuthStateChanged(auth, async (u) => {
        if (!u) return listener(null);
        if (busy) return; // profil sedang dibuat oleh register()
        try {
          let p = await profile(u);
          if (!p) { await new Promise((r) => setTimeout(r, 1500)); p = await profile(u); }
          if (!p) { await F.signOut(auth); return listener(null, 'Akun ini sudah tidak aktif. Silakan hubungi Admin musholla.'); }
          listener(p);
        } catch (e) { console.error(e); listener(null); }
      });
    },
    async login(nama, pass, staff) {
      let l = null;
      if (staff) { for (const sl of staffSlugs(nama)) { const x = await loginEmail(sl); if (x.exists) { l = x; break; } } }
      if (!l) l = await loginEmail(slug(nama));
      await F.signInWithEmailAndPassword(auth, l.email, String(pass).trim());
    },
    async register(nama, pass) {
      await ensureFreeName(nama);
      const sl = slug(nama);
      busy = true;
      try {
        let cred;
        try { cred = await F.createUserWithEmailAndPassword(auth, sl + '@' + EMAIL_DOMAIN, String(pass).trim()); }
        catch (e) { if (!/email-already-in-use/.test(e.code || '')) throw e; cred = await F.createUserWithEmailAndPassword(auth, sl + '-' + uid().slice(0, 5) + '@' + EMAIL_DOMAIN, String(pass).trim()); }
        const id = cred.user.uid;
        await FS.setDoc(FS.doc(db, 'users', id), { name: nama, slug: sl, role: 'wali', approved: false, createdAt: now() });
        await FS.setDoc(FS.doc(db, 'logins', sl), { email: cred.user.email, uid: id });
        busy = false; listener({ uid: id, name: nama, role: 'wali', santriId: null, mustChange: false, approved: false });
      } finally { busy = false; }
    },
    async logout() { await F.signOut(auth); },
    async changePassword(oldP, newP) {
      const u = auth.currentUser;
      await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, oldP));
      await F.updatePassword(u, newP);
    },
    async setNewPassword(newP) {
      const u = auth.currentUser;
      await F.updatePassword(u, newP);
      await FS.updateDoc(FS.doc(db, 'users', u.uid), { mustChange: false });
    },
    async getSantri(id) { const s = await FS.getDoc(FS.doc(db, 'santri', id)); return s.exists() ? withId(s) : null; },
    async listSantri() { const qs = await FS.getDocs(FS.collection(db, 'santri')); return qs.docs.map(withId); },
    async saveSantri(id, data) {
      await FS.setDoc(FS.doc(db, 'santri', id), data, { merge: true });
      if (data.blok !== undefined) { try { const s = await FS.getDoc(FS.doc(db, 'santri', id)); if (s.exists()) await FS.setDoc(FS.doc(db, 'directory', slug(s.data().nama)), { nama: s.data().nama, blok: data.blok, uid: s.data().waliUid || id }, { merge: true }); } catch (e) { console.error(e); } }
    },
    async createOwnSantri(data) {
      const me = auth.currentUser.uid;
      const ref = FS.doc(FS.collection(db, 'santri'));
      const ok = (await FS.getDoc(FS.doc(db, 'users', me))).data().approved !== false;
      await FS.setDoc(ref, Object.assign({ waliUid: me }, data, ok ? {} : { pending: true }));
      await FS.updateDoc(FS.doc(db, 'users', me), { santriId: ref.id });
      // nama baru masuk daftar login setelah dikonfirmasi admin
      if (ok) { try { await FS.setDoc(FS.doc(db, 'directory', slug(data.nama)), { nama: data.nama, blok: data.blok || '', uid: me }); } catch (e) { console.error(e); } }
      return ref.id;
    },
    async checkApproved() { const u = await FS.getDoc(FS.doc(db, 'users', auth.currentUser.uid)); return u.exists() && u.data().approved !== false; },
    async approveUser(id) {
      const u = await FS.getDoc(FS.doc(db, 'users', id)); if (!u.exists()) return;
      await FS.updateDoc(u.ref, { approved: true });
      const sid = u.data().santriId;
      if (sid) {
        const s = await FS.getDoc(FS.doc(db, 'santri', sid));
        if (s.exists()) {
          await FS.updateDoc(s.ref, { pending: FS.deleteField(), approvedAt: now(), approvedBy: auth.currentUser.uid });
          await FS.setDoc(FS.doc(db, 'directory', slug(s.data().nama)), { nama: s.data().nama, blok: s.data().blok || '', uid: id });
        }
      }
    },
    async deleteSantri(id) {
      const s = await FS.getDoc(FS.doc(db, 'santri', id));
      const qs = await FS.getDocs(FS.query(FS.collection(db, 'progres'), FS.where('santriId', '==', id)));
      await batchDelete(qs.docs.map((d) => d.ref));
      const wali = s.exists() ? (s.data().waliUid || id) : id;
      await FS.deleteDoc(FS.doc(db, 'santri', id));
      if (s.exists()) { try { await FS.deleteDoc(FS.doc(db, 'directory', slug(s.data().nama))); } catch (e) { /* abaikan */ } }
      const u = await FS.getDoc(FS.doc(db, 'users', wali));
      if (u.exists()) { const sl = u.data().slug || slug(u.data().name); await FS.deleteDoc(u.ref); try { await FS.deleteDoc(FS.doc(db, 'logins', sl)); } catch (e) { /* abaikan */ } }
    },
    async createSantriAccount(data) {
      await ensureFreeName(data.nama);
      const sl = slug(data.nama), password = isoToPass(data.tglLahir);
      const a = await createAuth(sl, password);
      const ref = FS.doc(FS.collection(db, 'santri'));
      await FS.setDoc(ref, Object.assign({ waliUid: a.uid }, data));
      await FS.setDoc(FS.doc(db, 'users', a.uid), { name: data.nama, slug: sl, role: 'wali', santriId: ref.id, createdAt: now() });
      await FS.setDoc(FS.doc(db, 'directory', sl), { nama: data.nama, blok: data.blok || '', uid: a.uid });
      await FS.setDoc(FS.doc(db, 'logins', sl), { email: a.email, uid: a.uid });
      return { id: ref.id, password };
    },
    async createStaffAccount(d) {
      await ensureFreeName(d.nama);
      const sl = slug(d.nama);
      const a = await createAuth(sl, d.password);
      await FS.setDoc(FS.doc(db, 'users', a.uid), { name: d.nama, slug: sl, role: d.role, mustChange: true, createdAt: now() });
      await FS.setDoc(FS.doc(db, 'logins', sl), { email: a.email, uid: a.uid });
    },
    async listUsers() { const qs = await FS.getDocs(FS.collection(db, 'users')); return qs.docs.map((d) => Object.assign({ uid: d.id }, d.data())); },
    async setRole(id, role) { await FS.updateDoc(FS.doc(db, 'users', id), { role }); },
    async deleteUser(id) {
      const u = await FS.getDoc(FS.doc(db, 'users', id)); if (!u.exists()) return;
      if (u.data().santriId) return api.deleteSantri(u.data().santriId);
      const sl = u.data().slug || slug(u.data().name);
      await FS.deleteDoc(u.ref); try { await FS.deleteDoc(FS.doc(db, 'logins', sl)); } catch (e) { /* abaikan */ }
    },
    // Password sementara: Firebase gratis tidak mengizinkan admin mengganti password orang lain,
    // jadi dibuat akun login baru (password sementara) lalu data dipindahkan ke akun baru itu.
    async resetPassword(oldUid) {
      const snap = await FS.getDoc(FS.doc(db, 'users', oldUid)); if (!snap.exists()) throw new Error('Akun tidak ditemukan');
      const u = snap.data(); const sl = u.slug || slug(u.name); const temp = genTemp();
      const a = await createAuth(sl, temp, true);
      await FS.setDoc(FS.doc(db, 'users', a.uid), Object.assign({}, u, { slug: sl, mustChange: true, resetAt: now() }));
      await FS.setDoc(FS.doc(db, 'logins', sl), { email: a.email, uid: a.uid });
      if (u.santriId) {
        await FS.updateDoc(FS.doc(db, 'santri', u.santriId), { waliUid: a.uid });
        const qs = await FS.getDocs(FS.query(FS.collection(db, 'progres'), FS.where('santriId', '==', u.santriId)));
        await batchUpdate(qs.docs.map((d) => d.ref), { waliUid: a.uid });
      }
      await FS.deleteDoc(snap.ref);
      return temp;
    },
    async listDirectory() { const qs = await FS.getDocs(FS.collection(db, 'directory')); return qs.docs.map((d) => ({ nama: d.data().nama, blok: d.data().blok || '' })); },
    async requestReset(d) { await FS.addDoc(FS.collection(db, 'resetRequests'), { nama: String(d.nama).slice(0, 79), wa: String(d.wa || '').slice(0, 29), pesan: String(d.pesan || '').slice(0, 299), createdAt: now() }); },
    async listResetRequests() { const qs = await FS.getDocs(FS.collection(db, 'resetRequests')); return qs.docs.map(withId); },
    async deleteResetRequest(id) { await FS.deleteDoc(FS.doc(db, 'resetRequests', id)); },
    // merapikan data yang dibuat versi sebelumnya (dijalankan otomatis saat admin login)
    async migrateLegacy() {
      const meta = await FS.getDoc(FS.doc(db, 'settings', 'meta'));
      if (meta.exists() && meta.data().schema >= 4) return false;
      const users = (await FS.getDocs(FS.collection(db, 'users'))).docs;
      for (const d of users) {
        const u = d.data(); const sl = u.slug || slug(u.name);
        if (!u.slug) await FS.updateDoc(d.ref, { slug: sl });
        const l = await FS.getDoc(FS.doc(db, 'logins', sl));
        if (!l.exists()) await FS.setDoc(FS.doc(db, 'logins', sl), { email: sl + '@' + EMAIL_DOMAIN, uid: d.id });
      }
      const santri = (await FS.getDocs(FS.collection(db, 'santri'))).docs;
      for (const d of santri) {
        if (d.data().waliUid) continue;
        await FS.updateDoc(d.ref, { waliUid: d.id });
        try { await FS.updateDoc(FS.doc(db, 'users', d.id), { santriId: d.id }); } catch (e) { /* abaikan */ }
        const qs = await FS.getDocs(FS.query(FS.collection(db, 'progres'), FS.where('santriId', '==', d.id)));
        await batchUpdate(qs.docs.map((x) => x.ref), { waliUid: d.id });
      }
      for (const d of (await FS.getDocs(FS.collection(db, 'santri'))).docs) {
        const x = d.data(); if (x.nama) await FS.setDoc(FS.doc(db, 'directory', slug(x.nama)), { nama: x.nama, blok: x.blok || '', uid: x.waliUid || d.id });
      }
      // akun pengurus (admin/ustadz) tidak boleh tercatat sebagai santri
      const staff = (await FS.getDocs(FS.collection(db, 'users'))).docs.filter((d) => ['admin', 'ustadz'].includes(d.data().role));
      for (const u of staff) {
        const own = (await FS.getDocs(FS.query(FS.collection(db, 'santri'), FS.where('waliUid', '==', u.id)))).docs;
        const legacy = await FS.getDoc(FS.doc(db, 'santri', u.id));
        if (legacy.exists() && !own.some((x) => x.id === u.id)) own.push(legacy);
        for (const sd of own) {
          const pq = await FS.getDocs(FS.query(FS.collection(db, 'progres'), FS.where('santriId', '==', sd.id)));
          await batchDelete(pq.docs.map((x) => x.ref));
          if (sd.data().nama) { try { await FS.deleteDoc(FS.doc(db, 'directory', slug(sd.data().nama))); } catch (e) { /* abaikan */ } }
          await FS.deleteDoc(sd.ref);
        }
        if (u.data().santriId) await FS.updateDoc(u.ref, { santriId: FS.deleteField() });
      }
      await FS.setDoc(FS.doc(db, 'settings', 'meta'), { schema: 4, migratedAt: now() });
      return true;
    },
    async listProgres(q) {
      const col = FS.collection(db, 'progres');
      let qq = col;
      if (q && q.waliUid) qq = FS.query(col, FS.where('waliUid', '==', q.waliUid));
      else if (q && q.santriId) qq = FS.query(col, FS.where('santriId', '==', q.santriId));
      else if (q && q.from) qq = FS.query(col, FS.where('tanggal', '>=', q.from));
      const qs = await FS.getDocs(qq);
      let l = qs.docs.map(withId);
      if (q && (q.santriId || q.waliUid) && q.from) l = l.filter((p) => p.tanggal >= q.from);
      return l;
    },
    async saveProgres(rec) { const id = rec.santriId + '_' + rec.tanggal; const r = Object.assign({}, rec); delete r.id; await FS.setDoc(FS.doc(db, 'progres', id), r); return id; },
    async verifyProgres(id) { await FS.updateDoc(FS.doc(db, 'progres', id), { verified: true, verifiedAt: now() }); },
    async deleteProgres(id) { await FS.deleteDoc(FS.doc(db, 'progres', id)); },
    async getKontak() { const d = await FS.getDoc(FS.doc(db, 'publicInfo', 'kontak')); return d.exists() ? d.data() : null; },
    async saveKontak(v) { await FS.setDoc(FS.doc(db, 'publicInfo', 'kontak'), v); },
    async getNotifState() { const d = await FS.getDoc(FS.doc(db, 'notifState', auth.currentUser.uid)); return d.exists() ? d.data() : null; },
    async saveNotifState(v) { await FS.setDoc(FS.doc(db, 'notifState', auth.currentUser.uid), v); },
    async listKajian() { const qs = await FS.getDocs(FS.collection(db, 'kajian')); return qs.docs.map(withId); },
    async saveKajian(data) { const d = Object.assign({}, data); const id = d.id; delete d.id; if (id) await FS.setDoc(FS.doc(db, 'kajian', id), d); else await FS.addDoc(FS.collection(db, 'kajian'), d); },
    async deleteKajian(id) { await FS.deleteDoc(FS.doc(db, 'kajian', id)); },
    async getSetting(key) { const s = await FS.getDoc(FS.doc(db, 'settings', key)); return s.exists() ? s.data() : null; },
    async saveSetting(key, val) { await FS.setDoc(FS.doc(db, 'settings', key), val); }
  };
  return api;
}

const API = DEMO ? DemoBackend() : FirebaseBackend();
(function normalizeNames() {
  const wrap = (k, f) => { const o = API[k]; if (o) API[k] = async (...a) => f(await o.apply(API, a)); };
  wrap('getSantri', normSantri);
  wrap('listSantri', (l) => (l || []).map(normSantri));
  wrap('listDirectory', (l) => (l || []).map((d) => Object.assign(d, { nama: titleCase(d.nama) })));
  wrap('listUsers', (l) => (l || []).map((u) => Object.assign(u, { name: titleCase(u.name) })));
  wrap('listProgres', (l) => (l || []).map((r) => Object.assign(r, { santriNama: titleCase(r.santriNama) })));
  const init = API.init; API.init = (cb) => init.call(API, (u, m) => cb(u ? Object.assign(u, { name: titleCase(u.name) }) : u, m));
})();

function errText(e) {
  const c = (e && (e.code || e.message)) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return 'Nama atau password salah. Password awal adalah tanggal lahir santri format DDMMYY (contoh 050817).';
  if (/email-already-in-use/.test(c)) return 'Nama ini sudah terdaftar. Silakan login, atau tambahkan nama belakang agar berbeda.';
  if (/weak-password/.test(c)) return 'Password minimal 6 karakter.';
  if (/too-many-requests/.test(c)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
  if (/network/.test(c)) return 'Koneksi internet bermasalah. Coba lagi.';
  if (/permission/.test(c)) return 'Akun Anda tidak punya izin untuk tindakan ini.';
  if (/tidak ditemukan/.test(c)) return 'Akun tidak ditemukan. Muat ulang halaman lalu coba lagi.';
  if (/requires-recent-login/.test(c)) return 'Silakan logout lalu login ulang, kemudian coba lagi.';
  return 'Terjadi kesalahan: ' + c;
}

/* =========================================================
   5. STATE
   ========================================================= */
const S = {
  ready: false, user: null, route: 'beranda', authView: 'login', drawer: false, notifOpen: false, sheet: false,
  loginTab: 'wali', passMode: 'tgl', dir: [], santriTab: 'peta', petaFilter: 'Semua', isiTab: 'cepat', isiDate: null, quick: null, calMonth: null, histN: 10,
  mySantri: null, santriList: [], progres: [], kajian: [], infaq: null, users: [],
  selSantri: null, form: null, kajianTab: 'next', regPrefill: null, loading: false, resets: [], authMsg: '',
  ns: null, nFilter: 'semua', kontak: null, simOk: ''
};
const isStaff = () => S.user && (S.user.role === 'admin' || S.user.role === 'ustadz');
const isAdmin = () => S.user && S.user.role === 'admin';
const santriById = (id) => (S.user && S.user.role === 'wali' ? (S.mySantri && S.mySantri.id === id ? S.mySantri : null) : S.santriList.find((s) => s.id === id));
const allSantri = () => (S.user && S.user.role === 'wali' ? (S.mySantri ? [S.mySantri] : []) : S.santriList.filter((x) => !x.pending).sort((a, b) => a.nama.localeCompare(b.nama)));
const sortDesc = (l) => l.slice().sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));

/* tema gelap */
function initTheme() {
  let t = null;
  try { t = localStorage.getItem('ds-theme'); } catch (e) { /* abaikan */ }
  if (!t) { const r = document.documentElement.getAttribute('data-theme'); t = r === 'dark' || (!r && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; }
  document.body.classList.toggle('dark', t === 'dark');
}
function toggleTheme() {
  const dark = !document.body.classList.contains('dark');
  document.body.classList.toggle('dark', dark);
  try { localStorage.setItem('ds-theme', dark ? 'dark' : 'light'); } catch (e) { /* abaikan */ }
  render();
}

async function loadData() {
  S.loading = true;
  const u = S.user;
  try {
    const pendingWali = u.role === 'wali' && u.approved === false;
    const jobs = pendingWali ? [] : [API.listKajian().then((v) => { S.kajian = v; }), API.getSetting('infaq').then((v) => { S.infaq = v; }),
      API.getNotifState().then((v) => { S.ns = nsNorm(v); }).catch((e) => { console.error(e); S.ns = nsNorm(null); })];
    jobs.push(API.getKontak().then((v) => { S.kontak = v; }).catch(() => { S.kontak = null; }));
    if (u.role === 'admin') { try { if (await API.migrateLegacy()) toast('Data lama sudah dirapikan otomatis.'); } catch (e) { console.error(e); } }
    if (u.role === 'wali') {
      jobs.push((u.santriId ? API.getSantri(u.santriId) : Promise.resolve(null)).then((v) => { S.mySantri = v; }));
      if (!pendingWali) jobs.push(API.listProgres({ waliUid: u.uid }).then((v) => { S.progres = v; }));
    } else {
      jobs.push(API.listSantri().then((v) => { S.santriList = v; }));
      jobs.push(API.listProgres({ from: addDays(todayISO(), -120) }).then((v) => { S.progres = v; }));
      if (u.role === 'admin') { jobs.push(API.listUsers().then((v) => { S.users = v; })); jobs.push(API.listResetRequests().then((v) => { S.resets = v; })); }
    }
    await Promise.all(jobs);
  } catch (e) { console.error(e); toast(errText(e)); }
  S.loading = false;
}

/* =========================================================
   6. TAMPILAN UMUM
   ========================================================= */
const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  toastRoot.appendChild(el); setTimeout(() => el.remove(), 3600);
}
function openModal(html) { modalRoot.innerHTML = '<div class="modal-bg" data-act="modal-bg"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>'; const f = modalRoot.querySelector('input,select,textarea,button'); if (f) f.focus(); }
function closeModal() { modalRoot.innerHTML = ''; }
function popup(title, text) {
  openModal('<div class="center"><div class="okcircle">' + ic('check') + '</div><h2>' + esc(title) + '</h2><p class="muted" style="margin:0">' + esc(text) + '</p></div><button class="btn block" data-act="close-modal">Oke</button>');
}
function confirmBox(text, actLabel, act, id) {
  openModal('<h2>Konfirmasi</h2><p style="margin:0">' + esc(text) + '</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-act="close-modal">Batal</button><button class="btn danger" data-act="' + esc(act) + '" data-id="' + esc(id) + '">' + esc(actLabel) + '</button></div>');
}

function posText(p, short) {
  if (!p) return '-';
  if (!p.hadir) return 'Tidak hadir' + (p.alasan ? ' (' + p.alasan + ')' : '');
  const parts = [];
  if (p.iqro) parts.push('Iqro jilid ' + p.iqro.jilid + ' hal. ' + p.iqro.halaman);
  if (p.alquran) parts.push((short ? '' : 'Alquran: ') + p.alquran.surat + ' ' + p.alquran.ayat + ' (juz ' + p.alquran.juz + ')');
  if (p.tahfidz) parts.push('Hafalan: ' + p.tahfidz.surat + ' ' + p.tahfidz.ayat + (short ? '' : ' (juz ' + p.tahfidz.juz + ')'));
  return parts.join(' · ') || '-';
}
const lastHadir = (sid) => sortDesc(S.progres.filter((p) => p.santriId === sid && p.hadir))[0];
function statusPill(p) {
  const w = S.user && S.user.role === 'wali';
  if (!p.hadir) return '<span class="pill no">' + 'Tidak hadir' + (p.alasan ? ' · ' + esc(p.alasan) : '') + '</span>';
  return p.verified ? '<span class="pill ok">' + (w ? 'Sudah dicek' : 'Terverifikasi') + '</span>' : '<span class="pill wait">' + (w ? 'Belum dicek' : 'Menunggu') + '</span>';
}
const statusText = (p) => (!p.hadir ? '' : p.status === 'Diulang' ? '<span class="st-ulang">Diulang</span>' : '<span class="st-lanjut">Lanjut</span>');

/* ---------- masuk dengan sidik jari ----------
   Memakai sensor HP lewat WebAuthn (passkey bawaan browser). Sidik jari tidak pernah keluar dari HP;
   browser hanya memastikan pemilik HP yang menyentuh. Setelah lolos, aplikasi memakai nama & password
   yang disimpan terenkripsi di HP ini (kunci AES tidak bisa diekspor, disimpan di IndexedDB). */
const FPX = { ok: false, key: 'ds-fp' };
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
function fpGet() { try { return JSON.parse(localStorage.getItem(FPX.key) || 'null'); } catch (e) { return null; } }
function fpSet(v) { try { if (v) localStorage.setItem(FPX.key, JSON.stringify(v)); else localStorage.removeItem(FPX.key); } catch (e) { /* abaikan */ } }
function fpSkipKey(nama) { return 'ds-fp-skip-' + slug(nama); }
function fpDb() {
  return new Promise((res, rej) => { const r = indexedDB.open('ds-fp-db', 1); r.onupgradeneeded = () => r.result.createObjectStore('keys'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function fpKey(create) {
  const db = await fpDb();
  const get = () => new Promise((res, rej) => { const t = db.transaction('keys').objectStore('keys').get('k'); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); });
  let k = await get();
  if (!k && create) {
    k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await new Promise((res, rej) => { const t = db.transaction('keys', 'readwrite').objectStore('keys').put(k, 'k'); t.onsuccess = res; t.onerror = () => rej(t.error); });
  }
  return k;
}
async function fpInit() {
  try {
    FPX.ok = !!(window.isSecureContext && window.PublicKeyCredential && window.indexedDB && window.crypto && crypto.subtle &&
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch (e) { FPX.ok = false; }
}
async function fpEnroll(nama, pass, staff, label) {
  const uid = S.user ? S.user.uid : '';
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Data Santri Al-Falah', id: location.hostname },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: nama, displayName: label || nama },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
  const k = await fpKey(true); const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(pass));
  fpSet({ id: b64(cred.rawId), uid, nama, staff: !!staff, label: label || nama, iv: b64(iv), ct: b64(ct), at: new Date().toISOString() });
}
async function fpUpdatePass(pass) {
  const f = fpGet(); if (!f || !S.user || f.uid !== S.user.uid) return;
  try { const k = await fpKey(false); if (!k) return; const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(pass)); fpSet(Object.assign(f, { iv: b64(iv), ct: b64(ct) })); } catch (e) { console.error(e); }
}
async function fpUnlock() {
  const f = fpGet(); if (!f) return null;
  await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64(f.id) }], userVerification: 'required', timeout: 60000 } });
  const k = await fpKey(false); if (!k) throw new Error('fp-key');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, k, unb64(f.ct));
  return { nama: f.nama, pass: new TextDecoder().decode(pt), staff: f.staff };
}
// setelah login dengan password: tawarkan sidik jari (sekali per akun per HP, bila belum aktif)
function fpAfterLogin(nama, pass, staff) {
  if (!FPX.ok) return;
  const f = fpGet(); if (f && slug(f.nama) === slug(nama)) { fpUpdatePass(pass); return; }
  try { if (localStorage.getItem(fpSkipKey(nama))) return; } catch (e) { /* abaikan */ }
  S.fpOffer = { nama, pass, staff };
  let n = 0; const t = setInterval(() => {
    n++; if (n > 40 || !S.fpOffer) return clearInterval(t);
    if (S.ready && S.user && !S.loading && document.querySelector('.shell')) {
      clearInterval(t);
      if (S.user.mustChange || S.user.approved === false) { S.fpOffer = null; return; }
      openModal(fpOfferHTML());
    }
  }, 250);
}
function fpOfferHTML() {
  return '<div class="center"><div class="fpcircle">' + ic('finger') + '</div><h2>Masuk lebih cepat dengan sidik jari?</h2>' +
    '<p class="muted" style="margin:0;line-height:1.55">Lain kali cukup sentuh sensor sidik jari HP ini, tanpa mengetik nama dan password. Sidik jari tetap tersimpan di HP Anda, tidak dikirim ke aplikasi.</p></div>' +
    '<button class="btn block xl" data-act="fp-enroll">' + ic('finger') + 'Aktifkan sidik jari</button><button class="btn ghost block" data-act="fp-later">Nanti saja</button>' +
    '<p class="hint" style="margin:0;text-align:center">Bisa diatur lagi di ' + (isWali() ? 'Profil' : 'Pengaturan') + ' → Masuk dengan sidik jari</p>';
}
function fpCardHTML() {
  if (!FPX.ok) return '';
  const f = fpGet();
  const on = !!(f && S.user && f.uid === S.user.uid);
  return '<section class="card"><div class="row"><span class="fpmini">' + ic('finger') + '</span><div class="grow"><h2 style="font-size:16px">Masuk dengan sidik jari</h2><div class="muted small">' +
    (on ? 'Aktif di HP ini.' : f ? 'Di HP ini sedang aktif untuk akun ' + esc(f.label) + '.' : 'Belum aktif di HP ini.') + '</div></div>' +
    (on ? '<button class="btn sm ghost" data-act="fp-off">Matikan</button>' : '<button class="btn sm" data-act="fp-setup">Aktifkan</button>') + '</div></section>';
}

/* ---------- pemberitahuan ----------
   Dihitung dari data; status (sudah dilihat / dibaca / dibersihkan) dan riwayat 30 hari
   disimpan per akun (Firestore notifState/{uid}). */
const ALPA = (p) => !p.hadir && !['Izin', 'Sakit'].includes(p.alasan);
const NKIND = { reg: ['gold', 'userplus'], lock: ['gold', 'lock'], warn: ['warn', 'warn'], ok: ['ok', 'check'], wait: ['gold', 'clock'], add: ['ok', 'userplus'] };
const NCAT = { pendaftaran: 'Pendaftaran', password: 'Password', kehadiran: 'Kehadiran', verifikasi: 'Verifikasi wali', santri: 'Santri baru', progres: 'Progres' };
function computeNotifs() {
  const out = [];
  const wali = S.user.role === 'wali';
  const groups = {}; const verDay = {};
  S.progres.forEach((p) => { (groups[p.santriId] = groups[p.santriId] || []).push(p); });
  const nameOf = (sid, l) => { const s = santriById(sid); return s ? s.nama : (l[0] && l[0].santriNama) || 'Santri'; };
  const atOf = (d) => (String(d || '').length > 10 ? d : (d || todayISO()) + 'T07:00:00.000Z');
  Object.keys(groups).forEach((sid) => {
    if (!wali && !allSantri().some((x) => x.id === sid)) return;
    const recs = sortDesc(groups[sid]);
    const nm = nameOf(sid, recs);
    if (recs.length >= 3 && recs.slice(0, 3).every(ALPA)) out.push({ id: 'abs-' + sid + '-' + recs[0].tanggal, k: 'warn', cat: 'kehadiran', t: (wali ? 'Ananda ' + nm : nm) + ' tidak hadir 3 kali berturut-turut', sub: 'Terakhir ' + fmtMid(recs[0].tanggal), target: wali ? 'Lihat perkembangan' : 'Ingatkan wali via WhatsApp', route: wali ? 'progres' : 'ingatkan', hl: 'abs-' + sid, at: atOf(recs[0].tanggal), dOnly: 1 });
    const h = recs.filter((p) => p.hadir);
    if (h.length >= 3 && h.slice(0, 3).every((p) => !p.verified)) out.push({ id: 'cek3-' + sid + '-' + h[0].tanggal, k: 'wait', cat: 'verifikasi', t: wali ? 'Anda belum mengecek progres 3 kali berturut-turut' : 'Wali ' + nm + ' belum cek progres 3 kali', sub: 'Terakhir ' + fmtMid(h[0].tanggal), target: wali ? 'Cek progres sekarang' : 'Ingatkan wali', route: wali ? 'progres' : 'ingatkan', hl: 'cek-' + sid, at: atOf(h[0].tanggal), dOnly: 1 });
    if (wali) {
      h.filter((p) => !p.verified).forEach((p) => out.push({ id: 'pv-' + p.id, k: 'wait', cat: 'progres', t: 'Progres ' + fmtMid(p.tanggal) + ' sudah diisi ustadz', sub: posText(p, true), target: 'Lihat perkembangan', route: 'progres', verify: p.id, at: atOf(p.createdAt || p.tanggal) }));
    } else {
      const lim = addDays(todayISO(), -1);
      h.filter((p) => p.verified && p.verifiedAt && iso(new Date(p.verifiedAt)) >= lim).forEach((p) => { const d = iso(new Date(p.verifiedAt)); (verDay[d] = verDay[d] || []).push({ nm: panggil(santriById(sid) || { nama: nm }), at: p.verifiedAt }); });
    }
  });
  // kabar verifikasi wali digabung per hari agar tidak menenggelamkan pemberitahuan penting
  Object.keys(verDay).forEach((d) => {
    const l = verDay[d].sort((a, b) => (a.at < b.at ? 1 : -1)); const names = [...new Set(l.map((x) => x.nm))];
    out.push({ id: 'ver-' + d, k: 'ok', cat: 'verifikasi', t: names.length + ' wali sudah mengecek progres ' + (d === todayISO() ? 'hari ini' : 'kemarin'), sub: names.slice(0, 4).join(', ') + (names.length > 4 ? ' +' + (names.length - 4) + ' lainnya' : ''), target: 'Lihat rapor kelas', route: 'santri', tab: 'rapor', at: l[0].at });
  });
  if (isAdmin()) {
    S.users.filter((u) => u.role === 'wali' && u.approved === false).forEach((u) => out.push({ id: 'reg-' + u.uid, k: 'reg', cat: 'pendaftaran', t: 'Pendaftaran baru: ' + u.name, sub: 'Wali santri, menunggu konfirmasi', target: 'Periksa & setujui', route: 'pengaturan', hl: 'pend-' + u.uid, at: u.createdAt || new Date().toISOString() }));
    S.resets.forEach((r) => out.push({ id: 'pw-' + r.id, k: 'lock', cat: 'password', t: r.nama + ' minta reset password', sub: r.wa ? 'WA ' + r.wa : 'Lupa password', target: 'Buat password sementara', route: 'pengaturan', hl: 'req-' + r.id, at: r.createdAt || new Date().toISOString() }));
  }
  if (!wali) {
    // santri baru (ditambah pengurus lain atau pendaftaran wali yang disetujui) dalam 14 hari terakhir
    const lim = addDays(todayISO(), -14);
    const mine = (x) => (x.addedByUid ? x.addedByUid === S.user.uid : x.addedBy === dispName(S.user));
    S.santriList.filter((x) => !x.pending).forEach((x) => {
      const sub = x.tingkatan + (x.blok ? ' · Blok ' + x.blok + ' / ' + (x.noRumah || '-') : '');
      if (x.createdAt && x.addedBy && String(x.createdAt).slice(0, 10) >= lim && !mine(x)) out.push({ id: 'add-' + x.id, k: 'add', cat: 'santri', t: x.addedBy + ' menambah santri ' + x.nama, sub, target: 'Lihat data santri', route: 'datasantri', hl: 'row-' + x.id, at: x.createdAt });
      else if (x.approvedAt && String(x.approvedAt).slice(0, 10) >= lim && x.approvedBy !== S.user.uid) out.push({ id: 'add-' + x.id, k: 'add', cat: 'santri', t: 'Santri baru: ' + x.nama, sub: 'Pendaftaran wali disetujui Admin · ' + sub, target: 'Lihat data santri', route: 'datasantri', hl: 'row-' + x.id, at: x.approvedAt });
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}
function notifHTML(n) {
  const icn = n.k === 'ok' ? 'check' : n.k === 'warn' ? 'warn' : 'clock';
  return '<div class="notif ' + (n.k === 'ok' || n.k === 'add' ? 'ok' : n.k === 'warn' ? 'warn' : 'wait') + '">' + ic(icn) + '<div class="grow">' + esc(n.t) + '.' + (n.verify ? '<div style="margin-top:6px"><button class="btn sm" data-act="verify" data-id="' + esc(n.verify) + '">Sudah saya cek</button></div>' : '') + '</div></div>';
}
function nsNorm(v) { v = v || {}; return { seen: v.seen || {}, read: v.read || {}, cleared: v.cleared || {}, hist: Array.isArray(v.hist) ? v.hist : [] }; }
let nsTimer = null;
function nsSave() { clearTimeout(nsTimer); nsTimer = setTimeout(() => { if (S.ns && S.user) API.saveNotifState(S.ns).catch((e) => console.error(e)); }, 700); }
// catat pemberitahuan baru ke riwayat (disimpan 30 hari, maks. 200)
function nsSync(list) {
  if (!S.ns) S.ns = nsNorm(null);
  const ns = S.ns; let ch = false;
  const have = new Set(ns.hist.map((x) => x.id));
  const rec = (n) => ({ id: n.id, k: n.k, cat: n.cat, t: n.t, sub: n.sub || '', target: n.target || '', route: n.route || '', hl: n.hl || '', sel: n.sel || '', tab: n.tab || '', dOnly: n.dOnly || 0, at: n.at || new Date().toISOString() });
  list.forEach((n) => {
    if (!have.has(n.id)) { ns.hist.push(rec(n)); ch = true; return; }
    const h = ns.hist.find((x) => x.id === n.id);
    if (h.t !== n.t) { Object.assign(h, rec(n)); delete ns.seen[n.id]; delete ns.read[n.id]; delete ns.cleared[n.id]; ch = true; } // isi berubah (mis. jumlah wali bertambah): tampil lagi sebagai baru
  });
  const lim = new Date(Date.now() - 30 * 864e5).toISOString();
  const before = ns.hist.length;
  ns.hist = ns.hist.filter((x) => x.at >= lim).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 200);
  if (ns.hist.length !== before) ch = true;
  if (ch) {
    const keep = new Set(ns.hist.map((x) => x.id).concat(list.map((n) => n.id)));
    ['seen', 'read', 'cleared'].forEach((k) => Object.keys(ns[k]).forEach((id) => { if (!keep.has(id)) delete ns[k][id]; }));
    nsSave();
  }
}
const nsUnseen = (list) => list.filter((n) => !S.ns.seen[n.id] && !S.ns.cleared[n.id]);
function relTime(at) {
  if (!at) return '';
  const d = new Date(at); const m = Math.round((Date.now() - d) / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return m + ' menit lalu';
  const day = iso(d);
  const hh = String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
  if (day === todayISO()) return Math.round(m / 60) + ' jam lalu';
  if (day === addDays(todayISO(), -1)) return 'Kemarin ' + hh;
  return fmtMid(day);
}
function nItemHTML(n, unread) {
  const k = NKIND[n.k] || NKIND.wait;
  return '<div class="ni' + (unread ? ' unread' : '') + '"><button class="ni-main" data-act="notif-go" data-id="' + esc(n.id) + '">' +
    '<span class="ni-ic ' + k[0] + '">' + ic(k[1]) + '</span><span class="grow"><span class="ni-t">' + esc(n.t) + '</span><span class="ni-s">' + esc([n.sub, n.dOnly ? '' : relTime(n.at)].filter(Boolean).join(' · ')) + '</span>' +
    (n.target ? '<span class="ni-go">' + esc(n.target) + ic('right') + '</span>' : '') + '</span>' + (unread ? '<span class="ni-dot" aria-label="belum dibaca"></span>' : '') + '</button>' +
    (n.verify && !S.ns.read[n.id] ? '<div class="ni-act"><button class="btn sm" data-act="verify" data-id="' + esc(n.verify) + '" data-nid="' + esc(n.id) + '">' + ic('check') + 'Sudah saya cek</button></div>' : '') + '</div>';
}
function notifPanelHTML(list) {
  const vis = list.filter((n) => !S.ns.cleared[n.id]);
  const baru = vis.filter((n) => !S.ns.read[n.id]);
  const lama = vis.filter((n) => S.ns.read[n.id]).slice(0, 3);
  return '<div class="np-back" data-act="notif" aria-hidden="true"></div><section class="notif-panel" role="dialog" aria-label="Pemberitahuan">' +
    '<div class="np-head"><div class="grow"><b>Pemberitahuan</b><small>' + (baru.length ? baru.length + ' baru' : 'Tidak ada yang baru') + '</small></div>' +
    (vis.length ? '<button class="btn sm ghost" data-act="notif-clear">' + ic('trash') + 'Bersihkan</button>' : '') + '<button class="iconbtn sm" data-act="notif" aria-label="Tutup">' + ic('x') + '</button></div>' +
    (baru.length ? '<div class="np-cap">BARU</div><div class="np-list">' + baru.map((n) => nItemHTML(n, true)).join('') + '</div>' : '') +
    (lama.length ? '<div class="np-cap">SUDAH DIBACA</div><div class="np-list">' + lama.map((n) => nItemHTML(n, false)).join('') + '</div>' : '') +
    (!vis.length ? '<div class="empty">Tidak ada pemberitahuan. Pemberitahuan lama tetap ada di riwayat.</div>' : '') +
    '<button class="btn soft block" data-act="nav" data-route="notif">' + ic('hist') + 'Lihat semua riwayat</button></section>';
}
function pageNotif() {
  const ns = S.ns || nsNorm(null);
  const cats = [...new Set(ns.hist.map((x) => x.cat).filter(Boolean))];
  const f = cats.includes(S.nFilter) ? S.nFilter : 'semua';
  const list = ns.hist.filter((x) => f === 'semua' || x.cat === f);
  const today = todayISO(), yest = addDays(today, -1), wk = addDays(today, -6);
  const grp = { 'HARI INI': [], 'KEMARIN': [], 'PEKAN INI': [], 'LEBIH LAMA': [] };
  list.forEach((x) => { const d = iso(new Date(x.at)); (d === today ? grp['HARI INI'] : d === yest ? grp['KEMARIN'] : d >= wk ? grp['PEKAN INI'] : grp['LEBIH LAMA']).push(x); });
  let html = '<div class="row" style="justify-content:space-between"><span class="muted small">Disimpan 30 hari terakhir</span>' + (ns.hist.length ? '<button class="btn sm danger-ghost" data-act="notif-hist-clear">' + ic('trash') + 'Hapus riwayat</button>' : '') + '</div>';
  html += '<div class="tabs" role="tablist" aria-label="Jenis pemberitahuan">' + ['semua'].concat(cats).map((c) => '<button role="tab" data-act="n-filter" data-v="' + c + '" aria-pressed="' + (f === c) + '">' + (c === 'semua' ? 'Semua' : esc(NCAT[c] || c)) + '</button>').join('') + '</div>';
  if (!list.length) return html + '<div class="empty">Belum ada riwayat pemberitahuan.</div>';
  Object.keys(grp).forEach((g) => { if (grp[g].length) html += '<div class="np-cap">' + g + '</div><section class="card np-list" style="padding:4px 12px">' + grp[g].map((n) => nItemHTML(n, !ns.read[n.id])).join('') + '</section>'; });
  return html;
}
function highlight(id) {
  if (!id) return;
  setTimeout(() => { const el = document.getElementById(id); if (!el) return; el.classList.add('hl'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
}

/* grafik batang bertumpuk */
function chartHTML(buckets) {
  const max = Math.max(1, ...buckets.map((b) => b.lanjut + b.ulang + b.absen));
  const bars = buckets.map((b) => {
    const tot = b.lanjut + b.ulang + b.absen;
    const h = (v) => (v / max * 100).toFixed(1) + '%';
    return '<div class="bar" title="' + esc(b.label + ': Lanjut ' + b.lanjut + ', Diulang ' + b.ulang + ', Tidak hadir ' + b.absen) + '">' +
      (tot ? '<span class="n" style="bottom:calc(' + h(tot) + ' + 4px)">' + tot + '</span>' : '') +
      (b.absen ? '<i class="c-absen" style="height:' + h(b.absen) + '"></i>' : '') +
      (b.ulang ? '<i class="c-ulang" style="height:' + h(b.ulang) + '"></i>' : '') +
      (b.lanjut ? '<i class="c-lanjut" style="height:' + h(b.lanjut) + '"></i>' : '') + '</div>';
  }).join('');
  return '<div class="chart" style="padding-top:20px">' + bars + '</div><div class="xlabels">' + buckets.map((b) => '<span>' + esc(b.label) + '</span>').join('') + '</div>' +
    '<div class="legend"><span><i class="c-lanjut"></i>Lanjut</span><span><i class="c-ulang"></i>Diulang</span><span><i class="c-absen"></i>Tidak hadir</span></div>';
}
function weekBuckets(recs, n) {
  const t = toDate(todayISO()); const dow = (t.getDay() + 6) % 7; const monday = addDays(todayISO(), -dow);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const from = addDays(monday, -7 * i), to = addDays(from, 6);
    const r = recs.filter((p) => p.tanggal >= from && p.tanggal <= to);
    const d = toDate(from);
    out.push({ label: d.getDate() + ' ' + BLN3[d.getMonth()], lanjut: r.filter((p) => p.hadir && p.status !== 'Diulang').length, ulang: r.filter((p) => p.hadir && p.status === 'Diulang').length, absen: r.filter((p) => !p.hadir).length });
  }
  return out;
}
function dayBuckets(recs, n) {
  const dates = [...new Set(recs.map((p) => p.tanggal))].sort().slice(-n);
  return dates.map((d) => { const r = recs.filter((p) => p.tanggal === d); return { label: fmtMid(d).split(',')[0] + ' ' + toDate(d).getDate(), lanjut: r.filter((p) => p.hadir && p.status !== 'Diulang').length, ulang: r.filter((p) => p.hadir && p.status === 'Diulang').length, absen: r.filter((p) => !p.hadir).length }; });
}

/* =========================================================
   6b. PERHITUNGAN GRAFIK & POSISI OTOMATIS
   ========================================================= */
const IQRO_HALAMAN = window.IQRO_HALAMAN || 40;   // asumsi jumlah halaman per jilid Iqro
const JUZ_TOTAL = {}; // jumlah ayat per juz
Object.keys(JUZ).forEach((j) => { JUZ_TOTAL[j] = JUZ[j].reduce((a, s) => a + (s[2] - s[1] + 1), 0); });
const JUZ_BEFORE = {}; // jumlah ayat sebelum juz j
(function () { let acc = 0; for (let j = 1; j <= 30; j++) { JUZ_BEFORE[j] = acc; acc += JUZ_TOTAL[j] || 0; } })();
const ayatEnd = (ayat) => { const n = String(ayat || '').match(/\d+/g); return n ? +n[n.length - 1] : 0; };
const ayatStart = (ayat) => { const n = String(ayat || '').match(/\d+/g); return n ? +n[0] : 0; };
/* posisi dalam juz: jumlah ayat yang sudah dilewati (0..total) */
function withinJuz(q) {
  const list = JUZ[q.juz] || []; let acc = 0;
  for (const s of list) { if (s[0] === q.surat) return acc + Math.max(0, Math.min(s[2], ayatEnd(q.ayat)) - s[1] + 1); acc += s[2] - s[1] + 1; }
  return 0;
}
const quranAbs = (q) => (JUZ_BEFORE[q.juz] || 0) + withinJuz(q);
const iqroAbs = (q) => (q.jilid - 1) * IQRO_HALAMAN + (+q.halaman || 0);
const lastOf = (recs, key) => sortDesc(recs.filter((p) => p.hadir && p[key]))[0];

/* saran posisi berikutnya dari catatan terakhir */
function nextPos(sid, beforeDate) {
  const recs = S.progres.filter((p) => p.santriId === sid && p.hadir && (!beforeDate || p.tanggal < beforeDate));
  const last = sortDesc(recs)[0];
  if (!last) return null;
  const same = last.status === 'Diulang';
  const out = {};
  if (last.iqro) {
    let j = +last.iqro.jilid, h = +last.iqro.halaman;
    if (!same) { h += 1; if (h > IQRO_HALAMAN) { h = 1; j = Math.min(6, j + 1); } }
    out.iqro = { jilid: j, halaman: h };
  }
  ['alquran', 'tahfidz'].forEach((k) => {
    const q = last[k]; if (!q) return;
    if (same) { out[k] = { juz: q.juz, surat: q.surat, ayat: q.ayat }; return; }
    const len = Math.max(1, ayatEnd(q.ayat) - ayatStart(q.ayat) + 1);
    let juz = +q.juz, surat = q.surat, r = surahRange(juz, surat) || [1, 1];
    let a1 = ayatEnd(q.ayat) + 1;
    if (a1 > r[1]) {
      const list = JUZ[juz]; const i = list.findIndex((x) => x[0] === surat);
      if (list[i + 1]) { surat = list[i + 1][0]; }
      else if (JUZ[juz + 1]) { juz += 1; surat = JUZ[juz][0][0]; }
      else { out[k] = { juz, surat, ayat: q.ayat, done: true }; return; }
      r = surahRange(juz, surat); a1 = r[0];
    }
    const a2 = Math.min(r[1], a1 + len - 1);
    out[k] = { juz, surat, ayat: a1 === a2 ? String(a1) : a1 + '-' + a2 };
  });
  out.tingkatan = last.tingkatan;
  return out;
}
function nextText(n) {
  if (!n) return '';
  const p = [];
  if (n.iqro) p.push('Iqro ' + n.iqro.jilid + ' hal. ' + n.iqro.halaman);
  if (n.alquran) p.push(n.alquran.surat + ' ' + n.alquran.ayat);
  if (n.tahfidz) p.push('hafalan ' + n.tahfidz.surat + ' ' + n.tahfidz.ayat);
  return p.join(' · ');
}

/* meteran target untuk satu santri */
function meterInfo(s) {
  const recs = S.progres.filter((p) => p.santriId === s.id && p.hadir);
  const t = s.tingkatan;
  const key = t === 'Iqro' ? 'iqro' : (t === 'Tahfidz' ? 'tahfidz' : 'alquran');
  const last = lastOf(recs, key);
  if (!last) return { pct: 0, target: 'Belum ada catatan', sisa: '', est: '', unit: '' };
  let pct, target, sisa, absNow, unit, remaining;
  if (key === 'iqro') {
    const q = last.iqro; pct = Math.min(1, q.halaman / IQRO_HALAMAN); remaining = IQRO_HALAMAN - q.halaman;
    target = 'Iqro ' + q.jilid + ' → ' + (q.jilid >= 6 ? 'mulai Alquran' : 'Iqro ' + (q.jilid + 1));
    sisa = remaining + ' hal. lagi'; absNow = iqroAbs(q); unit = 'halaman';
  } else if (key === 'tahfidz' && +last.tahfidz.juz === 30) {
    const list = JUZ[30]; const q = last.tahfidz; const i = list.findIndex((x) => x[0] === q.surat);
    const r = list[i] || [q.surat, 1, 1]; const doneCur = ayatEnd(q.ayat) >= r[2] ? 1 : 0;
    const hafal = i + doneCur; pct = hafal / list.length; remaining = list.length - hafal;
    target = 'Hafalan Juz 30: ' + hafal + ' dari ' + list.length + ' surat'; sisa = remaining + ' surat lagi'; absNow = quranAbs(q); unit = 'ayat';
    remaining = (JUZ_TOTAL[30] - withinJuz(q));
  } else {
    const q = last[key]; const w = withinJuz(q); const tot = JUZ_TOTAL[q.juz] || 1;
    pct = w / tot; remaining = tot - w;
    target = (key === 'tahfidz' ? 'Hafalan ' : '') + 'Juz ' + q.juz + ' → ' + (+q.juz >= 30 ? 'Khatam' : 'Juz ' + (+q.juz + 1));
    sisa = remaining + ' ayat lagi'; absNow = quranAbs(q); unit = 'ayat';
  }
  // kecepatan 4 pekan terakhir
  const from = addDays(todayISO(), -28);
  const win = recs.filter((p) => p[key] && p.tanggal >= from).sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  let est = '';
  if (win.length >= 2) {
    const a0 = key === 'iqro' ? iqroAbs(win[0].iqro) : quranAbs(win[0][key]);
    const rate = (absNow - a0) / 4; // per pekan
    if (rate > 0) { const w = Math.ceil(remaining / rate); est = w <= 1 ? '± 1 pekan' : w <= 12 ? '± ' + w + ' pekan' : '± ' + Math.round(w / 4.3) + ' bulan'; }
  }
  const last3 = sortDesc(S.progres.filter((p) => p.santriId === s.id)).slice(0, 3);
  if (last3.length === 3 && last3.every((p) => !p.hadir)) est = 'sering tidak hadir';
  return { pct: Math.max(0, Math.min(1, pct)), target, sisa, est: est || '—', unit };
}

/* statistik satu pekan (Senin–Minggu) */
function weekStart(d) { const t = toDate(d || todayISO()); return addDays(d || todayISO(), -((t.getDay() + 6) % 7)); }
function weekStats(recs, start) {
  const end = addDays(start, 6);
  const r = recs.filter((p) => p.tanggal >= start && p.tanggal <= end).sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  const h = r.filter((p) => p.hadir), lanjut = h.filter((p) => p.status !== 'Diulang').length, ulang = h.length - lanjut;
  const stars = r.length ? Math.max(1, Math.min(5, Math.round(5 * (lanjut + 0.5 * ulang) / r.length))) : 0;
  let gain = '';
  if (h.length) {
    const f = h[0], l = h[h.length - 1];
    if (l.iqro && f.iqro) { const g = iqroAbs(l.iqro) - iqroAbs(f.iqro) + (l.status !== 'Diulang' ? 1 : 0); if (g > 0) gain = 'naik ' + g + ' halaman'; }
    else if (l.alquran || l.tahfidz) { const sum = h.reduce((a, p) => a + ['alquran', 'tahfidz'].reduce((b, k) => b + (p[k] ? ayatEnd(p[k].ayat) - ayatStart(p[k].ayat) + 1 : 0), 0), 0); if (sum > 0) gain = 'membaca ' + sum + ' ayat'; }
  }
  return { list: r, total: r.length, hadir: h.length, lanjut, ulang, absen: r.length - h.length, stars, gain };
}
const STAR = '<path d="M12 2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.8 5.9 21l1.2-6.9-5-4.8 6.9-.9z"/>';
function starsHTML(n, size) {
  size = size || 26; let h = '';
  for (let i = 1; i <= 5; i++) h += '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true" ' + (i <= n ? 'fill="#E7C873"' : 'fill="none" stroke="#C9A24A" stroke-width="1.6"') + '>' + STAR + '</svg>';
  return '<span class="stars" role="img" aria-label="' + n + ' dari 5 bintang">' + h + '</span>';
}
const starWord = (n) => (n >= 5 ? 'Luar biasa!' : n === 4 ? 'Bagus!' : n === 3 ? 'Cukup baik' : n > 0 ? 'Ayo semangat!' : '');
function ringHTML(pct, size, inner, color) {
  const p = Math.round(pct * 100); color = color || (p >= 80 ? '#C9A24A' : 'var(--pri)');
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px;background:conic-gradient(' + color + ' 0 ' + p + '%, var(--line) ' + p + '% 100%)"><div class="ring-in">' + inner + '</div></div>';
}
function dayKind(p) { return !p ? '' : !p.hadir ? 'absen' : p.status === 'Diulang' ? 'ulang' : 'lanjut'; }
const KIND_SYM = { lanjut: '✓', ulang: '↻', absen: '✗' };
function sentence(p) {
  if (!p) return '';
  if (!p.hadir) return 'Ananda tidak hadir.';
  const parts = [];
  if (p.iqro) parts.push('Iqro ' + p.iqro.jilid + ' halaman ' + p.iqro.halaman);
  if (p.alquran) parts.push('Surat ' + p.alquran.surat + ' ayat ' + p.alquran.ayat);
  if (p.tahfidz) parts.push('hafalan ' + p.tahfidz.surat + ' ayat ' + p.tahfidz.ayat);
  return 'Ananda ' + (p.status === 'Diulang' ? 'mengulang ' : 'lanjut ke ') + parts.join(', ') + '.';
}

/* =========================================================
   7. HALAMAN LOGIN / DAFTAR / LENGKAPI DATA
   ========================================================= */
function dateSelectsHTML(pre, val) {
  const d = val ? toDate(val) : null, y = new Date().getFullYear();
  const opt = (v, t, cur) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>';
  return '<div class="dsel">' +
    '<div class="field"><label for="' + pre + '-d" class="sublbl">Tanggal</label><select class="input big" id="' + pre + '-d"><option value="">–</option>' + Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, d ? d.getDate() : null)).join('') + '</select></div>' +
    '<div class="field"><label for="' + pre + '-m" class="sublbl">Bulan</label><select class="input big" id="' + pre + '-m"><option value="">–</option>' + BULAN.map((b, i) => opt(i + 1, b, d ? d.getMonth() + 1 : null)).join('') + '</select></div>' +
    '<div class="field"><label for="' + pre + '-y" class="sublbl">Tahun</label><select class="input big" id="' + pre + '-y"><option value="">–</option>' + Array.from({ length: 25 }, (_, i) => opt(y - 2 - i, y - 2 - i, d ? d.getFullYear() : null)).join('') + '</select></div></div>';
}
function readDate(pre) {
  const v = (s) => +(document.getElementById(pre + '-' + s) || {}).value || 0;
  const d = v('d'), m = v('m'), y = v('y'); if (!d || !m || !y) return null;
  return passToISO(z2(d) + z2(m) + y);
}
function authHTML() {
  const head = '<div class="auth-hero"><div class="logo"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.logo + '</svg></div><div class="t">Musholla Al-Falah</div><div style="font-size:14px;opacity:.85">Data Santri · Perumahan Victoria Permai</div></div>';
  const salam = '<p class="ar salam" lang="ar">اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهٗ</p>';
  const err = S.authMsg ? '<div class="err" role="alert">' + esc(S.authMsg) + '</div>' : '';
  let body;
  if (S.authView === 'register') {
    body = '<h2 style="font-size:19px;text-align:center">Daftar akun wali santri</h2>' +
      '<form id="f-register" class="form-col" novalidate>' +
      '<div class="field"><label for="r-nama" class="biglbl">1. Nama lengkap anak</label><input class="input big" id="r-nama" autocomplete="off" placeholder="Contoh: Ahmad Fauzan"></div>' +
      '<div class="field"><span class="biglbl">2. Tanggal lahir anak</span>' + dateSelectsHTML('rg') + '<span class="hint">Untuk masuk berikutnya: ketik nama anak, password = tanggal lahir format DDMMYY.</span></div>' +
      '<div id="r-err"></div><button class="btn block xl" type="submit">Daftar</button></form>' +
      '<button class="btn ghost block" data-act="go-login">Sudah punya akun? Masuk</button>';
  } else {
    const tab = S.loginTab;
    const tabs = '<div class="seg" role="tablist" aria-label="Masuk sebagai"><button role="tab" data-act="login-tab" data-v="wali" aria-pressed="' + (tab === 'wali') + '">Wali santri</button><button role="tab" data-act="login-tab" data-v="staff" aria-pressed="' + (tab === 'staff') + '">Ustadz / Admin</button></div>';
    if (tab === 'wali') {
      const passPart = '<div class="field"><label for="l-pass" class="biglbl">2. Password</label><div class="pw"><input class="input big" id="l-pass" type="password" autocomplete="current-password" placeholder="Password / tanggal lahir"><button type="button" class="btn sm soft" data-act="show-pass">Lihat</button></div>' +
        '<span class="hint" style="font-size:13.5px">Belum pernah ganti? Pakai <b>tanggal lahir anak</b> (DDMMYY), contoh <b>050817</b>.</span></div>';
      body = salam + tabs + err +
        '<form id="f-login" class="form-col" novalidate data-tab="wali">' +
        '<div class="field" style="position:relative"><label for="l-nama" class="biglbl">1. Ketik nama anak</label><input class="input big" id="l-nama" autocomplete="off" placeholder="Minimal 3 huruf" aria-autocomplete="list" aria-controls="nm-sug"><div id="nm-sug" class="sug" role="listbox" aria-label="Nama santri yang cocok"></div></div>' +
        passPart + '<div id="l-err"></div>' + masukRowHTML(true) + '</form>' +
        '<div class="row" style="justify-content:space-between"><button type="button" class="linkbtn" data-act="forgot">Lupa password?</button><button type="button" class="linkbtn" data-act="go-register">Belum punya akun? Daftar</button></div>';
    } else {
      body = salam + tabs + err +
        '<form id="f-login" class="form-col" novalidate data-tab="staff">' +
        '<div class="field"><label for="l-nama">Nama</label><input class="input" id="l-nama" autocomplete="username" placeholder="Contoh: Hasan"><span class="hint">Cukup ketik nama, tanpa kata &ldquo;Ustadz&rdquo;.</span></div>' +
        '<div class="field"><label for="l-pass">Password</label><div class="pw"><input class="input" id="l-pass" type="password" autocomplete="current-password"><button type="button" class="btn sm soft" data-act="show-pass">Lihat</button></div></div>' +
        '<div id="l-err"></div>' + masukRowHTML(false) + '</form>' +
        '<button type="button" class="linkbtn" data-act="forgot">Lupa password?</button>';
    }
  }
  const demo = DEMO ? '<div class="demo"><div class="small"><b>Mode demo</b> · data contoh, tidak tersimpan. Coba masuk sebagai:</div><div class="row"><button class="btn sm soft" data-act="demo" data-role="admin">Admin</button><button class="btn sm soft" data-act="demo" data-role="ustadz">Ustadz</button><button class="btn sm soft" data-act="demo" data-role="wali">Wali</button></div><div class="hint">Atau coba manual: ketik <b>ahm</b>, pilih Ahmad Fauzan, password <b>050817</b>. Pengurus: <b>Hasan</b> / <b>ustadz123</b></div></div>' : '';
  return '<main class="auth">' + head + '<div class="auth-card">' + body + '</div>' + demo + '</main>';
}
function masukRowHTML(big) {
  return '<div class="masuk-row"><button class="btn block' + (big ? ' xl' : '') + '" type="submit">Masuk</button>' +
    (FPX.ok ? '<button type="button" class="fpbtn' + (big ? '' : ' sm') + '" data-act="fp-login" aria-label="Masuk dengan sidik jari" title="Masuk dengan sidik jari">' + ic('finger') + '</button>' : '') + '</div>';
}
function suggestNames(q) {
  const box = document.getElementById('nm-sug'); if (!box) return;
  const s = slug(q);
  if (s.length < 3) { box.innerHTML = ''; return; }
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).map(slug);
  const hits = S.dir.filter((d) => { const ds = slug(d.nama); return ds.includes(s) || words.every((w) => d.nama.toLowerCase().split(/\s+/).some((x) => slug(x).startsWith(w) || lev(slug(x).slice(0, w.length + 1), w) <= 1)); }).slice(0, 5);
  box.innerHTML = hits.length ? hits.map((d) => '<button type="button" role="option" class="sug-item" data-act="pick-name" data-name="' + esc(d.nama) + '"><span>' + esc(d.nama) + '</span><span class="muted small">' + (d.blok ? 'Blok ' + esc(d.blok) : '') + '</span></button>').join('') : '<div class="sug-none">Nama tidak ditemukan. Periksa ejaan atau hubungi Admin.</div>';
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return m || n; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

const appUrl = () => (location.origin && /^https?:/.test(location.origin) ? location.origin : 'alamat aplikasi');
// nama santri yang mirip (cegah data ganda)
function similarSantri(nama, pool, excludeId) {
  const a = slug(nama); if (a.length < 4) return null;
  return (pool || S.santriList).find((x) => { if (x.id === excludeId) return false; const b = slug(x.nama); if (a === b) return true; return lev(a, b) <= (Math.min(a.length, b.length) >= 8 ? 2 : 1); }) || null;
}
function simBoxHTML(x) {
  return '<div class="simbox" role="alert"><div class="simt">' + ic('warn') + 'Nama mirip sudah ada</div><div>' + esc(x.nama) + (x.blok ? ' · Blok ' + esc(x.blok) + ' / ' + esc(x.noRumah || '-') : '') + (x.tglLahir ? ' · lahir ' + esc(fmtDMY(x.tglLahir)) : '') + (x.pending ? ' · <i>menunggu konfirmasi</i>' : '') + '</div>' +
    '<div class="muted small">Mungkin santri yang sama. Cek dulu agar tidak ada data ganda.</div><div class="row" style="gap:8px">' + (x.pending ? '' : '<button type="button" class="btn sm ghost" data-act="sim-open" data-id="' + esc(x.id) + '">Buka data itu</button>') + '<button type="button" class="btn sm soft" data-act="sim-ok">Beda orang, lanjut</button></div></div>';
}
function renderSim() {
  const box = document.getElementById('sf-sim'); const inp = document.getElementById('sf-nama'); if (!box || !inp) return;
  const x = similarSantri(inp.value); box.innerHTML = x && S.simOk !== slug(inp.value) ? simBoxHTML(x) : '';
}
function waitApproveHTML() {
  const s = S.mySantri; const k = S.kontak || {};
  const step = (n, t, sub, st) => '<li class="wstep ' + st + '"><span class="wnum">' + (st === 'done' ? ic('check') : n) + '</span><div><b>' + t + '</b><div class="muted small">' + sub + '</div></div></li>';
  const msg = 'Assalamu\'alaikum, saya wali dari ananda ' + s.nama + '. Saya sudah mendaftar di aplikasi Data Santri Al-Falah dan menunggu konfirmasi Admin. Terima kasih.';
  const wa = waLink(k.wa, msg);
  return '<main class="auth"><div class="auth-hero" style="padding-bottom:70px"><div class="t">Pendaftaran sedang diperiksa</div><div style="font-size:13.5px;opacity:.85">Musholla Al-Falah</div></div><div class="auth-card">' +
    '<p style="margin:0;line-height:1.55">Data ananda <b>' + esc(s.nama) + '</b> sudah kami terima. Akun bisa dipakai setelah Admin musholla memastikan Anda wali santri.</p>' +
    '<ol class="wsteps">' + step(1, 'Daftar &amp; isi data santri', 'Selesai', 'done') + step(2, 'Diperiksa Admin', 'Sedang menunggu', 'now') + step(3, 'Akun siap dipakai', 'Anda bisa melihat progres ananda', 'next') + '</ol>' +
    '<div class="passinfo">Biasanya selesai <b>dalam 1 hari</b>. Halaman ini berubah sendiri saat akun sudah disetujui.</div>' +
    (wa ? '<a class="btn block wa" href="' + esc(wa) + '" target="_blank" rel="noopener">' + ic('wa') + 'Hubungi Admin lewat WhatsApp</a>' : '<p class="small muted" style="margin:0">Bila perlu cepat, hubungi Admin atau ustadz musholla.</p>') +
    '<div class="row"><button class="btn ghost" style="flex:1" data-act="recheck">Cek lagi</button><button class="btn ghost" style="flex:1" data-act="logout">Keluar</button></div>' +
    '<details class="hint"><summary>Ada data yang salah?</summary><p style="margin:6px 0 0">' + (wa ? 'Ketuk "Hubungi Admin" dan sebutkan data yang perlu dibetulkan.' : 'Sampaikan ke Admin atau ustadz data yang perlu dibetulkan.') + '</p></details></div></main>';
}
function lengkapiHTML() {
  const p = S.regPrefill || {};
  const nama = p.nama || S.user.name;
  return '<main class="auth"><div class="auth-hero" style="padding-bottom:70px"><div class="t">Lengkapi data santri</div><div style="font-size:13.5px;opacity:.85">Satu kali saja, agar ustadz dapat mencatat progres ananda.</div></div>' +
    '<div class="auth-card">' + santriFormHTML({ nama, tglLahir: p.tglLahir || '' }, 'f-lengkapi', { lockNama: true }) +
    (S.user.approved === false ? '<p class="hint" style="margin:0;text-align:center">Setelah disimpan, akun bisa dipakai setelah dikonfirmasi Admin.</p>' : '') +
    '<button class="btn ghost block" data-act="logout">Keluar</button><p class="hint" style="margin:0;text-align:center">Halaman ini khusus wali santri. Akun ustadz &amp; admin dibuat oleh Admin dan tidak perlu mengisi data santri.</p>' +
    '<details class="hint"><summary>Saya Admin pertama, bukan wali</summary><p style="margin:6px 0 0">Jangan isi form ini. Klik <b>Keluar</b>, lalu di Firebase Console buka <b>Firestore Database → users</b>, klik dokumen dengan ID <b style="user-select:all">' + esc(S.user.uid) + '</b>, ubah kolom <b>role</b> menjadi <b>admin</b> (huruf kecil semua, tanpa tanda kutip), lalu masuk lewat tab <b>Ustadz / Admin</b>.</p></details></div></main>';
}
function roleProblemHTML() {
  return '<main class="auth"><div class="auth-hero" style="padding-bottom:70px"><div class="t">Peran akun belum benar</div></div><div class="auth-card">' +
    '<p style="margin:0">Kolom <b>role</b> akun ini di Firestore berisi <b>' + esc(JSON.stringify(S.user.roleRaw)) + '</b>. Isinya harus persis salah satu dari: <b>admin</b>, <b>ustadz</b>, atau <b>wali</b> (huruf kecil semua, tanpa spasi atau tanda kutip).</p>' +
    '<p class="small" style="margin:0">Perbaiki di Firebase Console → Firestore Database → <b>users</b> → dokumen ID <b style="user-select:all">' + esc(S.user.uid) + '</b>, lalu masuk ulang.</p>' +
    '<button class="btn block" data-act="logout">Keluar</button></div></main>';
}

function newPassHTML() {
  return '<main class="auth"><div class="auth-hero" style="padding-bottom:70px"><div class="logo"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.lock + '</svg></div><div class="t">Buat password baru</div><div style="font-size:13.5px;opacity:.85">Anda masuk dengan password sementara dari Admin.</div></div>' +
    '<div class="auth-card"><p style="margin:0">Assalamu\'alaikum, <b>' + esc(S.user.name) + '</b>. Demi keamanan, silakan buat password baru yang mudah Anda ingat.</p>' +
    '<form id="f-newpass" class="form-col" novalidate><div class="field"><label for="np-1">Password baru</label><input class="input" id="np-1" type="password" autocomplete="new-password"><span class="hint">Minimal 6 karakter.' + (S.user.role === 'wali' ? ' Boleh memakai tanggal lahir santri (DDMMYY, contoh 050817).' : '') + '</span></div>' +
    '<div class="field"><label for="np-2">Ulangi password baru</label><input class="input" id="np-2" type="password" autocomplete="new-password"></div><div id="np-err"></div><button class="btn block" type="submit">Simpan &amp; lanjutkan</button></form>' +
    '<button class="btn ghost block" data-act="logout">Keluar</button></div></main>';
}

function forgotHTML() {
  return '<h2>Lupa password?</h2><p style="margin:0" class="small">Password sementara diberikan oleh <b>Admin musholla</b>. Isi form ini, Admin akan mengirim password sementara lewat WhatsApp. Setelah login dengan password sementara, Anda diminta membuat password baru.</p>' +
    '<form id="f-forgot" class="form-col" novalidate><div class="field"><label for="fg-nama">Nama akun</label><input class="input" id="fg-nama" placeholder="Wali: nama lengkap santri"></div>' +
    '<div class="field"><label for="fg-wa">Nomor WhatsApp</label><input class="input" id="fg-wa" type="tel" inputmode="tel" placeholder="08xx-xxxx-xxxx"></div>' +
    '<div class="field"><label for="fg-pesan">Pesan (opsional)</label><input class="input" id="fg-pesan" placeholder="Contoh: saya wali dari ananda …"></div>' +
    '<div id="fg-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button class="btn" type="submit">Kirim permintaan</button></div></form>';
}

function santriFormHTML(s, formId, opt) {
  opt = opt || {};
  const sel = (v, cur) => (v === cur ? ' selected' : '');
  return '<form id="' + formId + '" class="form-col" novalidate>' +
    '<div class="field"><label for="sf-nama">Nama santri</label><input class="input" id="sf-nama" value="' + esc(s.nama || '') + '"' + (opt.lockNama ? ' readonly' : '') + ' required>' + (opt.lockNama ? '<span class="hint">Nama dipakai sebagai username dan tidak bisa diubah di sini.</span>' : '') + '</div>' + (opt.lockNama ? '' : '<div id="sf-sim"></div>') +
    '<div class="field"><label for="sf-panggil">Nama panggilan</label><input class="input" id="sf-panggil" value="' + esc(s.panggilan || '') + '" placeholder="Contoh: Fauzan" autocomplete="off"><span class="hint">Ditampilkan di beranda wali. Boleh dikosongkan.</span></div>' +
    '<div class="grid2"><div class="field"><label for="sf-jk">Jenis kelamin</label><select class="input" id="sf-jk"><option value="">Pilih…</option><option' + sel('Laki-laki', s.jk) + '>Laki-laki</option><option' + sel('Perempuan', s.jk) + '>Perempuan</option></select></div>' +
    '<div class="field"><label for="sf-tgl">Tanggal lahir</label><input class="input" id="sf-tgl" type="date" value="' + esc(s.tglLahir || '') + '"' + (opt.lockTgl ? ' readonly' : '') + ' required></div></div>' +
    '<div class="field"><label for="sf-wali">Nama wali</label><input class="input" id="sf-wali" value="' + esc(s.namaWali || '') + '" placeholder="Contoh: Bapak Ridwan"></div>' +
    '<div class="grid2"><div class="field"><label for="sf-blok">Alamat · Blok</label><input class="input upper" id="sf-blok" value="' + esc(s.blok || '') + '" autocomplete="off"></div>' +
    '<div class="field"><label for="sf-no">No. rumah</label><input class="input upper" id="sf-no" value="' + esc(s.noRumah || '') + '" autocomplete="off"></div></div>' +
    '<div class="field"><label for="sf-wa">Nomor WhatsApp wali</label><input class="input" id="sf-wa" type="tel" inputmode="tel" value="' + esc(s.wa || '') + '" placeholder="08xx-xxxx-xxxx"></div>' +
    '<div class="field"><label for="sf-ting">Tingkatan</label><select class="input" id="sf-ting">' + TINGKATAN.map((t) => '<option' + sel(t, s.tingkatan || 'Iqro') + '>' + t + '</option>').join('') + '</select></div>' +
    '<div id="sf-err"></div><button class="btn block" type="submit">Simpan</button></form>';
}
function readSantriForm() {
  const v = (id) => (document.getElementById(id) || {}).value || '';
  return { nama: titleCase(v('sf-nama')), panggilan: titleCase(v('sf-panggil')), jk: v('sf-jk'), tglLahir: v('sf-tgl'), namaWali: titleCase(v('sf-wali')), blok: v('sf-blok').trim().toUpperCase(), noRumah: v('sf-no').trim().toUpperCase(), wa: v('sf-wa').trim(), tingkatan: v('sf-ting') };
}
function validSantri(d) {
  if (!d.nama) return 'Nama santri wajib diisi.';
  if (!d.jk) return 'Pilih jenis kelamin.';
  if (!d.tglLahir) return 'Tanggal lahir wajib diisi.';
  return null;
}
const showErr = (id, msg) => { const el = document.getElementById(id); if (el) el.innerHTML = msg ? '<div class="err" role="alert">' + esc(msg) + '</div>' : ''; };

/* =========================================================
   8. KERANGKA APLIKASI (MENU SAMPING DESKTOP, MENU BAWAH HP)
   ========================================================= */
ICONS.home = '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>';
ICONS.wa = '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>';
ICONS.dots = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>';
ICONS.left = '<path d="M15 18l-6-6 6-6"/>';
ICONS.right = '<path d="M9 18l6-6-6-6"/>';
ICONS.book = '<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>';
ICONS.up = '<path d="M12 19V5M5 12l7-7 7 7"/>';
ICONS.redo = '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>';

const isWali = () => S.user && S.user.role === 'wali';
function navItems() {
  if (isWali()) return [
    { id: 'beranda', label: 'Beranda', icon: 'home' },
    { id: 'progres', label: 'Progres', long: 'Perkembangan Ananda', icon: 'chart' },
    { id: 'kajian', label: 'Kajian', long: 'Jadwal Kajian', icon: 'cal' },
    { id: 'infaq', label: 'Infaq', icon: 'heart' },
    { id: 'profil', label: 'Profil', icon: 'user', sideOnly: true }
  ];
  const l = [
    { id: 'beranda', label: 'Beranda', icon: 'home' },
    { id: 'santri', label: 'Santri', icon: 'chart' },
    { id: 'isi', label: 'Isi progres', icon: 'plus', center: true },
    { id: 'kajian', label: 'Kajian', long: 'Jadwal Kajian', icon: 'cal' },
    { id: 'datasantri', label: 'Data santri', icon: 'users', more: true },
    { id: 'akun', label: 'Akun pengguna', icon: 'lock', more: true, admin: true, route: 'pengaturan' },
    { id: 'ingatkan', label: 'Ingatkan wali', icon: 'wa', more: true },
    { id: 'laporan', label: 'Laporan PDF', icon: 'pdf', more: true },
    { id: 'infaq', label: 'Infaq', icon: 'heart', more: true },
    { id: 'pengaturan', label: 'Pengaturan', icon: 'gear', more: true }
  ];
  return l.filter((x) => !x.admin || isAdmin());
}
const ROUTES_WALI = ['beranda', 'progres', 'kajian', 'infaq', 'profil', 'notif'];
const ROUTES_STAFF = ['beranda', 'santri', 'isi', 'kajian', 'ingatkan', 'laporan', 'infaq', 'pengaturan', 'datasantri', 'notif'];
const TITLES = { beranda: 'Beranda', progres: 'Perkembangan Ananda', kajian: 'Jadwal Kajian', infaq: 'Infaq', profil: 'Profil', santri: 'Santri', isi: 'Isi Progres', ingatkan: 'Ingatkan Wali', laporan: 'Laporan PDF', pengaturan: 'Pengaturan', datasantri: 'Data Santri', notif: 'Riwayat Pemberitahuan' };
const routeOk = (r) => (isWali() ? ROUTES_WALI : ROUTES_STAFF).includes(r);

function shellHTML(content) {
  const dark = document.body.classList.contains('dark');
  const notifs = computeNotifs();
  nsSync(notifs);
  const unseen = nsUnseen(notifs).length;
  const items = navItems();
  const pending = isWali() ? S.progres.filter((p) => p.hadir && !p.verified).length : 0;
  const side = '<nav class="side" aria-label="Menu utama"><div class="brand"><div class="logo"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.logo + '</svg></div><div><b>Al-Falah</b><span>' + esc(roleLabel(S.user.role)) + ' · ' + esc(dispName(S.user)) + '</span></div></div>' +
    items.filter((m) => m.id !== 'akun').map((m) => '<button class="nav" data-act="nav" data-route="' + (m.route || m.id) + '"' + (S.route === m.id ? ' aria-current="page"' : '') + '>' + ic(m.icon) + '<span>' + esc(m.long || m.label) + '</span>' + (m.id === 'progres' && pending ? '<span class="badge">' + pending + '</span>' : '') + '</button>').join('') +
    '<div class="foot"><button class="nav" data-act="theme">' + ic('moon') + '<span>Mode gelap</span><span class="toggle' + (dark ? ' on' : '') + '"></span></button><button class="nav out" data-act="logout">' + ic('out') + '<span>' + (isWali() ? 'Keluar' : 'Logout') + '</span></button></div></nav>';
  const avatar = '<button class="avatar-btn" data-act="nav" data-route="' + (isWali() ? 'profil' : 'pengaturan') + '" aria-label="Profil">' + esc(initials(isWali() && S.mySantri && S.mySantri.namaWali ? S.mySantri.namaWali.replace(/^(bapak|ibu|bpk|bu)\s+/i, '') : S.user.name)) + '</button>';
  const top = '<header class="top"><div class="ttl"><small>' + esc(fmtLong(todayISO())) + '</small><b>' + esc(TITLES[S.route] || '') + '</b></div>' +
    '<button class="iconbtn hide-m" data-act="theme" aria-label="' + (dark ? 'Mode terang' : 'Mode gelap') + '">' + ic(dark ? 'sun' : 'moon') + '</button>' +
    '<button class="iconbtn' + (S.notifOpen ? ' on' : '') + '" data-act="notif" aria-label="Pemberitahuan' + (unseen ? ', ' + unseen + ' baru' : '') + '" aria-expanded="' + S.notifOpen + '">' + ic('bell') + (unseen ? '<span class="dot">' + unseen + '</span>' : '') + '</button>' + avatar +
    (S.notifOpen ? notifPanelHTML(notifs) : '') + '</header>';
  const bottom = bottomNavHTML(items, pending);
  const demoBar = DEMO ? '<div class="demo-bar">Mode demo: data contoh, perubahan hilang saat halaman dimuat ulang.</div>' : '';
  return '<div class="shell">' + side + '<div class="main" style="position:relative">' + demoBar + top + '<div class="page">' + content + '</div></div></div>' + bottom + (S.sheet ? sheetHTML(items) : '');
}
function bottomNavHTML(items, pending) {
  let list;
  if (isWali()) list = items.filter((m) => !m.sideOnly);
  else list = items.filter((m) => !m.more).concat([{ id: '__more', label: 'Lainnya', icon: 'dots' }]);
  const moreActive = !isWali() && items.some((m) => m.more && (m.route || m.id) === S.route);
  return '<nav class="bnav" style="grid-template-columns:repeat(' + list.length + ',minmax(0,1fr))" aria-label="Menu bawah">' + list.map((m) => {
    if (m.id === '__more') return '<button class="bn' + (moreActive ? ' on' : '') + '" data-act="sheet">' + '<span class="bn-ic">' + ic('dots') + '</span>Lainnya</button>';
    const on = S.route === m.id;
    if (m.center) return '<button class="bn center' + (on ? ' on' : '') + '" data-act="nav" data-route="' + m.id + '"><span class="bn-fab">' + ic('plus') + '</span>' + esc(m.label) + '</button>';
    return '<button class="bn' + (on ? ' on' : '') + '" data-act="nav" data-route="' + m.id + '"' + (on ? ' aria-current="page"' : '') + '><span class="bn-ic">' + ic(m.icon) + (m.id === 'progres' && pending ? '<span class="bn-dot"></span>' : '') + '</span>' + esc(m.label) + '</button>';
  }).join('') + '</nav>';
}
function sheetHTML(items) {
  const dark = document.body.classList.contains('dark');
  return '<div class="sheet-bg" data-act="sheet-bg"><div class="sheet" role="dialog" aria-label="Menu lainnya"><div class="grab"></div><h2>Menu lainnya</h2><div class="sheet-grid">' +
    items.filter((m) => m.more).map((m) => '<button class="sheet-item" data-act="nav" data-route="' + (m.route || m.id) + '">' + ic(m.icon) + esc(m.label) + '</button>').join('') + '</div>' +
    '<button class="sheet-row" data-act="theme">' + ic('moon') + '<span>Mode gelap</span><span class="toggle' + (dark ? ' on' : '') + '"></span></button>' +
    '<button class="sheet-row out" data-act="logout">' + ic('out') + '<span>Keluar</span></button></div></div>';
}

/* ukuran tulisan */
function fsKey() { return 'ds-fs-' + (S.user ? S.user.role : 'x'); }
function getFs() { let v = null; try { v = localStorage.getItem(fsKey()); } catch (e) { /* abaikan */ } if (v === null || v === '') return isWali() ? 2 : 1; return Math.max(0, Math.min(2, +v || 0)); }
function applyFs() { const f = S.user ? getFs() : 1; document.body.classList.remove('fs-0', 'fs-1', 'fs-2', 'fs-3'); document.body.classList.add('fs-' + f); }

/* =========================================================
   9. HALAMAN-HALAMAN
   ========================================================= */
/* =========================================================
   9a. KOMPONEN GRAFIK
   ========================================================= */
const TOTAL_AYAT = (JUZ_BEFORE[30] || 0) + (JUZ_TOTAL[30] || 0);
function stRow(state, dot, title, sub, extra) {
  return '<div class="st st-' + state + '"><span class="st-dot">' + dot + '</span><div class="st-txt"><b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + (extra || '') + '</div></div>';
}
const CHECK = ic('check', 'style="width:20px;height:20px;stroke-width:3"');
function journeyHTML(s) {
  const recs = S.progres.filter((p) => p.santriId === s.id && p.hadir);
  const t = s.tingkatan;
  let head, sum, pct, rows = '';
  if (t === 'Iqro') {
    const l = lastOf(recs, 'iqro'); const q = l ? l.iqro : { jilid: 1, halaman: 0 }; const j = +q.jilid;
    head = 'Ananda sekarang di Iqro jilid ' + j;
    sum = '<b>' + (j - 1) + ' jilid sudah selesai.</b> Tinggal ' + (7 - j) + ' jilid lagi sebelum mulai membaca Alquran.';
    pct = iqroAbs(q) / (6 * IQRO_HALAMAN);
    for (let i = 1; i <= 6; i++) {
      if (i < j) rows += stRow('done', CHECK, 'Iqro ' + i, 'selesai');
      else if (i === j) rows += stRow('cur', String(i), 'Iqro ' + i + ' · Ananda di sini', 'Halaman ' + q.halaman + ' dari ' + IQRO_HALAMAN, '<div class="mini-bar"><i style="width:' + Math.round(q.halaman / IQRO_HALAMAN * 100) + '%"></i></div>');
      else rows += stRow('next', String(i), 'Iqro ' + i, '');
    }
    rows += stRow('next', ic('book', 'style="width:20px;height:20px"'), 'Mulai membaca Alquran', '');
  } else {
    const key = t === 'Tahfidz' ? 'tahfidz' : 'alquran';
    const l = lastOf(recs, key);
    if (!l) return '<section class="card"><h2>Peta perjalanan</h2><div class="empty">Belum ada catatan progres.</div></section>';
    const q = l[key];
    if (key === 'tahfidz' && +q.juz === 30) {
      const list = JUZ[30]; const i = list.findIndex((x) => x[0] === q.surat);
      head = 'Hafalan Ananda sampai Surat ' + q.surat;
      sum = '<b>' + i + ' surat sudah hafal</b> dari 37 surat Juz 30.'; pct = i / list.length;
      if (i > 0) rows += stRow('done', CHECK, list[0][0] + (i > 1 ? ' – ' + list[i - 1][0] : ''), i + ' surat hafal');
      rows += stRow('cur', '★', q.surat + ' · Ananda di sini', 'ayat ' + q.ayat);
      list.slice(i + 1, i + 3).forEach((x) => { rows += stRow('next', '', x[0], ''); });
      rows += stRow('next', CHECK, 'Juz 30 selesai dihafal', '');
    } else {
      const j = +q.juz; const w = withinJuz(q) / (JUZ_TOTAL[j] || 1);
      head = (key === 'tahfidz' ? 'Hafalan ' : '') + 'Ananda sekarang di Juz ' + j;
      sum = '<b>' + (j - 1) + ' juz sudah selesai.</b> ' + (j < 30 ? 'Tinggal ' + (30 - j) + ' juz lagi menuju khatam.' : 'Juz terakhir, menuju khatam!');
      pct = quranAbs(q) / TOTAL_AYAT;
      if (j > 1) rows += stRow('done', CHECK, 'Juz 1' + (j > 2 ? ' – ' + (j - 1) : ''), 'selesai');
      rows += stRow('cur', String(j), 'Juz ' + j + ' · Ananda di sini', 'Surat ' + q.surat + ' ayat ' + q.ayat, '<div class="mini-bar"><i style="width:' + Math.round(w * 100) + '%"></i></div>');
      if (j < 30) rows += stRow('next', String(j + 1), 'Juz ' + (j + 1), '');
      if (j < 29) rows += stRow('next', '…', 'Juz ' + (j + 2) + ' – 30', '');
      rows += stRow('next', ic('book', 'style="width:20px;height:20px"'), 'Khatam 30 juz', '');
    }
  }
  return '<section class="card"><h2>Peta perjalanan</h2><div class="say">' + esc(head) + '</div><div class="small">' + sum + '</div><div class="big-bar"><i style="width:' + Math.max(2, Math.round(pct * 100)) + '%"></i></div><div class="journey">' + rows + '</div></section>';
}
function calendarHTML(recs, ym) {
  const y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1;
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const off = (first.getDay() + 6) % 7;
  const byDate = {}; recs.forEach((p) => { byDate[p.tanggal] = p; });
  const monthRecs = recs.filter((p) => p.tanggal.slice(0, 7) === ym);
  const h = monthRecs.filter((p) => p.hadir), lj = h.filter((p) => p.status !== 'Diulang').length;
  let cells = '';
  for (let i = 0; i < off; i++) cells += '<span class="cal-c"></span>';
  for (let d = 1; d <= days; d++) {
    const k = dayKind(byDate[y + '-' + z2(m + 1) + '-' + z2(d)]);
    cells += '<span class="cal-c' + (k ? ' k-' + k : '') + '"><span>' + d + '</span>' + (k ? '<b>' + KIND_SYM[k] + '</b>' : '') + '</span>';
  }
  const isNow = ym === todayISO().slice(0, 7);
  return '<section class="card"><div class="card-head"><button class="iconbtn" data-act="cal-prev" aria-label="Bulan sebelumnya">' + ic('left') + '</button><h2 style="text-align:center">' + BULAN[m] + ' ' + y + '</h2><button class="iconbtn" data-act="cal-next" aria-label="Bulan berikutnya"' + (isNow ? ' disabled' : '') + '>' + ic('right') + '</button></div>' +
    '<div class="say">' + (monthRecs.length ? 'Hadir ' + h.length + ' dari ' + monthRecs.length + ' kali mengaji' : 'Belum ada catatan bulan ini') + '</div>' +
    '<div class="cal"><span class="cal-h">Sen</span><span class="cal-h">Sel</span><span class="cal-h">Rab</span><span class="cal-h">Kam</span><span class="cal-h">Jum</span><span class="cal-h">Sab</span><span class="cal-h">Min</span>' + cells + '</div>' +
    '<div class="cal-leg"><span><i class="k-lanjut">✓</i>Lanjut <b>' + lj + '</b></span><span><i class="k-ulang">↻</i>Diulang <b>' + (h.length - lj) + '</b></span><span><i class="k-absen">✗</i>Tidak hadir <b>' + (monthRecs.length - h.length) + '</b></span></div><div class="hint">Kotak kosong = tidak ada jadwal mengaji.</div></section>';
}
function meterHTML(s) {
  const mi = meterInfo(s);
  const recs = S.progres.filter((p) => p.santriId === s.id && p.hadir);
  let inner, extra = '';
  if (s.tingkatan === 'Iqro') {
    const q = (lastOf(recs, 'iqro') || {}).iqro;
    inner = q ? '<b>' + q.halaman + '</b><span>dari ' + IQRO_HALAMAN + ' halaman</span>' : '<b>–</b>';
    if (q) extra = '<div class="blocks">' + [1, 2, 3, 4, 5, 6].map((i) => '<span class="' + (i < q.jilid ? 'b-done' : i === +q.jilid ? 'b-cur' : '') + '">' + i + '</span>').join('') + '</div><div class="hint">Hijau = selesai · Emas = sedang dipelajari · Abu-abu = berikutnya</div>';
  } else inner = '<b>' + Math.round(mi.pct * 100) + '%</b><span>' + esc(mi.target.split('→')[0].trim()) + '</span>';
  const th = lastOf(recs, 'tahfidz');
  if (th && +th.tahfidz.juz === 30 && s.tingkatan !== 'Iqro') {
    const i = JUZ[30].findIndex((x) => x[0] === th.tahfidz.surat);
    extra += '<div class="lbl" style="margin-top:6px">Hafalan Juz 30: ' + i + ' dari 37 surat</div><div class="cells37">' + JUZ[30].map((x, k) => '<span class="' + (k < i ? 'b-done' : k === i ? 'b-cur' : '') + '" title="' + esc(x[0]) + '"></span>').join('') + '</div>';
  }
  return '<section class="card"><h2>Meteran target</h2><div class="say">' + esc(mi.sisa ? mi.sisa.replace('lagi', 'lagi untuk ' + (mi.target.split('→')[1] || '').trim().replace(/^Iqro/, 'naik ke Iqro').replace(/^Juz/, 'masuk Juz')) : mi.target) + '</div>' +
    '<div class="meter">' + ringHTML(mi.pct, 170, inner) + '<div class="small" style="text-align:center">' + esc(mi.target) + (mi.est && mi.est !== '—' ? '<br>Perkiraan: <b>' + esc(mi.est) + '</b> lagi, insyaAllah.' : '') + '</div></div>' + extra + '</section>';
}
function raporHTML(recs, big) {
  const ws = weekStats(recs, weekStart());
  const start = weekStart();
  const byDate = {}; ws.list.forEach((p) => { byDate[p.tanggal] = p; });
  const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d, i) => { const dt = addDays(start, i); const k = dayKind(byDate[dt]); return '<span class="wd"><span class="wd-c' + (k ? ' k-' + k : dt > todayISO() ? ' wd-f' : ' wd-n') + '">' + (k ? KIND_SYM[k] : '') + '</span>' + d + '</span>'; }).join('');
  const note = sortDesc(ws.list.filter((p) => p.catatan))[0];
  const e = toDate(addDays(start, 6)), b = toDate(start);
  return '<section class="card rapor"><div class="card-head"><h2>Rapor pekan ini</h2><span class="muted small">' + b.getDate() + ' ' + BLN3[b.getMonth()] + ' – ' + e.getDate() + ' ' + BLN3[e.getMonth()] + '</span></div>' +
    (ws.total ? '<div class="row">' + starsHTML(ws.stars, big ? 30 : 24) + '<b style="font-size:18px">' + starWord(ws.stars) + '</b></div>' : '') +
    (big ? '<div class="wdays">' + days + '</div>' : '') +
    (ws.total ? '<div class="say">Hadir <b>' + ws.hadir + ' kali</b>' + (ws.gain ? ', ' + esc(ws.gain) : '') + (ws.ulang ? ', diulang <b>' + ws.ulang + ' kali</b>' : '') + '.</div>' + (ws.absen ? '<div class="small muted">Tidak hadir ' + ws.absen + ' kali pekan ini.</div>' : '') : '<div class="say">Belum ada sesi mengaji pekan ini.</div>') +
    (big && note ? '<div class="quote">Pesan ustadz: "' + esc(note.catatan) + '"</div>' : '') +
    (!big ? '<button class="linkbtn" data-act="nav" data-route="progres">Lihat perkembangan lengkap</button>' : '') + '</section>';
}

/* =========================================================
   9b. HALAMAN WALI
   ========================================================= */
function pageBerandaWali() {
  const s = S.mySantri;
  const recs = sortDesc(S.progres);
  const pend = recs.filter((p) => p.hadir && !p.verified);
  const nextK = S.kajian.filter((k) => k.tanggal >= todayISO()).sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1))[0];
  let html = '<section class="hero-w"><span>Assalamu\'alaikum,</span><h1>Wali Ananda ' + esc(panggil(s)) + '</h1></section>';
  if (pend.length) {
    const p = pend[0];
    html += '<section class="card alert big-card"><div class="cap-gold">PROGRES ' + (p.tanggal === todayISO() ? 'HARI INI' : esc(fmtLong(p.tanggal).toUpperCase())) + '</div><div class="say">' + esc(sentence(p)) + '</div>' +
      (p.catatan ? '<div class="quote">Pesan ustadz: "' + esc(p.catatan) + '"</div>' : '') +
      '<button class="btn xl block" data-act="verify" data-id="' + esc(p.id) + '">' + ic('check') + 'Sudah saya cek</button>' +
      (pend.length > 1 ? '<button class="linkbtn" data-act="nav" data-route="progres">' + (pend.length - 1) + ' progres lain belum dicek</button>' : '') + '</section>';
  } else if (recs.length) {
    html += '<section class="card big-card" style="flex-direction:row;align-items:center"><div class="iconbox ok">' + ic('check') + '</div><div><div class="say" style="margin:0">Semua progres sudah dicek.</div><div class="muted small">Jazakumullahu khairan atas pendampingannya.</div></div></section>';
  }
  html += computeNotifs().filter((n) => !n.verify).map(notifHTML).join('');
  html += raporHTML(S.progres, false);
  if (nextK) html += '<section class="card" style="flex-direction:row;align-items:center;gap:14px"><div class="iconbox ok">' + ic('cal') + '</div><div style="flex:1"><div class="muted small">Kajian terdekat · ' + (nextK.tanggal === todayISO() ? 'hari ini' : esc(fmtMid(nextK.tanggal))) + ', ' + esc(nextK.waktu) + '</div><b style="font-size:16px">' + esc(nextK.judul) + '</b></div><button class="btn sm ghost" data-act="nav" data-route="kajian">Lihat</button></section>';
  return '<div class="wali-grid">' + html + '</div>';
}
function pageProgresWali() {
  const s = S.mySantri;
  const recs = sortDesc(S.progres);
  if (!S.calMonth) S.calMonth = todayISO().slice(0, 7);
  const hist = '<section class="card"><h2>Riwayat harian</h2><div class="list">' + (recs.length ? recs.slice(0, S.histN || 10).map((p) => '<div class="li acc"><div class="grow"><div class="t">' + esc(fmtLong(p.tanggal)) + '</div><div class="s">' + esc(p.hadir ? posText(p, true) + ' · ' + p.status : 'Tidak hadir') + (p.catatan ? ' · "' + esc(p.catatan) + '"' : '') + '</div></div>' + (p.hadir && !p.verified ? '<button class="btn sm" data-act="verify" data-id="' + esc(p.id) + '">Sudah saya cek</button>' : statusPill(p)) + '</div>').join('') : '<div class="empty">Belum ada progres.</div>') + '</div>' +
    (recs.length > (S.histN || 10) ? '<button class="btn ghost" data-act="hist-more">Tampilkan lebih banyak</button>' : '') + '</section>';
  return '<div class="hello"><h1>' + esc(s.nama) + '</h1><span class="d">' + esc(s.tingkatan) + '</span></div><div class="two-col"><div class="colx">' + raporHTML(S.progres, true) + journeyHTML(s) + '</div><div class="colx">' + calendarHTML(S.progres, S.calMonth) + meterHTML(s) + '</div></div>' + hist;
}
function fsCardHTML() {
  const f = getFs();
  return '<section class="card"><h2>Ukuran tulisan</h2><div class="fs-opts" role="radiogroup" aria-label="Ukuran tulisan">' + [[0, 'Kecil', 13], [1, 'Normal', 16], [2, 'Besar', 21]].map((o) => '<button role="radio" aria-checked="' + (f === o[0]) + '" data-act="fs" data-v="' + o[0] + '"><b style="font-size:' + o[2] + 'px">Aa</b><span>' + o[1] + '</span></button>').join('') + '</div></section>';
}
function pageProfil() {
  const s = S.mySantri; const dark = document.body.classList.contains('dark');
  const months = []; const d = new Date(); for (let i = 0; i < 6; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push([iso(x).slice(0, 7), BULAN[x.getMonth()] + ' ' + x.getFullYear()]); }
  return '<section class="card" style="flex-direction:row;align-items:center;gap:14px"><span class="avatar lg gold">' + esc(initials((s.namaWali || S.user.name).replace(/^(bapak|ibu|bpk|bu)\s+/i, ''))) + '</span><div><h2 style="font-size:19px">' + esc(s.namaWali || 'Wali santri') + '</h2><div class="muted">Wali Ananda ' + esc(panggil(s)) + '</div></div></section>' +
    '<section class="card" style="background:var(--deep);color:#fff"><div class="row"><div class="iconbox" style="background:rgba(231,200,115,.16);color:var(--gold)">' + ic('pdf') + '</div><div style="flex:1"><h2>Rapor bulanan</h2><div class="small" style="color:#CFE0D8">Kehadiran, progres, dan pesan ustadz dalam 1 file PDF</div></div></div>' +
    '<label class="sr" for="rp-month">Bulan</label><select class="input" id="rp-month" style="background:#fff;color:#13241F">' + months.map((m) => '<option value="' + m[0] + '">' + m[1] + '</option>').join('') + '</select><button class="btn gold xl block" data-act="rapor">' + ic('down') + 'Unduh rapor</button></section>' +
    fsCardHTML() + fpCardHTML() +
    '<section class="card" style="padding:4px 18px"><button class="row-btn" data-act="pass-modal">' + ic('lock') + '<span>Ganti password</span>' + ic('right') + '</button><button class="row-btn" data-act="theme">' + ic('moon') + '<span>Mode gelap</span><span class="toggle' + (dark ? ' on' : '') + '"></span></button><button class="row-btn out" data-act="logout">' + ic('out') + '<span>Keluar</span></button></section>';
}

/* =========================================================
   9c. HALAMAN PENGURUS
   ========================================================= */
function pageBerandaStaff() {
  const today = todayISO(); const santri = allSantri();
  const todays = S.progres.filter((p) => p.tanggal === today);
  const done = new Set(todays.map((p) => p.santriId));
  const belum = santri.filter((s) => !done.has(s.id));
  const pct = santri.length ? todays.length / santri.length : 0;
  const ws = weekStats(S.progres, weekStart());
  const notifs = computeNotifs();
  const perhatian = notifs.filter((n) => n.k === 'warn' || n.k === 'wait');
  const kabar = notifs.filter((n) => n.k === 'ok');
  const greet = 'Selamat Datang, ' + dispName(S.user);
  let html = '<div class="hello"><h1>' + esc(greet) + '</h1></div>';
  const pendN = isAdmin() ? S.users.filter((u) => u.role === 'wali' && u.approved === false).length : 0;
  if (pendN) html += '<section class="card" style="border:2px solid var(--gold)"><div class="row"><div class="grow"><h2>' + pendN + ' pendaftaran baru</h2><div class="muted small">Menunggu konfirmasi Admin sebelum bisa dipakai.</div></div><button class="btn sm" data-act="go-pendaftaran">Periksa</button></div></section>';
  let left = '', right = '';
  if (isAdmin()) {
    left += '<div class="stats"><div class="stat"><div class="l">Santri</div><div class="v">' + santri.length + '</div></div><div class="stat"><div class="l">Hadir hari ini</div><div class="v" style="color:var(--pri)">' + todays.filter((p) => p.hadir).length + '</div></div><div class="stat"><div class="l">Belum dicek wali</div><div class="v" style="color:var(--gold-ink)">' + S.progres.filter((p) => p.hadir && !p.verified).length + '</div></div></div>';
    if (S.resets.length) left += '<section class="card alert" style="flex-direction:row;align-items:center"><div class="iconbox">' + ic('lock') + '</div><div style="flex:1"><b>' + S.resets.length + ' permintaan lupa password</b><div class="muted small">' + esc(S.resets.map((r) => r.nama).join(', ')) + '</div></div><button class="btn sm" data-act="nav" data-route="pengaturan">Proses</button></section>';
  }
  left += '<section class="card"><div class="card-head"><h2>Sesi hari ini</h2><span class="muted small">' + todays.length + ' dari ' + santri.length + ' santri diisi</span></div><div class="big-bar"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
    (belum.length ? '<div class="small muted">Belum: ' + esc(belum.map((s) => s.nama).join(', ')) + '</div>' : '<div class="small" style="color:var(--pri);font-weight:700">Semua santri sudah diisi hari ini.</div>') +
    '<button class="btn block" data-act="go-isi" data-tab="cepat">' + (todays.length ? 'Lanjut isi cepat' : 'Mulai isi cepat') + '</button></section>';
  if (isAdmin()) left += '<section class="card"><h2>Pintasan Admin</h2><div class="shortcuts"><button data-act="santri-new">' + ic('users') + 'Tambah santri</button><button data-act="staff-new">' + ic('user') + 'Tambah akun ustadz</button><button data-act="k-new">' + ic('cal') + 'Tambah jadwal kajian</button><button data-act="allpdf-quick">' + ic('pdf') + 'PDF semua santri</button></div></section>';
  right += '<section class="card"><h2>Perlu perhatian</h2>' + (perhatian.length ? perhatian.slice(0, 6).map((n) => '<div class="notif ' + n.k + '">' + ic(n.k === 'warn' ? 'warn' : 'clock') + '<div class="grow">' + esc(n.t) + '</div>' + (n.k === 'wait' ? '<button class="linkbtn" data-act="nav" data-route="ingatkan" style="padding:0">Ingatkan</button>' : '') + '</div>').join('') : '<div class="empty">Tidak ada. Alhamdulillah.</div>') + '</section>';
  right += '<section class="card"><div class="card-head"><h2>Pekan ini</h2><button class="linkbtn" data-act="go-santri" data-tab="rapor" style="padding:0">Lihat rapor kelas</button></div><div class="tiles"><div><b>' + (ws.total ? Math.round(ws.hadir / ws.total * 100) + '%' : '–') + '</b><span>hadir</span></div><div><b style="color:var(--pri)">' + ws.lanjut + '</b><span>lanjut</span></div><div><b style="color:var(--warn-ink)">' + ws.ulang + '</b><span>diulang</span></div></div></section>';
  if (kabar.length) right += '<section class="card"><h2>Kabar terbaru</h2>' + kabar.slice(0, 4).map(notifHTML).join('') + '</section>';
  return html + '<div class="two-col"><div class="colx">' + left + '</div><div class="colx">' + right + '</div></div>';
}

function overallPct(s) {
  const recs = S.progres.filter((p) => p.santriId === s.id && p.hadir);
  const t = s.tingkatan;
  if (t === 'Iqro') { const l = lastOf(recs, 'iqro'); return l ? { pct: iqroAbs(l.iqro) / (6 * IQRO_HALAMAN), pos: 'Iqro ' + l.iqro.jilid + ' · hal. ' + l.iqro.halaman, from: 'Iqro 1', to: 'Alquran' } : null; }
  if (t === 'Tahfidz') { const l = lastOf(recs, 'tahfidz'); if (!l) return null; const q = l.tahfidz; if (+q.juz === 30) { const i = JUZ[30].findIndex((x) => x[0] === q.surat); return { pct: i / 37, pos: 'Hafalan ' + q.surat + ' (' + i + '/37 surat)', from: 'Awal Juz 30', to: 'Juz 30 hafal' }; } return { pct: quranAbs(q) / TOTAL_AYAT, pos: 'Hafalan juz ' + q.juz + ' · ' + q.surat, from: 'Juz 1', to: 'Khatam' }; }
  const l = lastOf(recs, 'alquran'); if (!l) return null; const q = l.alquran; const th = lastOf(recs, 'tahfidz');
  return { pct: quranAbs(q) / TOTAL_AYAT, pos: 'Juz ' + q.juz + ' · ' + q.surat + (th ? ' · hafalan ' + th.tahfidz.surat : ''), from: 'Juz 1', to: 'Khatam' };
}
function pageSantriKelas() {
  const tab = S.santriTab || 'peta';
  const tabs = [['peta', 'Peta kelas'], ['kalender', 'Kalender'], ['rapor', 'Rapor pekan'], ['meteran', 'Meteran'], ['detail', 'Per santri']];
  let html = '<div class="tabs" role="tablist">' + tabs.map((t) => '<button role="tab" data-act="s-tab" data-v="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>';
  const list = allSantri();
  if (!list.length) return html + '<div class="empty">Belum ada data santri.</div>';
  if (tab === 'peta') {
    const f = S.petaFilter || 'Semua';
    const shown = list.filter((s) => f === 'Semua' || s.tingkatan === f || (f !== 'Iqro' && s.tingkatan === 'Alquran & Tahfidz'));
    html += '<div class="chips">' + ['Semua', 'Iqro', 'Alquran', 'Tahfidz'].map((x) => '<button class="chip" data-act="peta-f" data-v="' + x + '" aria-pressed="' + (x === f) + '">' + x + '</button>').join('') + '</div>' +
      '<section class="card"><h2>Di mana setiap santri sekarang?</h2><div class="list">' + shown.map((s) => { const o = overallPct(s); const p = o ? Math.round(o.pct * 100) : 0; return '<button class="peta-row" data-act="open-santri" data-id="' + esc(s.id) + '"><div class="pr-top"><b>' + esc(s.nama) + '</b><span>' + esc(o ? o.pos : 'Belum ada catatan') + '</span></div><div class="pr-bar"><i style="width:' + p + '%"></i><em style="left:calc(' + p + '% - 10px)"></em></div><div class="pr-lbl"><span>' + esc(o ? o.from : '') + '</span><span>' + esc(o ? o.to : '') + '</span></div></button>'; }).join('') + '</div><div class="hint">Titik emas = posisi sekarang. Ketuk nama untuk membuka detail santri.</div></section>';
  } else if (tab === 'kalender') {
    const dates = [...new Set(S.progres.map((p) => p.tanggal))].sort().slice(-8);
    const by = {}; S.progres.forEach((p) => { by[p.santriId + '|' + p.tanggal] = p; });
    const tot = list.length * dates.length; let hadir = 0, ada = 0;
    const rows = list.map((s) => '<div class="hm-row"><span class="hm-n">' + esc(s.nama) + '</span>' + dates.map((d) => { const p = by[s.id + '|' + d]; const k = dayKind(p); if (p) { ada++; if (p.hadir) hadir++; } return '<span class="hm-c' + (k ? ' k-' + k : '') + '">' + (k ? KIND_SYM[k] : '·') + '</span>'; }).join('') + '</div>').join('');
    html += '<section class="card"><h2>Kehadiran rata-rata ' + (ada ? Math.round(hadir / ada * 100) : 0) + '%</h2><div class="muted small">' + dates.length + ' sesi terakhir. Titik = belum diisi.</div><div class="tablewrap"><div class="hm" style="--n:' + dates.length + '"><div class="hm-row hm-head"><span class="hm-n"></span>' + dates.map((d) => { const x = toDate(d); return '<span>' + HARI3[x.getDay()] + '<br>' + x.getDate() + '</span>'; }).join('') + '</div>' + rows + '</div></div>' +
      '<div class="cal-leg"><span><i class="k-lanjut">✓</i>Lanjut</span><span><i class="k-ulang">↻</i>Diulang</span><span><i class="k-absen">✗</i>Tidak hadir</span></div></section>';
    void tot;
  } else if (tab === 'rapor') {
    const st = weekStart(); const per = list.map((s) => ({ s, w: weekStats(S.progres.filter((p) => p.santriId === s.id), st) }));
    const all = weekStats(S.progres, st);
    const bintang = per.filter((x) => x.w.total && !x.w.absen && !x.w.ulang);
    const absen = per.filter((x) => x.w.absen >= 2 || (() => { const l = sortDesc(S.progres.filter((p) => p.santriId === x.s.id)).slice(0, 3); return l.length === 3 && l.every((p) => !p.hadir); })());
    const ulang = per.filter((x) => x.w.ulang >= 2);
    const belumCek = new Set(S.progres.filter((p) => p.hadir && !p.verified).map((p) => p.santriId)).size;
    const e = toDate(addDays(st, 6)), b = toDate(st);
    const ringkas = 'Rapor TPQ Musholla Al-Falah pekan ' + b.getDate() + ' ' + BLN3[b.getMonth()] + ' – ' + e.getDate() + ' ' + BLN3[e.getMonth()] + ':\n- Kehadiran ' + (all.total ? Math.round(all.hadir / all.total * 100) : 0) + '%\n- ' + all.lanjut + ' kali lanjut, ' + all.ulang + ' kali diulang\n' + (bintang.length ? '- Bintang pekan ini: ' + bintang.map((x) => x.s.nama).join(', ') + '\n' : '') + 'Mohon Bapak/Ibu mengecek progres ananda di aplikasi. Jazakumullahu khairan.';
    html += '<section class="card hero-card"><div class="tiles light"><div><b>' + (all.total ? Math.round(all.hadir / all.total * 100) : 0) + '%</b><span>kehadiran</span></div><div><b>' + all.lanjut + '</b><span>kali lanjut</span></div><div><b style="color:var(--gold)">' + all.ulang + '</b><span>kali diulang</span></div></div></section>' +
      '<div class="two-col"><div class="colx"><section class="card"><div class="row">' + starsHTML(5, 22) + '</div><h2>Bintang pekan ini</h2><div class="muted small">Hadir semua &amp; tidak ada yang diulang</div><div class="chips">' + (bintang.length ? bintang.map((x) => '<span class="pill wait" style="font-size:13.5px">' + esc(x.s.nama) + '</span>').join('') : '<span class="muted small">Belum ada.</span>') + '</div></section>' +
      '<section class="card"><h2>Bagikan ke grup wali</h2><div class="muted small">Ringkasan tanpa nama santri yang perlu perhatian.</div><button class="btn ghost" data-act="copy-text" data-text="' + esc(ringkas) + '">' + ic('copy') + 'Salin ringkasan pekan</button></section></div>' +
      '<div class="colx"><section class="card"><h2>Perlu perhatian</h2>' + (absen.length || ulang.length || belumCek ? '' : '<div class="empty">Tidak ada.</div>') +
      absen.map((x) => '<div class="notif warn">' + ic('warn') + '<div class="grow"><b>' + esc(x.s.nama) + '</b> · sering tidak hadir</div></div>').join('') +
      ulang.map((x) => '<div class="notif wait">' + ic('redo') + '<div class="grow"><b>' + esc(x.s.nama) + '</b> · diulang ' + x.w.ulang + 'x pekan ini</div></div>').join('') +
      (belumCek ? '<div class="notif wait">' + ic('clock') + '<div class="grow"><b>' + belumCek + ' wali</b> belum cek progres</div><button class="linkbtn" data-act="nav" data-route="ingatkan" style="padding:0">Ingatkan</button></div>' : '') + '</section></div></div>';
  } else if (tab === 'meteran') {
    const rows = list.map((s) => ({ s, m: meterInfo(s) })).sort((a, b) => b.m.pct - a.m.pct);
    const near = rows.filter((x) => x.m.pct >= 0.8).length;
    html += '<section class="card"><h2>' + (near ? near + ' santri hampir naik tingkat' : 'Meteran target per santri') + '</h2><div class="muted small">Diurutkan dari yang paling dekat selesai. Lingkaran emas = 80% ke atas.</div><div class="list">' +
      rows.map((x) => '<button class="li acc meter-row" data-act="open-santri" data-id="' + esc(x.s.id) + '">' + ringHTML(x.m.pct, 54, '<b style="font-size:12.5px">' + Math.round(x.m.pct * 100) + '%</b>') + '<div class="grow"><div class="t">' + esc(x.s.nama) + '</div><div class="s">' + esc(x.m.target) + '</div></div><div style="text-align:right"><div class="t" style="font-size:13px">' + esc(x.m.sisa) + '</div><div class="s">' + esc(x.m.est) + '</div></div></button>').join('') + '</div></section>';
  } else {
    html += pageProgres();
    const s = santriById(S.selSantri);
    if (s) html += '<div class="two-col"><div class="colx">' + journeyHTML(s) + '</div><div class="colx">' + meterHTML(s) + '</div></div>';
  }
  return html;
}

/* ---------- isi progres: cepat & detail ---------- */
function quickHasPos(id, date) { const ex = S.progres.find((p) => p.santriId === id && p.tanggal === date); return !!((ex && ex.hadir && posText(ex) !== '-') || nextPos(id, date)); }
function quickRow(s) {
  const date = S.isiDate || todayISO();
  const ex = S.progres.find((p) => p.santriId === s.id && p.tanggal === date);
  const edit = S.quick.rows[s.id];
  const st = edit || (ex ? { hadir: ex.hadir, status: ex.status || 'Lanjut', alasan: ex.alasan || '', saved: true } : { hadir: null, status: 'Lanjut', alasan: '' });
  const sug = nextPos(s.id, date);
  const hasPos = quickHasPos(s.id, date);
  const pos = ex && !edit ? (ex.hadir ? (posText(ex, true) === '-' ? 'Hadir · posisi bacaan belum diisi' : posText(ex, true) + ' · ' + ex.status) : posText(ex)) : (sug ? (st.status === 'Diulang' ? 'Ulang ' : 'Lanjut ') + nextText(sug) : 'Santri baru · belum ada catatan bacaan');
  const id = esc(s.id);
  let bot = '';
  if (st.hadir === true) {
    bot = '<div class="q-bot"><span class="q-lbl">Bacaan:</span><button class="chip" data-act="q-status" data-id="' + id + '" data-v="Lanjut" aria-pressed="' + (st.status === 'Lanjut') + '">Lanjut</button><button class="chip ulang" data-act="q-status" data-id="' + id + '" data-v="Diulang" aria-pressed="' + (st.status === 'Diulang') + '">Diulang</button><span class="grow"></span><button class="linkbtn" data-act="q-edit" data-id="' + id + '" style="padding:0">Ubah detail</button></div>';
    if (!hasPos) bot += '<button class="nopos" data-act="q-edit" data-id="' + id + '">' + ic('warn') + '<span class="grow"><b>Posisi bacaan belum ada.</b> Isi sekarang (Iqro / juz-surat-ayat)</span>' + ic('right') + '</button>';
  } else if (st.hadir === false) {
    bot = '<div class="q-bot"><span class="q-lbl">Alasan:</span>' + ALASAN.map((a) => '<button class="chip abs" data-act="q-alasan" data-id="' + id + '" data-v="' + a + '" aria-pressed="' + (st.alasan === a) + '">' + a + '</button>').join('') + '</div>';
  } else bot = '<div class="q-bot"><span class="grow"></span><button class="linkbtn" data-act="q-edit" data-id="' + id + '" style="padding:0">' + (hasPos ? 'Isi detail' : 'Isi detail (posisi pertama)') + '</button></div>';
  return '<div class="qrow' + (st.saved && !edit ? ' saved' : '') + (st.hadir === null ? ' todo' : '') + '">' +
    '<div class="q-top"><div class="grow"><b>' + esc(s.nama) + '</b>' + (st.saved && !edit ? ' <span class="pill ok">Tersimpan</span>' : '') + '<div class="s">' + esc(pos) + '</div></div></div>' +
    '<div class="qgrid" role="group" aria-label="Kehadiran ' + esc(s.nama) + '"><button class="qbtn" data-act="q-hadir" data-id="' + id + '" data-v="1" aria-pressed="' + (st.hadir === true) + '">' + (st.hadir === true ? ic('check') : '') + 'Hadir</button><button class="qbtn abs" data-act="q-hadir" data-id="' + id + '" data-v="0" aria-pressed="' + (st.hadir === false) + '">Tidak Hadir</button></div>' +
    bot + '</div>';
}
function pageIsi() {
  const list = allSantri();
  if (!list.length) return '<div class="empty">Belum ada data santri. ' + (isAdmin() ? 'Tambahkan di menu Data Santri.' : 'Minta Admin menambahkan santri.') + '</div>';
  const date = S.isiDate || (S.isiDate = todayISO());
  if (!S.quick || S.quick.date !== date) S.quick = { date, rows: {} };
  const tab = S.isiTab || 'cepat';
  const filled = list.filter((s) => S.progres.some((p) => p.santriId === s.id && p.tanggal === date)).length;
  let html = '<div class="isi-head"><div class="field" style="flex:0 1 200px"><label for="isi-date">Tanggal sesi</label><input class="input" type="date" id="isi-date" value="' + esc(date) + '" max="' + todayISO() + '"></div><div class="grow"></div><span class="pill ok" style="font-size:13px">' + filled + ' / ' + list.length + ' diisi</span></div>' +
    '<div class="seg" role="tablist"><button role="tab" data-act="isi-tab" data-v="cepat" aria-pressed="' + (tab === 'cepat') + '">Isi cepat</button><button role="tab" data-act="isi-tab" data-v="detail" aria-pressed="' + (tab === 'detail') + '">Isi detail satu santri</button></div>';
  if (tab === 'cepat') {
    const n = Object.values(S.quick.rows).filter((r) => r.hadir !== null).length;
    const noPos = Object.keys(S.quick.rows).filter((id) => S.quick.rows[id].hadir === true && !quickHasPos(id, date)).length;
    html += '<div class="qlist">' + list.map(quickRow).join('') + '</div>' +
      '<div class="savebar">' + (noPos ? '<div class="savewarn">' + ic('warn') + noPos + ' santri hadir belum punya posisi bacaan</div>' : '') + '<button class="btn block xl" data-act="q-save"' + (n ? '' : ' disabled') + '>' + (n ? 'Simpan ' + n + ' santri sekaligus' : 'Ketuk Hadir/Tidak Hadir untuk mulai') + '</button><div class="hint" style="text-align:center">Posisi terisi otomatis dari catatan terakhir. Ketuk "Ubah detail" bila berbeda.</div></div>';
  } else html += pageIsiDetail(list);
  return html;
}
const ALASAN = ['Izin', 'Sakit', 'Tanpa kabar'];
const NOTE_CHIPS = ['Lancar', 'Perhatikan tajwid', 'Perhatikan makhraj', 'Latihan di rumah', 'Hafalan kuat'];
function pageIsiDetail(list) {
  if (!S.form || !list.some((s) => s.id === S.form.santriId) || S.form.tanggal !== S.isiDate) S.form = newForm(S.form && list.some((s) => s.id === S.form.santriId) ? S.form.santriId : list[0].id);
  const f = S.form; const s = santriById(f.santriId);
  const idx = list.findIndex((x) => x.id === s.id);
  const prev = sortDesc(S.progres.filter((p) => p.santriId === s.id && p.tanggal < f.tanggal))[0];
  const ex = S.progres.find((p) => p.santriId === f.santriId && p.tanggal === f.tanggal);
  const t = f.tingkatan;
  let blocks = '';
  if (f.hadir) {
    if (t === 'Iqro') blocks += '<div class="section"><div class="cap">Iqro</div><div class="grid2"><div class="field"><label for="iqro-jilid">Jilid</label><select class="input" id="iqro-jilid">' + [1, 2, 3, 4, 5, 6].map((j) => '<option' + (j === +f.iqro.jilid ? ' selected' : '') + '>' + j + '</option>').join('') + '</select></div><div class="field"><label for="iqro-hal">Halaman</label><input class="input" id="iqro-hal" type="number" inputmode="numeric" min="1" value="' + esc(f.iqro.halaman) + '" placeholder="12"></div></div></div>';
    if (t === 'Alquran' || t === 'Alquran & Tahfidz') blocks += quranBlock('alquran', 'Alquran', f);
    if (t === 'Tahfidz' || t === 'Alquran & Tahfidz') blocks += quranBlock('tahfidz', 'Tahfidz (hafalan)', f);
    blocks += '<div class="field"><span class="lbl">Progres</span><div class="seg" role="group" aria-label="Progres"><button type="button" data-act="f-status" data-v="Lanjut" aria-pressed="' + (f.status === 'Lanjut') + '">Lanjut</button><button type="button" data-act="f-status" data-v="Diulang" aria-pressed="' + (f.status === 'Diulang') + '">Diulang</button></div></div>';
  }
  return '<form id="f-input" class="form-col" novalidate>' +
    '<div class="card dnav"><button type="button" class="iconbtn" data-act="d-move" data-v="-1" aria-label="Santri sebelumnya">' + ic('left') + '</button><div class="grow" style="text-align:center"><label class="sr" for="in-santri">Santri</label><select class="input plain" id="in-santri">' + list.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === s.id ? ' selected' : '') + '>' + esc(x.nama) + '</option>').join('') + '</select><div class="muted small">' + esc(s.tingkatan) + ' · santri ' + (idx + 1) + ' dari ' + list.length + '</div></div><button type="button" class="iconbtn" data-act="d-move" data-v="1" aria-label="Santri berikutnya">' + ic('right') + '</button></div>' +
    (prev ? '<div class="notif wait"><div><b>Terakhir (' + esc(fmtMid(prev.tanggal)) + '):</b> ' + esc(prev.hadir ? posText(prev, true) + ' · ' + prev.status : 'Tidak hadir') + (prev.catatan ? '<br>Catatan: "' + esc(prev.catatan) + '"' : '') + '</div></div>' : '<div class="notif ok"><div>Belum ada catatan sebelumnya. Isi posisi awal santri ini.</div></div>') +
    (ex ? '<div class="notif warn">' + ic('clock') + '<div class="grow">Progres tanggal ini sudah ada. Menyimpan akan menggantinya.</div><button type="button" class="btn sm danger" data-act="prog-del" data-id="' + esc(ex.id) + '">' + ic('trash') + 'Hapus</button></div>' : '') +
    '<div class="field"><span class="lbl">Kehadiran</span><div class="seg" role="group" aria-label="Kehadiran"><button type="button" data-act="f-hadir" data-v="1" aria-pressed="' + f.hadir + '">Hadir</button><button type="button" data-act="f-hadir" data-v="0" aria-pressed="' + !f.hadir + '" class="abs">Tidak Hadir</button></div></div>' +
    (!f.hadir ? '<div class="field"><span class="lbl">Alasan</span><div class="chips">' + ALASAN.map((a) => '<button type="button" class="chip abs" data-act="f-alasan" data-v="' + a + '" aria-pressed="' + (f.alasan === a) + '">' + a + '</button>').join('') + '</div></div>' : '') +
    (f.hadir ? '<div class="field"><span class="lbl">Tingkatan</span><div class="chips">' + TINGKATAN.map((x) => '<button type="button" class="chip" data-act="f-ting" data-v="' + esc(x) + '" aria-pressed="' + (x === t) + '">' + esc(x) + '</button>').join('') + '</div></div>' : '') +
    blocks + (f.hadir && prev ? '<div class="hint">Isian terisi otomatis dari posisi terakhir. Ubah bila berbeda.</div>' : '') +
    '<div class="field"><label for="in-cat">Catatan ustadz</label><div class="chips">' + NOTE_CHIPS.map((n) => '<button type="button" class="chip sm" data-act="d-note" data-v="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div><textarea class="input" id="in-cat" rows="2" placeholder="Keterangan untuk wali (opsional)">' + esc(f.catatan) + '</textarea></div>' +
    '<div id="in-err"></div><div class="row savebar-in"><button class="btn ghost" type="submit" value="save" style="flex:1">Simpan</button><button class="btn" type="submit" value="next" style="flex:1.6">Simpan &amp; berikutnya</button></div></form>';
}

/* ---------- ingatkan wali via WhatsApp ---------- */
function pageIngatkan() {
  const list = allSantri();
  const url = location.origin && /^https?:/.test(location.origin) ? location.origin : 'alamat aplikasi';
  const pend = list.map((s) => { const r = S.progres.filter((p) => p.santriId === s.id && p.hadir && !p.verified).sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1)); return { s, n: r.length, since: r[0] && r[0].tanggal }; }).filter((x) => x.n);
  const absen = list.filter((s) => { const l = sortDesc(S.progres.filter((p) => p.santriId === s.id)).slice(0, 3); return l.length === 3 && l.every(ALPA); });
  const msgCek = (x) => 'Assalamu\'alaikum ' + (x.s.namaWali || 'Bapak/Ibu') + '. Ustadz sudah mengisi progres mengaji ' + x.s.nama + ' (' + x.n + ' kali terakhir) dan belum dicek. Mohon dibuka di sini ya: ' + url + ' Jazakumullahu khairan.';
  const msgAbs = (s) => 'Assalamu\'alaikum ' + (s.namaWali || 'Bapak/Ibu') + '. Ananda ' + s.nama + ' tidak hadir mengaji 3 kali terakhir. Semoga ananda sehat selalu. Bila ada kendala, silakan kabari kami. Jazakumullahu khairan.';
  const waBtn = (wa, msg) => { const l = waLink(wa, msg); return l ? '<a class="btn sm wa" href="' + esc(l) + '" target="_blank" rel="noopener">' + ic('wa', 'style="width:17px;height:17px"') + 'Ingatkan</a>' : '<span class="muted small">WA belum diisi</span>'; };
  const grup = 'Assalamu\'alaikum Bapak/Ibu wali santri. Ustadz sudah mengisi progres mengaji ananda. Mohon dicek dan ditekan "Sudah saya cek" di aplikasi: ' + url + ' Jazakumullahu khairan.';
  let html = '<div class="hello"><h1>' + (pend.length ? pend.length + ' wali belum mengecek progres' : 'Semua wali sudah mengecek progres') + '</h1></div>';
  html += '<section class="card"><h2>Belum cek progres</h2>' + (pend.length ? '<div class="list">' + pend.map((x) => '<div class="li acc" id="cek-' + esc(x.s.id) + '"><div class="grow"><div class="t">' + esc(x.s.namaWali || 'Wali ' + x.s.nama) + '</div><div class="s">Wali ' + esc(x.s.nama) + ' · belum cek ' + x.n + ' kali sejak ' + esc(fmtMid(x.since)) + '</div></div>' + waBtn(x.s.wa, msgCek(x)) + '</div>').join('') + '</div>' : '<div class="empty">Tidak ada.</div>') + '</section>';
  if (absen.length) html += '<section class="card"><h2>Tidak hadir 3 kali berturut-turut (tanpa izin/sakit)</h2><div class="list">' + absen.map((s) => '<div class="li acc" id="abs-' + esc(s.id) + '"><div class="grow"><div class="t">' + esc(s.nama) + '</div><div class="s">' + esc(s.namaWali || '') + '</div></div>' + waBtn(s.wa, msgAbs(s)) + '</div>').join('') + '</div></section>';
  html += '<section class="card"><h2>Pesan untuk grup WhatsApp wali</h2><div class="bubble">' + esc(grup) + '</div><button class="btn" data-act="copy-text" data-text="' + esc(grup) + '">' + ic('copy') + 'Salin pesan untuk grup</button><div class="hint">Tombol "Ingatkan" membuka WhatsApp dengan pesan yang sudah terisi. Ustadz tinggal menekan kirim.</div></section>';
  return html;
}

function pageProgres() {
  const list = allSantri();
  if (!list.length) return '<div class="empty">Belum ada data santri.</div>';
  if (!S.selSantri || !list.some((s) => s.id === S.selSantri)) S.selSantri = list[0].id;
  const s = santriById(S.selSantri);
  const recs = sortDesc(S.progres.filter((p) => p.santriId === s.id));
  const month = todayISO().slice(0, 7);
  const m = recs.filter((p) => p.tanggal.slice(0, 7) === month);
  const h = recs.filter((p) => p.hadir);
  const wali = S.user.role === 'wali';
  const picker = wali ? '' : '<section class="card"><div class="field"><label for="ps-santri">Pilih santri</label><select class="input" id="ps-santri" style="max-width:420px">' +
    list.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === s.id ? ' selected' : '') + '>' + esc(x.nama) + ' · ' + esc(x.tingkatan) + '</option>').join('') + '</select></div></section>';
  const prof = '<section class="card"><div class="row"><span class="avatar lg">' + esc(initials(s.nama)) + '</span><div style="flex:1"><h2 style="font-size:18px">' + esc(s.nama) + '</h2><div class="muted small">' + esc(s.tingkatan) + '</div></div><button class="btn sm" data-act="to-laporan" data-id="' + esc(s.id) + '">' + ic('down') + 'Unduh PDF</button></div>' +
    '<div class="cols" style="gap:14px"><dl class="kv" style="flex:1 1 260px"><dt>Jenis kelamin</dt><dd>' + esc(s.jk || '-') + '</dd><dt>Nama panggilan</dt><dd>' + esc(s.panggilan || '-') + '</dd><dt>Tanggal lahir</dt><dd>' + esc(fmtDMY(s.tglLahir)) + '</dd><dt>Nama wali</dt><dd>' + esc(s.namaWali || '-') + '</dd><dt>Alamat</dt><dd>' + esc(s.blok ? 'BLOK ' + s.blok + ' · NO. ' + (s.noRumah || '-') : '-') + '</dd><dt>WhatsApp</dt><dd>' + esc(s.wa || '-') + '</dd><dt>Posisi terakhir</dt><dd>' + esc(posText(lastHadir(s.id))) + '</dd></dl>' +
    '<div class="stats" style="flex:1 1 220px;grid-template-columns:repeat(2,minmax(0,1fr))"><div class="stat" style="background:var(--bg)"><div class="l">Hadir bulan ini</div><div class="v">' + m.filter((p) => p.hadir).length + '<small> / ' + m.length + '</small></div></div><div class="stat" style="background:var(--bg)"><div class="l">Diverifikasi wali</div><div class="v">' + h.filter((p) => p.verified).length + '<small> / ' + h.length + '</small></div></div></div></div></section>';
  const chart = '<section class="card"><h2>Grafik ' + esc(s.nama) + ' · 8 pekan terakhir</h2>' + chartHTML(weekBuckets(recs, 8)) + '</section>';
  const table = '<section class="card"><h2>Histori progres harian</h2>' + (recs.length ? '<div class="tablewrap"><table class="t"><thead><tr><th>Tanggal</th><th>Posisi</th><th>Progres</th><th>Catatan ustadz</th><th>Verifikasi wali</th>' + (wali ? '' : '<th>Aksi</th>') + '</tr></thead><tbody>' +
    recs.map((p) => '<tr id="pr-' + esc(p.id) + '"><td class="nowrap"><b>' + esc(fmtMid(p.tanggal)) + '</b></td><td>' + esc(posText(p)) + '</td><td>' + (statusText(p) || '-') + '</td><td class="note">' + esc(p.catatan || '-') + '</td><td>' + (wali && p.hadir && !p.verified ? '<button class="btn sm" data-act="verify" data-id="' + esc(p.id) + '">Verifikasi</button>' : statusPill(p)) + '</td>' + (wali ? '' : '<td class="nowrap"><button class="btn sm ghost" data-act="prog-edit" data-id="' + esc(p.id) + '" aria-label="Ubah progres ' + esc(fmtMid(p.tanggal)) + '">' + ic('edit') + '</button> <button class="btn sm danger" data-act="prog-del" data-id="' + esc(p.id) + '" aria-label="Hapus progres ' + esc(fmtMid(p.tanggal)) + '">' + ic('trash') + '</button></td>') + '</tr>').join('') + '</tbody></table></div>' : '<div class="empty">Belum ada progres.</div>') + '</section>';
  return picker + prof + chart + table;
}

/* ---------- input progres ---------- */
function newForm(sid) {
  const s = santriById(sid) || allSantri()[0];
  const date = S.isiDate || todayISO();
  const ex = s && S.progres.find((p) => p.santriId === s.id && p.tanggal === date);
  const sug = s ? nextPos(s.id, date) : null;
  const f = { santriId: s ? s.id : '', tanggal: date, hadir: ex ? ex.hadir : true, tingkatan: s ? s.tingkatan : 'Iqro', status: (ex && ex.status) || 'Lanjut', alasan: (ex && ex.alasan) || '', catatan: ex ? ex.catatan || '' : '',
    iqro: { jilid: 1, halaman: '' }, alquran: { juz: 1, surat: '', ayat: '' }, tahfidz: { juz: 30, surat: '', ayat: '' } };
  const src = ex && ex.hadir ? ex : sug;
  if (src) {
    if (src.iqro) f.iqro = { jilid: +src.iqro.jilid, halaman: src.iqro.halaman };
    ['alquran', 'tahfidz'].forEach((k) => { if (src[k]) f[k] = { juz: +src[k].juz, surat: src[k].surat, ayat: src[k].ayat }; });
  }
  if (!f.alquran.surat) f.alquran.surat = JUZ[f.alquran.juz][0][0];
  if (!f.tahfidz.surat) f.tahfidz.surat = JUZ[f.tahfidz.juz][0][0];
  return f;
}
function quranBlock(key, label, f) {
  const v = f[key];
  const rng = surahRange(v.juz, v.surat);
  return '<div class="section"><div class="cap' + (key === 'tahfidz' ? ' gold' : '') + '">' + label + '</div><div class="grid3">' +
    '<div class="field"><label for="' + key + '-juz">Juz</label><select class="input" id="' + key + '-juz" data-q="' + key + '">' + Array.from({ length: 30 }, (_, i) => '<option' + (i + 1 === +v.juz ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="' + key + '-surat">Surat</label><select class="input" id="' + key + '-surat" data-q="' + key + '">' + (JUZ[v.juz] || []).map((s) => '<option value="' + esc(s[0]) + '"' + (s[0] === v.surat ? ' selected' : '') + '>' + esc(s[0]) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="' + key + '-ayat">Ayat</label><input class="input" id="' + key + '-ayat" value="' + esc(v.ayat) + '" placeholder="' + (rng ? rng[0] + '-' + Math.min(rng[1], rng[0] + 9) : '') + '"></div></div>' +
    '<div class="hint" id="' + key + '-hint">Daftar surat menyesuaikan juz. Ayat diisi manual' + (rng ? ' (rentang ' + rng[0] + '–' + rng[1] + ')' : '') + '.</div></div>';
}
function syncForm() {
  const f = S.form; if (!f) return;
  const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
  if (v('in-santri') != null) f.santriId = v('in-santri');
  if (v('in-tgl')) f.tanggal = v('in-tgl');
  if (v('in-cat') != null) f.catatan = v('in-cat');
  if (v('iqro-jilid') != null) f.iqro.jilid = +v('iqro-jilid');
  if (v('iqro-hal') != null) f.iqro.halaman = v('iqro-hal');
  ['alquran', 'tahfidz'].forEach((k) => { if (v(k + '-juz') != null) { f[k].juz = +v(k + '-juz'); f[k].surat = v(k + '-surat'); f[k].ayat = v(k + '-ayat'); } });
}

/* ---------- data santri (admin) ---------- */
function pageSantri() {
  const list = allSantri();
  return '<section class="card"><div class="card-head"><h2>' + list.length + ' santri terdaftar</h2><button class="btn sm" data-act="santri-new">' + ic('plus') + 'Tambah santri</button></div>' +
    '<p class="hint" style="margin:0">Menambah santri otomatis membuat akun wali: login wali = nama santri, password = tanggal lahir format DDMMYY.</p>' +
    '<div class="field"><label class="sr" for="t-search">Cari</label><input class="input" id="t-search" placeholder="Cari nama santri atau wali…"></div>' +
    (list.length ? '<div class="tablewrap"><table class="t" id="t-santri"><thead><tr><th>Nama santri</th><th>L/P</th><th>Tgl lahir</th><th>Alamat</th><th>Tingkatan</th><th>Wali</th><th>WhatsApp</th><th></th></tr></thead><tbody>' +
      list.map((s) => '<tr id="row-' + esc(s.id) + '" data-name="' + esc((s.nama + ' ' + (s.namaWali || '')).toLowerCase()) + '"><td><b>' + esc(s.nama) + '</b></td><td>' + (s.jk === 'Perempuan' ? 'P' : s.jk ? 'L' : '-') + '</td><td class="nowrap">' + esc(fmtDMY(s.tglLahir)) + '</td><td class="nowrap">' + esc(s.blok ? s.blok + ' / ' + (s.noRumah || '-') : '-') + '</td><td>' + esc(s.tingkatan) + '</td><td>' + esc(s.namaWali || '-') + '</td><td class="nowrap">' + esc(s.wa || '-') + '</td><td class="nowrap"><button class="btn sm wa" data-act="santri-wa" data-id="' + esc(s.id) + '" aria-label="Kirim ulang cara masuk ke wali ' + esc(s.nama) + '" title="Kirim ulang cara masuk (WhatsApp)">' + ic('wa') + '</button> <button class="btn sm ghost" data-act="santri-edit" data-id="' + esc(s.id) + '" aria-label="Ubah ' + esc(s.nama) + '">' + ic('edit') + '</button> ' + (isAdmin() ? '<button class="btn sm danger" data-act="santri-del" data-id="' + esc(s.id) + '" aria-label="Hapus ' + esc(s.nama) + '">' + ic('trash') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<div class="empty">Belum ada santri. Klik "Tambah santri".</div>') + '</section>';
}

/* ---------- laporan PDF ---------- */
function pageLaporan() {
  const list = allSantri();
  const wali = S.user.role === 'wali';
  const sel = S.selSantri && list.some((s) => s.id === S.selSantri) ? S.selSantri : (list[0] && list[0].id);
  const opts = [['data', 'Data santri & wali'], ['rekap', 'Rekap kehadiran'], ['grafik', 'Grafik perkembangan'], ['harian', 'Tabel progres harian'], ['catatan', 'Catatan ustadz'], ['verif', 'Status verifikasi wali']];
  return '<form id="f-laporan" class="form-col" novalidate>' +
    '<div class="notif ok">' + ic('lock') + '<div>Hanya untuk pengguna yang sudah login. ' + (wali ? 'Anda hanya dapat mengunduh laporan ananda sendiri.' : 'Admin &amp; ustadz dapat memilih semua santri.') + '</div></div>' +
    '<div class="field"><label for="lp-santri">Santri</label><select class="input" id="lp-santri"' + (wali ? ' disabled' : '') + '>' + list.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.nama) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="lp-per">Periode</label><select class="input" id="lp-per"><option value="ini">Bulan ini (' + BULAN[new Date().getMonth()] + ')</option><option value="lalu">Bulan lalu</option><option value="3">3 bulan terakhir</option><option value="custom">Pilih tanggal…</option></select></div>' +
    '<div class="grid2" id="lp-custom" hidden><div class="field"><label for="lp-from">Dari</label><input class="input" type="date" id="lp-from" value="' + addDays(todayISO(), -30) + '"></div><div class="field"><label for="lp-to">Sampai</label><input class="input" type="date" id="lp-to" value="' + todayISO() + '"></div></div>' +
    '<fieldset class="card" style="border:0;margin:0;gap:0"><legend class="lbl" style="padding:0;margin-bottom:6px">Isi laporan</legend>' + opts.map((o) => '<label class="check"><input type="checkbox" name="lp-opt" value="' + o[0] + '" checked>' + o[1] + '</label>').join('') + '</fieldset>' +
    '<div id="lp-err"></div><button class="btn block" type="submit">' + ic('down') + 'Unduh PDF</button></form>';
}

/* ---------- jadwal kajian ---------- */
function pageKajian() {
  const today = todayISO();
  const all = S.kajian.slice().sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  const next = all.filter((k) => k.tanggal >= today);
  const done = all.filter((k) => k.tanggal < today).reverse();
  const tab = S.kajianTab;
  const shown = tab === 'next' ? next : done;
  const admin = isAdmin();
  let html = '<div class="row"><div class="seg" style="flex:1 1 260px;max-width:360px" role="group" aria-label="Filter"><button data-act="k-tab" data-v="next" aria-pressed="' + (tab === 'next') + '">Akan datang</button><button data-act="k-tab" data-v="done" aria-pressed="' + (tab === 'done') + '">Selesai</button></div>' +
    (admin ? '<button class="btn" data-act="k-new">' + ic('plus') + 'Tambah jadwal</button>' : '') + '</div>';
  if (tab === 'next' && next[0]) {
    const k = next[0];
    html += '<section class="kajian-hero"><div class="k">Kajian terdekat · ' + (k.tanggal === today ? 'hari ini' : esc(fmtMid(k.tanggal))) + '</div><div class="t">' + esc(k.judul) + '</div><div class="m"><span>' + ic('user', 'style="width:16px;height:16px"') + esc(k.pemateri) + '</span><span>' + ic('clock', 'style="width:16px;height:16px"') + esc(fmtLong(k.tanggal)) + ' · ' + esc(k.waktu) + '</span><span>' + ic('pin', 'style="width:16px;height:16px"') + esc(k.tempat) + ' · untuk ' + esc(String(k.untuk).toLowerCase()) + '</span>' + (k.keterangan ? '<span>' + esc(k.keterangan) + '</span>' : '') + '</div>' +
      (admin ? '<div class="row"><button class="btn sm gold" data-act="k-edit" data-id="' + esc(k.id) + '">Ubah</button><button class="btn sm danger" data-act="k-del" data-id="' + esc(k.id) + '">Hapus</button></div>' : '') + '</section>';
  }
  const rest = tab === 'next' ? shown.slice(1) : shown;
  html += rest.map((k) => { const d = toDate(k.tanggal); return '<div class="kitem"><div class="datebox"><span>' + HARI3[d.getDay()].toUpperCase() + '</span><b>' + d.getDate() + '</b><span>' + BLN3[d.getMonth()] + '</span></div><div style="flex:1"><div style="font-weight:700">' + esc(k.judul) + '</div><div class="muted small">' + esc(k.pemateri) + ' · ' + esc(k.waktu) + ' · ' + esc(k.tempat) + '</div><div class="small" style="color:var(--soft)">Untuk: ' + esc(k.untuk) + (k.keterangan ? ' · ' + esc(k.keterangan) : '') + '</div></div>' + (admin ? '<div class="row" style="gap:6px"><button class="btn sm ghost" data-act="k-edit" data-id="' + esc(k.id) + '" aria-label="Ubah">' + ic('edit') + '</button><button class="btn sm danger" data-act="k-del" data-id="' + esc(k.id) + '" aria-label="Hapus">' + ic('trash') + '</button></div>' : '') + '</div>'; }).join('');
  if (!shown.length) html += '<div class="empty">' + (tab === 'next' ? 'Belum ada jadwal kajian yang akan datang.' : 'Belum ada kajian yang selesai.') + '</div>';
  html += '<p class="hint" style="text-align:center;margin:0">' + (admin ? 'Hanya Admin yang dapat menambah, mengubah, dan menghapus jadwal.' : 'Jadwal diatur oleh Admin musholla.') + '</p>';
  return html;
}
function kajianFormHTML(k) {
  k = k || { tanggal: todayISO(), waktu: "Ba'da Maghrib", tempat: 'Musholla Al-Falah', untuk: 'Umum' };
  const waktu = ["Ba'da Subuh", "Ba'da Dzuhur", "Ba'da Ashar", "Ba'da Maghrib", "Ba'da Isya", '08.00 WIB', '16.00 WIB'];
  if (k.waktu && !waktu.includes(k.waktu)) waktu.push(k.waktu);
  const untuk = ['Umum', 'Bapak-bapak', 'Ibu-ibu', 'Santri & wali'];
  return '<h2>' + (k.id ? 'Ubah' : 'Tambah') + ' jadwal kajian</h2><form id="f-kajian" class="form-col" novalidate><input type="hidden" id="kj-id" value="' + esc(k.id || '') + '">' +
    '<div class="field"><label for="kj-judul">Judul kajian</label><input class="input" id="kj-judul" value="' + esc(k.judul || '') + '" placeholder="Contoh: Tafsir Juz \'Amma" required></div>' +
    '<div class="field"><label for="kj-pemateri">Pemateri</label><input class="input" id="kj-pemateri" value="' + esc(k.pemateri || '') + '" placeholder="Nama ustadz / pemateri" required></div>' +
    '<div class="grid2"><div class="field"><label for="kj-tgl">Tanggal</label><input class="input" type="date" id="kj-tgl" value="' + esc(k.tanggal) + '"></div><div class="field"><label for="kj-waktu">Waktu</label><select class="input" id="kj-waktu">' + waktu.map((w) => '<option' + (w === k.waktu ? ' selected' : '') + '>' + esc(w) + '</option>').join('') + '</select></div></div>' +
    '<div class="field"><label for="kj-tempat">Tempat</label><input class="input" id="kj-tempat" value="' + esc(k.tempat || '') + '"></div>' +
    '<div class="field"><label for="kj-untuk">Untuk</label><select class="input" id="kj-untuk">' + untuk.map((u) => '<option' + (u === k.untuk ? ' selected' : '') + '>' + u + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="kj-ket">Keterangan (opsional)</label><input class="input" id="kj-ket" value="' + esc(k.keterangan || '') + '"></div>' +
    '<div id="kj-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button class="btn" type="submit">Simpan</button></div></form>';
}

/* ---------- infaq ---------- */
function pageInfaq() {
  const inf = S.infaq || {};
  return '<div class="cols"><section class="hadith wide"><p class="ar" lang="ar">مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ، وَمَا زَادَ اللّٰهُ عَبْدًا بِعَفْوٍ إِلَّا عِزًّا، وَمَا تَوَاضَعَ أَحَدٌ لِلّٰهِ إِلَّا رَفَعَهُ اللّٰهُ</p>' +
    '<p>"Sedekah tidak akan mengurangi harta. Tidaklah Allah menambah kepada seorang hamba yang pemaaf melainkan kemuliaan. Dan tidaklah seseorang bertawadhu\' karena Allah melainkan Allah akan mengangkat derajatnya."</p>' +
    '<div class="src">HR. Muslim no. 2588, dari Abu Hurairah radhiyallahu \'anhu</div></section>' +
    '<div class="narrow" style="display:flex;flex-direction:column;gap:14px"><p style="margin:0;line-height:1.6">Mari ikut menyalurkan infaq untuk operasional dan kegiatan belajar santri di Musholla Al-Falah.</p>' +
    '<section class="card"><div class="row"><div class="iconbox ok">' + ic('bank') + '</div><div><div class="muted small">Bank</div><b>' + esc(inf.bank || 'Belum diatur Admin') + '</b></div></div>' +
    '<div style="border-top:1px dashed var(--field);padding-top:12px;display:flex;flex-direction:column;gap:6px"><div class="muted small">Nomor rekening</div><div class="row"><div class="rek" style="flex:1">' + esc(inf.rekening || '-') + '</div>' + (inf.rekening ? '<button class="btn sm ghost" data-act="copy-rek">' + ic('copy') + 'Salin</button>' : '') + '</div><div class="muted small">a.n. ' + esc(inf.atasNama || '-') + '</div></div></section>' +
    '<p class="hint" style="margin:0;text-align:center">Jazakumullahu khairan atas infaq Bapak/Ibu.</p></div></div>';
}

/* ---------- pengaturan ---------- */
function waLink(no, text) {
  let d = String(no || '').replace(/\D/g, ''); if (!d) return '';
  if (d[0] === '0') d = '62' + d.slice(1);
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text);
}
function resetReqHTML() {
  if (!S.resets.length) return '';
  return '<section class="card" style="border:1.5px solid var(--gold)"><div class="card-head"><h2>Permintaan lupa password</h2><span class="pill wait">' + S.resets.length + ' baru</span></div>' +
    S.resets.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map((r) => '<div class="li acc" id="req-' + esc(r.id) + '"><div class="grow"><div class="t">' + esc(r.nama) + '</div><div class="s">WA: ' + esc(r.wa || '-') + (r.pesan ? ' · ' + esc(r.pesan) : '') + ' · ' + esc(fmtMid(String(r.createdAt).slice(0, 10))) + '</div></div><div class="row" style="gap:6px"><button class="btn sm" data-act="req-reset" data-id="' + esc(r.id) + '">Buat password sementara</button><button class="btn sm danger" data-act="req-del" data-id="' + esc(r.id) + '" aria-label="Hapus permintaan">' + ic('trash') + '</button></div></div>').join('') + '</section>';
}
// akun wali: pilih dari daftar tarik-turun agar halaman Pengaturan tetap ringkas
function waliAccHTML(list, item, santriName) {
  if (S.accWali && !list.some((u) => u.uid === S.accWali)) S.accWali = '';
  const sel = list.find((u) => u.uid === S.accWali);
  return '<section class="card" id="akun-wali"><div class="card-head"><h2>Akun wali santri</h2><span class="muted small">' + list.length + ' akun</span></div>' +
    (list.length ? '<div class="field"><label for="acc-wali">Pilih akun wali</label><select class="input" id="acc-wali"><option value="">— Pilih nama santri (' + list.length + ' akun) —</option>' +
      list.map((u) => '<option value="' + esc(u.uid) + '"' + (u.uid === S.accWali ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select></div>' +
      (sel ? '<div class="list">' + item(sel, esc(santriName(sel))) + '</div>' : '<p class="hint" style="margin:0">Pilih nama untuk melihat akun, reset password, atau menghapusnya.</p>') +
      '<p class="hint" style="margin:0">Menghapus akun wali juga menghapus data santri dan riwayat progresnya.</p>'
      : '<div class="empty">Belum ada akun wali.</div>') + '</section>';
}
function accountsHTML(parts) {
  const me = S.user.uid;
  const staff = S.users.filter((u) => u.role !== 'wali').sort((a, b) => a.name.localeCompare(b.name));
  const wali = S.users.filter((u) => u.role === 'wali').sort((a, b) => a.name.localeCompare(b.name));
  const acts = (u) => u.uid === me ? '<span class="muted small">(akun Anda)</span>' : '<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="user-reset" data-id="' + esc(u.uid) + '">Reset password</button><button class="btn sm danger" data-act="user-del" data-id="' + esc(u.uid) + '" aria-label="Hapus akun ' + esc(u.name) + '">' + ic('trash') + '</button></div>';
  const roleSel = (u) => u.uid === me ? esc(roleLabel(u.role)) : '<label class="sr" for="role-' + esc(u.uid) + '">Peran ' + esc(u.name) + '</label><select class="input" id="role-' + esc(u.uid) + '" data-role-uid="' + esc(u.uid) + '" style="min-height:38px;width:140px;margin-top:4px">' + ['ustadz', 'admin'].map((r) => '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + roleLabel(r) + '</option>').join('') + '</select>';
  const pending = S.users.filter((u) => u.role === 'wali' && u.approved === false);
  const santriName = (u) => { const s = S.santriList.find((x) => x.id === u.santriId); return s ? 'Santri: ' + s.nama + (s.namaWali ? ' · Wali: ' + s.namaWali : '') : 'Belum melengkapi data santri'; };
  const item = (u, sub) => '<div class="li acc"><span class="avatar">' + esc(initials(u.name)) + '</span><div class="grow"><div class="t">' + esc(dispName(u)) + '</div><div class="s">' + sub + '</div></div>' + acts(u) + '</div>';
  const pendItem = (u) => {
    const s = S.santriList.find((x) => x.id === u.santriId);
    const row = (k, v) => '<div class="kvrow"><span>' + k + '</span><b>' + esc(v || '-') + '</b></div>';
    const sim = s && similarSantri(s.nama, S.santriList.filter((x) => !x.pending), s.id);
    const ask = s && waLink(s.wa, 'Assalamu\'alaikum, kami dari Musholla Al-Falah. Apakah benar Bapak/Ibu mendaftarkan ananda ' + s.nama + ' di aplikasi Data Santri? Mohon konfirmasinya. Terima kasih.');
    return '<div class="pend" id="pend-' + esc(u.uid) + '"><div class="row"><span class="avatar gold">' + esc(initials(u.name)) + '</span><div class="grow"><div class="t" style="font-weight:800">' + esc(u.name) + '</div><div class="muted small">Daftar ' + esc(relTime(u.createdAt) || '-') + '</div></div></div>' +
      (s ? '<div>' + row('Tanggal lahir', fmtDMY(s.tglLahir)) + row('Blok / No.', s.blok ? s.blok + ' / ' + (s.noRumah || '-') : '') + row('Nama wali', s.namaWali) + row('WhatsApp wali', s.wa) + row('Tingkatan', s.tingkatan) + '</div>' : '<div class="muted small">Belum melengkapi data santri.</div>') +
      (sim ? '<div class="simbox"><div class="simt">' + ic('warn') + 'Nama mirip: ' + esc(sim.nama) + '</div><div class="small">' + (sim.blok ? 'Blok ' + esc(sim.blok) + ' / ' + esc(sim.noRumah || '-') + ' · ' : '') + 'sudah terdaftar. Pastikan bukan orang yang sama.</div></div>' : '') +
      (ask ? '<a class="btn ghost block" href="' + esc(ask) + '" target="_blank" rel="noopener">' + ic('wa') + 'Tanya dulu lewat WhatsApp</a>' : '') +
      '<div class="row"><button class="btn" style="flex:1" data-act="user-approve" data-id="' + esc(u.uid) + '">Setujui</button><button class="btn danger" style="flex:1" data-act="user-reject" data-id="' + esc(u.uid) + '">Tolak</button></div></div>';
  };
  const pendSec = pending.length ? '<section class="card" id="pendaftaran" style="border:2px solid var(--gold);scroll-margin-top:96px"><div class="card-head"><h2>Pendaftaran baru menunggu konfirmasi</h2><span class="pill wait">' + pending.length + '</span></div><p class="hint" style="margin:0">Pastikan pendaftar memang wali santri musholla sebelum disetujui.</p>' +
    pending.map(pendItem).join('') + '</section>' : '';
  const staffSec = '<section class="card"><div class="card-head"><h2>Akun pengurus (Admin &amp; Ustadz)</h2><button class="btn sm" data-act="staff-new">' + ic('plus') + 'Tambah akun</button></div><p class="hint" style="margin:0">Akun pengurus tidak terhubung ke data santri. Login memakai nama akun dan password dari Admin.</p>' +
    '<div class="list">' + staff.map((u) => item(u, roleSel(u))).join('') + '</div></section>' +
    '';
  const waliSec = waliAccHTML(wali.filter((u) => u.approved !== false), item, santriName);
  return parts ? { pend: pendSec, staff: staffSec, wali: waliSec, nStaff: staff.length, nWali: wali.filter((u) => u.approved !== false).length, nPend: pending.length } : pendSec + staffSec + waliSec;
}
function staffFormHTML() {
  return '<h2>Tambah akun pengurus</h2><form id="f-staff" class="form-col" novalidate><div class="field"><label for="st-nama">Nama akun</label><input class="input" id="st-nama" placeholder="Contoh: Hasan"><span class="hint">Cukup nama saja; sebutan &ldquo;Ustadz&rdquo; ditambahkan otomatis. Nama ini dipakai saat login.</span></div>' +
    '<div class="field"><label for="st-role">Peran</label><select class="input" id="st-role"><option value="ustadz">Ustadz</option><option value="admin">Admin</option></select></div>' +
    '<div class="field"><label for="st-pass">Password sementara</label><input class="input" id="st-pass" value="' + genTemp() + '"><span class="hint">Berikan ke yang bersangkutan. Saat pertama login, ia diminta membuat password baru.</span></div>' +
    '<div id="st-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button class="btn" type="submit">Buat akun</button></div></form>';
}
function tempPassModal(name, pass, wa) {
  const msg = 'Assalamu\'alaikum. Password sementara aplikasi Data Santri Al-Falah untuk akun "' + name + '" adalah ' + pass + '. Silakan login, lalu buat password baru.';
  const link = waLink(wa, msg);
  openModal('<div class="center"><div class="okcircle">' + ic('lock') + '</div><h2>Password sementara</h2><p class="muted small" style="margin:0">Untuk akun <b>' + esc(name) + '</b></p><div class="code">' + esc(pass) + '</div><p class="hint" style="margin:0">Password lama sudah tidak berlaku. Saat login dengan password ini, pengguna diminta membuat password baru.</p></div>' +
    '<div class="row"><button class="btn ghost" style="flex:1" data-act="copy-text" data-text="' + esc(pass) + '">' + ic('copy') + 'Salin</button>' + (link ? '<a class="btn" style="flex:1" href="' + esc(link) + '" target="_blank" rel="noopener">Kirim via WhatsApp</a>' : '') + '</div>' +
    (wa ? '<p class="hint" style="margin:0;text-align:center">WhatsApp: ' + esc(wa) + '</p>' : '') + '<button class="btn ghost block" data-act="close-modal">Tutup</button>');
}
function loginMsg(d, resend) {
  return 'Assalamu\'alaikum ' + (d.namaWali || 'Bapak/Ibu') + '. ' + (resend ? 'Berikut cara masuk aplikasi Data Santri Musholla Al-Falah untuk ananda ' + d.nama + '.' : 'Ananda ' + d.nama + ' sudah terdaftar di aplikasi Data Santri Musholla Al-Falah.') +
    '\n\n1. Buka: ' + appUrl() + '\n2. Pilih tab "Wali santri"\n3. Ketik 3 huruf nama anak, lalu pilih ' + d.nama + ' dari daftar\n4. Password: ' + isoToPass6(d.tglLahir) + ' (tanggal lahir DDMMYY)\n5. Ketuk Masuk' +
    (resend ? '\n\nJika password sudah pernah diganti, pakai password Bapak/Ibu sendiri. Lupa password? Ketuk "Lupa password?" di halaman masuk.' : '\n\nSetelah masuk, sebaiknya ganti password di menu Profil.') + ' Jazakumullahu khairan.';
}
function addedModal(d, opt) {
  opt = opt || {};
  const link = waLink(d.wa, loginMsg(d, opt.resend));
  openModal('<div class="center">' + (opt.resend ? '' : '<div class="okcircle">' + ic('check') + '</div>') + '<h2>' + (opt.resend ? 'Kirim ulang cara masuk' : 'Santri ditambahkan') + '</h2><p class="muted small" style="margin:0">' + esc(d.nama) + ' · ' + esc(d.tingkatan) + (d.blok ? ' · Blok ' + esc(d.blok) + ' / ' + esc(d.noRumah || '-') : '') + '</p></div>' +
    '<div class="credbox"><div class="muted small" style="font-weight:700">Cara masuk untuk wali</div><div class="kvrow"><span>Nama anak</span><b>' + esc(d.nama) + '</b></div><div class="kvrow"><span>Password awal</span><b>' + esc(isoToPass6(d.tglLahir)) + '</b></div></div>' +
    (link ? '<a class="btn block wa" href="' + esc(link) + '" target="_blank" rel="noopener">' + ic('wa') + 'Kirim cara masuk ke wali (WhatsApp)</a><p class="hint" style="margin:-4px 0 0;text-align:center">Ke ' + esc(d.wa) + (d.namaWali ? ' (' + esc(d.namaWali) + ')' : '') + ' · pesan sudah terisi</p>' : '<p class="hint" style="margin:0">Nomor WhatsApp wali belum diisi. Salin pesan lalu kirim manual.</p>') +
    '<div class="row"><button class="btn ghost" style="flex:1" data-act="copy-text" data-text="' + esc(loginMsg(d, opt.resend)) + '">' + ic('copy') + 'Salin pesan</button>' + (opt.resend ? '' : '<button class="btn ghost" style="flex:1" data-act="santri-new">Tambah lagi</button>') + '</div>' +
    (opt.resend ? '<p class="hint" style="margin:0">Password awal hanya berlaku bila wali belum pernah menggantinya. Pesan sudah menjelaskan langkah bila password sudah diganti atau lupa.</p>' : '') +
    (opt.resend ? '' : '<p class="hint" style="margin:0">' + ic('bell') + (S.user.role === 'ustadz' ? ' Admin dan ustadz lain' : ' Para ustadz') + ' mendapat pemberitahuan santri baru ini.</p>') +
    '<button class="btn ghost block" data-act="close-modal">Tutup</button>');
}
function waOfUser(u) { const s = u && S.santriList.find((x) => x.id === u.santriId); return s ? s.wa : ''; }

// Pengaturan: tiap bagian bisa dibuka-tutup (hanya satu terbuka), dikelompokkan
function accRow(key, icon, title, summary, body, opt) {
  opt = opt || {};
  const open = S.setOpen === key;
  return '<div class="acc' + (open ? ' open' : '') + '" id="set-' + key + '"><button class="acc-h" data-act="acc" data-v="' + key + '" aria-expanded="' + open + '" aria-controls="setb-' + key + '">' +
    '<span class="acc-ic ' + (opt.tone || 'ok') + '">' + ic(icon) + '</span><span class="grow"><span class="acc-t">' + title + '</span><span class="acc-s">' + esc(summary) + '</span></span>' +
    (opt.badge ? '<span class="acc-badge">' + opt.badge + '</span>' : '') + '<span class="acc-chev">' + ic('chev') + '</span></button>' +
    (open ? '<div class="acc-b" id="setb-' + key + '">' + body + '</div>' : '') + '</div>';
}
const accGroup = (label, rows) => (rows.filter(Boolean).length ? '<div class="acc-cap">' + label + '</div><section class="card acc-group">' + rows.filter(Boolean).join('') + '</section>' : '');
function fpBodyHTML() {
  const f = fpGet(); const on = !!(f && S.user && f.uid === S.user.uid);
  return '<p class="small" style="margin:0">' + (on ? 'Sidik jari aktif di HP ini. Di halaman masuk, ketuk ikon sidik jari di samping tombol Masuk.' : f ? 'Di HP ini sidik jari sedang aktif untuk akun ' + esc(f.label) + '. Mengaktifkan untuk akun Anda akan menggantikannya.' : 'Masuk tanpa mengetik password, cukup sentuh sensor sidik jari HP ini.') + '</p>' +
    (on ? '<button class="btn ghost" style="align-self:flex-start" data-act="fp-off">Matikan sidik jari</button>' : '<button class="btn" style="align-self:flex-start" data-act="fp-setup">' + ic('finger') + 'Aktifkan sidik jari</button>');
}
function pagePengaturan() {
  const dark = document.body.classList.contains('dark');
  let html = '<section class="card"><div class="row"><span class="avatar lg">' + esc(initials(S.user.name)) + '</span><div class="grow"><h2 style="font-size:18px">' + esc(dispName(S.user)) + '</h2><div class="muted small">' + esc(roleLabel(S.user.role)) + (isAdmin() ? ' · akses penuh' : '') + '</div></div><button class="btn sm danger-ghost" data-act="logout">' + ic('out') + 'Keluar</button></div></section>';
  if (isAdmin()) {
    const A = accountsHTML(true);
    const inf = S.infaq || {}; const k = S.kontak || {};
    html += accGroup('PERLU TINDAKAN', [
      A.nPend ? accRow('pend', 'userplus', 'Pendaftaran baru', 'Menunggu konfirmasi Admin', A.pend, { badge: A.nPend, tone: 'gold' }) : '',
      S.resets.length ? accRow('req', 'lock', 'Permintaan lupa password', S.resets.map((r) => r.nama).slice(0, 2).join(', ') + (S.resets.length > 2 ? ' +' + (S.resets.length - 2) : ''), resetReqHTML(), { badge: S.resets.length, tone: 'gold' }) : '']);
    html += accGroup('DATA &amp; AKUN', [
      accRow('pdf', 'pdf', 'Unduh PDF data santri &amp; wali', allSantri().length + ' santri · biodata, wali &amp; rekap kehadiran'.replace(/&amp;/g, '&'),
        '<p class="small" style="margin:0">Biodata, alamat, tingkatan &amp; posisi terakhir, nama &amp; WA wali, rekap kehadiran bulan ini.</p><form id="f-allpdf" class="row" novalidate><label class="sr" for="ap-sort">Urutkan</label><select class="input" id="ap-sort" style="flex:1 1 200px"><option value="tingkatan">Urut per tingkatan</option><option value="nama">Urut per nama</option><option value="blok">Urut per alamat (blok)</option></select><button class="btn gold" type="submit">' + ic('down') + 'Unduh PDF</button></form>'),
      accRow('staff', 'users', 'Akun pengurus', A.nStaff + ' akun · Admin & Ustadz', A.staff),
      accRow('wali', 'user', 'Akun wali santri', A.nWali + ' akun', A.wali)]);
    html += accGroup('MUSHOLLA', [
      accRow('infaq', 'bank', 'Rekening infaq', inf.bank ? inf.bank + ' · ' + (inf.rekening || '-') + (inf.atasNama ? ' · a.n. ' + inf.atasNama : '') : 'Belum diisi',
        '<form id="f-infaq" class="form-col" novalidate><div class="grid2"><div class="field"><label for="if-bank">Nama bank</label><input class="input" id="if-bank" value="' + esc(inf.bank || '') + '"></div><div class="field"><label for="if-rek">Nomor rekening</label><input class="input" id="if-rek" inputmode="numeric" value="' + esc(inf.rekening || '') + '"></div></div><div class="field"><label for="if-an">Atas nama</label><input class="input" id="if-an" value="' + esc(inf.atasNama || '') + '"></div><button class="btn" type="submit" style="align-self:flex-start">Simpan rekening</button></form>'),
      accRow('kontak', 'bell', 'Kontak Admin', k.wa ? (k.nama ? k.nama + ' · ' : '') + k.wa : 'Belum diisi',
        '<p class="hint" style="margin:0">Dipakai tombol &ldquo;Hubungi Admin&rdquo; untuk wali yang baru mendaftar. Bisa dilihat tanpa login.</p><form id="f-kontak" class="form-col" novalidate><div class="grid2"><div class="field"><label for="kt-nama">Nama</label><input class="input" id="kt-nama" value="' + esc(k.nama || '') + '" placeholder="Contoh: Admin Musholla"></div><div class="field"><label for="kt-wa">Nomor WhatsApp</label><input class="input" id="kt-wa" type="tel" inputmode="tel" value="' + esc(k.wa || '') + '" placeholder="08xx-xxxx-xxxx"></div></div><button class="btn" type="submit" style="align-self:flex-start">Simpan kontak</button></form>'),
      accRow('kajian', 'cal', 'Jadwal kajian', (S.kajian || []).length + ' jadwal', '<p class="hint" style="margin:0">Hanya Admin yang dapat menambah dan mengubah jadwal kajian.</p><button class="btn" style="align-self:flex-start" data-act="nav" data-route="kajian">' + ic('cal') + 'Kelola jadwal</button>')]);
  }
  const fsLbl = ['Kecil', 'Normal', 'Besar'][getFs()] || 'Normal';
  const fpOn = (() => { const f = fpGet(); return !!(f && f.uid === S.user.uid); })();
  html += accGroup('AKUN SAYA', [
    accRow('fs', 'typo', 'Ukuran tulisan', fsLbl, fsCardHTML()),
    FPX.ok ? accRow('fp', 'finger', 'Masuk dengan sidik jari', fpOn ? 'Aktif di HP ini' : 'Belum aktif di HP ini', fpBodyHTML()) : '',
    accRow('pass', 'key', 'Ubah password', 'Ganti password akun Anda',
      '<form id="f-pass" class="form-col" novalidate><div class="field"><label for="pw-old">Password sekarang</label><input class="input" id="pw-old" type="password" autocomplete="current-password"></div><div class="grid2"><div class="field"><label for="pw-new">Password baru</label><input class="input" id="pw-new" type="password" autocomplete="new-password"><span class="hint">Minimal 6 karakter.</span></div><div class="field"><label for="pw-new2">Ulangi password baru</label><input class="input" id="pw-new2" type="password" autocomplete="new-password"></div></div><div id="pw-err"></div><button class="btn" type="submit" style="align-self:flex-start">Simpan password</button></form>'),
    '<div class="acc"><button class="acc-h" data-act="theme" aria-pressed="' + dark + '"><span class="acc-ic ok">' + ic('moon') + '</span><span class="grow"><span class="acc-t">Mode gelap</span><span class="acc-s">' + (dark ? 'Aktif' : 'Mati') + '</span></span><span class="toggle' + (dark ? ' on' : '') + '"></span></button></div>']);
  return html;
}

/* =========================================================
   10. RENDER
   ========================================================= */
function render() {
  applyFs();
  if (!S.ready) { app.innerHTML = '<div class="boot">Memuat aplikasi…</div>'; return; }
  if (!S.user) { app.innerHTML = authHTML(); return; }
  if (S.loading) { app.innerHTML = '<div class="boot">Memuat data…</div>'; return; }
  if (S.user.roleBad) { app.innerHTML = roleProblemHTML(); return; }
  if (S.user.mustChange) { app.innerHTML = newPassHTML(); return; }
  if (S.user.role === 'wali' && S.user.approved === false && S.mySantri) {
    app.innerHTML = waitApproveHTML();
    if (!S.waitTimer) S.waitTimer = setInterval(async () => { try { if (!S.user || S.user.approved !== false) { clearInterval(S.waitTimer); S.waitTimer = null; return; } if (await API.checkApproved()) { clearInterval(S.waitTimer); S.waitTimer = null; S.user.approved = true; await refresh(); toast('Akun sudah dikonfirmasi Admin. Selamat datang!'); } } catch (e) { /* coba lagi nanti */ } }, 30000);
    return;
  }
  if (S.user.role === 'wali' && !S.mySantri) { app.innerHTML = lengkapiHTML(); return; }
  if (!routeOk(S.route)) S.route = 'beranda';
  const pages = isWali()
    ? { beranda: pageBerandaWali, progres: pageProgresWali, kajian: pageKajian, infaq: pageInfaq, profil: pageProfil, notif: pageNotif }
    : { beranda: pageBerandaStaff, santri: pageSantriKelas, isi: pageIsi, kajian: pageKajian, ingatkan: pageIngatkan, laporan: pageLaporan, infaq: pageInfaq, pengaturan: pagePengaturan, datasantri: pageSantri, notif: pageNotif };
  let content;
  try { content = pages[S.route](); } catch (e) { console.error(e); content = '<div class="err">Halaman gagal dimuat: ' + esc(e.message) + '</div>'; }
  document.body.classList.toggle('has-bnav', true);
  app.innerHTML = shellHTML(content);
}
function go(route) { S.route = route; S.drawer = false; S.notifOpen = false; S.sheet = false; render(); window.scrollTo(0, 0); }

/* =========================================================
   11. AKSI (klik, submit, change)
   ========================================================= */
async function withBusy(btn, fn) { if (btn) btn.disabled = true; try { return await fn(); } finally { if (btn && btn.isConnected) btn.disabled = false; } }
async function refresh() { await loadData(); render(); }

const ACT = {
  'go-register': () => { S.authView = 'register'; render(); },
  'go-login': () => { S.authView = 'login'; render(); },
  demo: async (el) => { await API.loginAs(el.dataset.role); },
  'fp-login': async (el) => {
    const f = fpGet();
    if (!f) return openModal('<div class="center"><div class="fpcircle">' + ic('finger') + '</div><h2>Sidik jari belum aktif</h2><p class="muted" style="margin:0;line-height:1.55">Masuk dulu dengan nama dan password. Setelah masuk, ketuk <b>Aktifkan sidik jari</b>. Berikutnya cukup sentuh ikon ini.</p></div><button class="btn block" data-act="close-modal">Mengerti</button>');
    showErr('l-err', '');
    await withBusy(el, async () => {
      let c;
      try { c = await fpUnlock(); } catch (e) { if (e && e.name === 'NotAllowedError') return; return showErr('l-err', 'Sidik jari tidak bisa dipakai di HP ini. Silakan masuk dengan password.'); }
      if (!c) return;
      S.lastLoginName = c.nama;
      try { await API.login(c.nama, c.pass, c.staff); }
      catch (e) { fpSet(null); showErr('l-err', 'Password akun ini sudah berubah, jadi sidik jari dimatikan. Masuk dengan password, lalu aktifkan sidik jari lagi.'); }
    });
  },
  'fp-enroll': async (el) => {
    const o = S.fpOffer; if (!o) { closeModal(); return; }
    await withBusy(el, async () => {
      try { await fpEnroll(o.nama, o.pass, o.staff, isWali() && S.mySantri ? 'Wali Ananda ' + panggil(S.mySantri) : dispName(S.user)); S.fpOffer = null; closeModal(); render(); toast('Sidik jari aktif. Lain kali ketuk ikon sidik jari di halaman masuk.'); }
      catch (e) { if (e && e.name === 'NotAllowedError') { toast('Dibatalkan.'); return; } closeModal(); toast('Sidik jari tidak bisa diaktifkan di HP ini.'); console.error(e); }
    });
  },
  'fp-later': () => { const o = S.fpOffer; if (o) { try { localStorage.setItem(fpSkipKey(o.nama), '1'); } catch (e) { /* abaikan */ } } S.fpOffer = null; closeModal(); },
  'fp-setup': () => openModal('<h2>Aktifkan sidik jari</h2><form id="f-fpsetup" class="form-col" novalidate><p class="small" style="margin:0">Ketik password Anda sekali untuk menghubungkan sidik jari di HP ini.</p><div class="field"><label for="fp-pw">Password</label><input class="input" id="fp-pw" type="password" autocomplete="current-password" placeholder="Password atau tanggal lahir (DDMMYY)"></div><div id="fp-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button class="btn" type="submit">' + ic('finger') + 'Lanjut</button></form>'),
  'fp-off': () => { fpSet(null); render(); toast('Sidik jari dimatikan di HP ini.'); },
  logout: async () => { closeModal(); S.authMsg = ''; S.passMode = 'tgl'; S.authView = 'login'; S.mySantri = null; S.form = null; S.selSantri = null; S.regPrefill = null; await API.logout(); },
  nav: (el) => go(el.dataset.route),
  acc: (el) => { const k = el.dataset.v; S.setOpen = S.setOpen === k ? '' : k; render(); const x = document.getElementById('set-' + k); if (x && S.setOpen) x.scrollIntoView({ block: 'nearest' }); },
  'go-pendaftaran': () => { S.setOpen = 'pend'; go('pengaturan'); setTimeout(() => { const x = document.getElementById('pendaftaran'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); },
  drawer: () => { S.drawer = !S.drawer; render(); },
  theme: () => toggleTheme(),
  notif: () => { S.notifOpen = !S.notifOpen; if (S.notifOpen && S.ns) { computeNotifs().forEach((n) => { S.ns.seen[n.id] = 1; }); nsSave(); } render(); },
  'close-modal': () => closeModal(),
  'modal-bg': (el, e) => { if (e.target === el) closeModal(); },
  verify: async (el) => {
    await withBusy(el, async () => {
      try { if (S.ns) { S.ns.read['pv-' + el.dataset.id] = 1; nsSave(); } await API.verifyProgres(el.dataset.id); const p = S.progres.find((x) => x.id === el.dataset.id); if (p) { p.verified = true; p.verifiedAt = new Date().toISOString(); } S.notifOpen = false; render(); popup('Terima kasih!', 'Progres ' + (p ? fmtLong(p.tanggal) : '') + ' sudah Anda cek. Ustadz akan menerima pemberitahuan.'); }
      catch (e) { toast(errText(e)); }
    });
  },
  'to-laporan': (el) => { S.selSantri = el.dataset.id; go('laporan'); },
  'f-hadir': (el) => { syncForm(); S.form.hadir = el.dataset.v === '1'; render(); },
  'f-alasan': (el) => { syncForm(); S.form.alasan = S.form.alasan === el.dataset.v ? '' : el.dataset.v; render(); },
  'f-ting': (el) => { syncForm(); S.form.tingkatan = el.dataset.v; render(); },
  'f-status': (el) => { syncForm(); S.form.status = el.dataset.v; render(); },
  'santri-new': () => openModal('<h2>Tambah santri</h2>' + santriFormHTML({}, 'f-santri', {}) + '<button class="btn ghost block" data-act="close-modal">Batal</button>'),
  'santri-wa': (el) => { const s = santriById(el.dataset.id); if (s) addedModal(s, { resend: true }); },
  'santri-edit': (el) => { const s = santriById(el.dataset.id); openModal('<h2>Ubah data santri</h2>' + santriFormHTML(s, 'f-santri', { lockNama: true, lockTgl: true }).replace('<form id="f-santri"', '<form id="f-santri" data-id="' + esc(s.id) + '"') + '<p class="hint" style="margin:0">Nama dan tanggal lahir terkunci karena dipakai untuk login.</p><button class="btn ghost block" data-act="close-modal">Batal</button>'); },
  'santri-del': (el) => { if (!isAdmin()) return; const s = santriById(el.dataset.id); confirmBox('Hapus data ' + s.nama + ' beserta seluruh riwayat progres dan akun login walinya? Tindakan ini tidak bisa dibatalkan.', 'Hapus', 'santri-del-ok', s.id); },
  'user-approve': async (el) => {
    const u = S.users.find((x) => x.uid === el.dataset.id); const s = u && S.santriList.find((x) => x.id === u.santriId);
    await withBusy(el, async () => {
      try {
        await API.approveUser(el.dataset.id); await refresh();
        const msg = 'Assalamu\'alaikum ' + ((s && s.namaWali) || 'Bapak/Ibu') + '. Pendaftaran ananda ' + ((s && s.nama) || (u && u.name) || '') + ' di aplikasi Data Santri Al-Falah sudah disetujui. Silakan masuk di ' + appUrl() + ' dengan nama anak dan password yang dibuat saat daftar (tanggal lahir DDMMYY). Jazakumullahu khairan.';
        const link = s && waLink(s.wa, msg);
        openModal('<div class="center"><div class="okcircle">' + ic('check') + '</div><h2>Akun ' + esc((u && u.name) || '') + ' aktif</h2><p class="muted small" style="margin:0">Wali sudah bisa masuk dan melihat progres ananda.</p></div>' +
          (link ? '<a class="btn block wa" href="' + esc(link) + '" target="_blank" rel="noopener">' + ic('wa') + 'Kabari wali: akun sudah bisa dipakai</a>' : '') + '<button class="btn ghost block" data-act="close-modal">Tutup</button>');
      } catch (e) { toast(errText(e)); }
    });
  },
  'user-reject': (el) => { const u = S.users.find((x) => x.uid === el.dataset.id); confirmBox('Tolak pendaftaran ' + u.name + '? Akun dan data santri yang diisi akan dihapus dan tidak bisa dikembalikan.', 'Tolak & hapus', 'user-reject-ok', u.uid); },
  'user-reject-ok': async (el) => {
    const u = S.users.find((x) => x.uid === el.dataset.id); const s = u && S.santriList.find((x) => x.id === u.santriId);
    await withBusy(el, async () => {
      try {
        await API.deleteUser(el.dataset.id); await refresh();
        const link = s && waLink(s.wa, 'Assalamu\'alaikum. Mohon maaf, pendaftaran atas nama ' + s.nama + ' di aplikasi Data Santri Al-Falah belum dapat kami setujui. Bila ini keliru, silakan hubungi pengurus musholla. Terima kasih.');
        openModal('<h2>Pendaftaran ditolak</h2><p class="small" style="margin:0">Akun ' + esc((u && u.name) || '') + ' sudah dihapus.</p>' + (link ? '<a class="btn block ghost" href="' + esc(link) + '" target="_blank" rel="noopener">' + ic('wa') + 'Kabari pendaftar (opsional)</a>' : '') + '<button class="btn ghost block" data-act="close-modal">Tutup</button>');
      } catch (e) { closeModal(); toast(errText(e)); }
    });
  },
  'sim-open': (el) => { closeModal(); S.selSantri = el.dataset.id; S.santriTab = 'detail'; go('santri'); },
  'sim-ok': () => { const i = document.getElementById('sf-nama'); S.simOk = slug(i ? i.value : ''); renderSim(); showErr('sf-err', ''); },
  'prog-edit': (el) => { const p = S.progres.find((x) => x.id === el.dataset.id); if (!p) return; S.isiDate = p.tanggal; S.quick = null; S.form = null; S.isiDate = p.tanggal; S.isiTab = 'detail'; S.form = newForm(p.santriId); go('isi'); },
  'prog-del': (el) => { const p = S.progres.find((x) => x.id === el.dataset.id); if (!p) return; confirmBox('Hapus catatan progres ' + p.santriNama + ' tanggal ' + fmtLong(p.tanggal) + '? Tindakan ini tidak bisa dibatalkan.', 'Hapus progres', 'prog-del-ok', p.id); },
  'prog-del-ok': async (el) => { await withBusy(el, async () => { try { await API.deleteProgres(el.dataset.id); S.progres = S.progres.filter((x) => x.id !== el.dataset.id); if (S.form) S.form = newForm(S.form.santriId); closeModal(); render(); toast('Catatan progres dihapus.'); } catch (e) { closeModal(); toast(errText(e)); } }); },
  'notif-go': (el) => {
    const id = el.dataset.id; const n = computeNotifs().find((x) => x.id === id) || (S.ns.hist || []).find((x) => x.id === id);
    S.ns.read[id] = 1; S.ns.seen[id] = 1; nsSave(); S.notifOpen = false;
    if (!n || !n.route) { render(); return; }
    if (n.sel) { S.selSantri = n.sel; S.santriTab = 'detail'; }
    if (n.tab) S.santriTab = n.tab;
    if (n.route === 'pengaturan') S.setOpen = String(n.hl || '').startsWith('req-') ? 'req' : 'pend';
    go(n.route); highlight(n.hl); toast('Dibuka dari pemberitahuan. Ditandai sudah dibaca.');
  },
  'notif-clear': () => { computeNotifs().forEach((n) => { S.ns.cleared[n.id] = 1; S.ns.read[n.id] = 1; S.ns.seen[n.id] = 1; }); nsSave(); render(); toast('Pemberitahuan dibersihkan. Masih bisa dilihat di riwayat.'); },
  'notif-hist-clear': () => confirmBox('Hapus semua riwayat pemberitahuan? Pemberitahuan yang masih berlaku juga dibersihkan dari lonceng.', 'Hapus riwayat', 'notif-hist-ok', ''),
  'notif-hist-ok': () => { computeNotifs().forEach((n) => { S.ns.cleared[n.id] = 1; S.ns.read[n.id] = 1; S.ns.seen[n.id] = 1; }); S.ns.hist = []; S.ns.histClearedAt = new Date().toISOString(); nsSave(); closeModal(); render(); toast('Riwayat dihapus.'); },
  'n-filter': (el) => { S.nFilter = el.dataset.v; render(); },
  recheck: async (el) => { await withBusy(el, async () => { try { const ok = await API.checkApproved(); if (ok) { S.user.approved = true; await refresh(); toast('Akun sudah dikonfirmasi. Selamat datang!'); } else toast('Belum dikonfirmasi Admin. Silakan coba lagi nanti.'); } catch (e) { toast(errText(e)); } }); },
  'santri-del-ok': async (el) => { await withBusy(el, async () => { try { await API.deleteSantri(el.dataset.id); closeModal(); toast('Data santri dihapus.'); await refresh(); } catch (e) { toast(errText(e)); } }); },
  'k-tab': (el) => { S.kajianTab = el.dataset.v; render(); },
  'k-new': () => openModal(kajianFormHTML(null)),
  'k-edit': (el) => openModal(kajianFormHTML(S.kajian.find((k) => k.id === el.dataset.id))),
  'k-del': (el) => { const k = S.kajian.find((x) => x.id === el.dataset.id); confirmBox('Hapus jadwal "' + k.judul + '"?', 'Hapus', 'k-del-ok', k.id); },
  'k-del-ok': async (el) => { await withBusy(el, async () => { try { await API.deleteKajian(el.dataset.id); closeModal(); S.kajian = await API.listKajian(); render(); toast('Jadwal dihapus.'); } catch (e) { toast(errText(e)); } }); },
  forgot: () => openModal(forgotHTML()),
  'login-tab': (el) => { S.loginTab = el.dataset.v; S.authMsg = ''; render(); },
  'pass-mode': (el) => { S.passMode = el.dataset.v; const n = (document.getElementById('l-nama') || {}).value || ''; render(); const x = document.getElementById('l-nama'); if (x) x.value = n; },
  'show-pass': (el) => { const i = document.getElementById('l-pass'); if (i) { i.type = i.type === 'password' ? 'text' : 'password'; el.textContent = i.type === 'password' ? 'Lihat' : 'Tutup'; } },
  'pick-name': (el) => { const i = document.getElementById('l-nama'); if (i) i.value = el.dataset.name; const b = document.getElementById('nm-sug'); if (b) b.innerHTML = ''; const n = document.getElementById('lg-d') || document.getElementById('l-pass'); if (n) n.focus(); },
  sheet: () => { S.sheet = !S.sheet; render(); },
  'sheet-bg': (el, e) => { if (e.target === el) { S.sheet = false; render(); } },
  fs: (el) => { try { localStorage.setItem(fsKey(), el.dataset.v); } catch (e) { /* abaikan */ } render(); },
  'pass-modal': () => openModal('<h2>Ganti password</h2><form id="f-pass" class="form-col" novalidate><div class="field"><label for="pw-old">Password sekarang</label><input class="input" id="pw-old" type="password" autocomplete="current-password"><span class="hint">Jika belum pernah diganti: tanggal lahir anak, format DDMMYY (contoh 050817).</span></div><div class="field"><label for="pw-new">Password baru</label><input class="input" id="pw-new" type="password" autocomplete="new-password"><span class="hint">Minimal 6 karakter.</span></div><div class="field"><label for="pw-new2">Ulangi password baru</label><input class="input" id="pw-new2" type="password" autocomplete="new-password"></div><div id="pw-err"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button class="btn" type="submit">Simpan</button></div></form>'),
  rapor: async (el) => {
    const ym = document.getElementById('rp-month').value; const y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1;
    const from = ym + '-01', to = iso(new Date(y, m + 1, 0));
    await withBusy(el, async () => { try { const recs = S.progres.filter((p) => p.tanggal >= from && p.tanggal <= to); await pdfLaporan(S.mySantri, recs, { from, to, label: BULAN[m] + ' ' + y, opts: ['data', 'rekap', 'grafik', 'harian', 'catatan', 'verif'] }); } catch (e) { console.error(e); toast('Rapor gagal dibuat: ' + (e.message || e)); } });
  },
  'hist-more': () => { S.histN = (S.histN || 10) + 20; render(); },
  'cal-prev': () => { const [y, m] = S.calMonth.split('-').map(Number); S.calMonth = iso(new Date(y, m - 2, 1)).slice(0, 7); render(); },
  'cal-next': () => { const [y, m] = S.calMonth.split('-').map(Number); const n = iso(new Date(y, m, 1)).slice(0, 7); if (n <= todayISO().slice(0, 7)) { S.calMonth = n; render(); } },
  's-tab': (el) => { S.santriTab = el.dataset.v; render(); },
  'peta-f': (el) => { S.petaFilter = el.dataset.v; render(); },
  'open-santri': (el) => { S.selSantri = el.dataset.id; S.santriTab = 'detail'; go('santri'); },
  'go-isi': (el) => { S.isiTab = el.dataset.tab || 'cepat'; go('isi'); },
  'go-santri': (el) => { S.santriTab = el.dataset.tab || 'peta'; go('santri'); },
  'isi-tab': (el) => { syncForm(); S.isiTab = el.dataset.v; render(); },
  'q-hadir': (el) => { const id = el.dataset.id; const r = S.quick.rows[id] || { status: 'Lanjut', alasan: '' }; const v = el.dataset.v === '1'; r.hadir = r.hadir === v ? null : v; if (r.hadir === null) delete S.quick.rows[id]; else S.quick.rows[id] = r; render(); },
  'q-status': (el) => { const id = el.dataset.id; const date = S.isiDate; const ex = S.progres.find((p) => p.santriId === id && p.tanggal === date); const r = S.quick.rows[id] || { hadir: ex ? ex.hadir : true }; r.status = el.dataset.v; S.quick.rows[id] = r; render(); },
  'q-alasan': (el) => { const id = el.dataset.id; const date = S.isiDate; const ex = S.progres.find((p) => p.santriId === id && p.tanggal === date); const r = S.quick.rows[id] || { hadir: false, status: 'Lanjut', alasan: ex ? ex.alasan || '' : '' }; r.hadir = false; r.alasan = r.alasan === el.dataset.v ? '' : el.dataset.v; S.quick.rows[id] = r; render(); },
  'q-edit': (el) => { S.form = newForm(el.dataset.id); S.isiTab = 'detail'; render(); window.scrollTo(0, 0); },
  'q-save': async (el) => {
    const date = S.isiDate; const ids = Object.keys(S.quick.rows).filter((id) => S.quick.rows[id].hadir !== null);
    const recs = []; const skipped = [];
    ids.forEach((id) => {
      const s = santriById(id); const r = S.quick.rows[id]; const ex = S.progres.find((p) => p.santriId === id && p.tanggal === date);
      const rec = { santriId: s.id, waliUid: s.waliUid || s.id, santriNama: s.nama, tanggal: date, hadir: r.hadir, tingkatan: s.tingkatan, status: r.hadir ? r.status || 'Lanjut' : '', alasan: r.hadir ? '' : r.alasan || '', catatan: ex ? ex.catatan || '' : '', ustadz: dispName(S.user), verified: false, verifiedAt: null, createdAt: new Date().toISOString() };
      if (r.hadir) { const src = ex && ex.hadir ? ex : nextPos(id, date); if (src) ['iqro', 'alquran', 'tahfidz'].forEach((k) => { if (src[k]) rec[k] = { ...src[k] }; delete (rec[k] || {}).done; }); }
      recs.push(rec);
    });
    await withBusy(el, async () => {
      try {
        for (const rec of recs) { await API.saveProgres(rec); S.progres = S.progres.filter((p) => !(p.santriId === rec.santriId && p.tanggal === rec.tanggal)); S.progres.push(Object.assign({ id: rec.santriId + '_' + rec.tanggal }, rec)); }
        S.quick.rows = {}; render();
        popup('Progres tersimpan', recs.length + ' santri tersimpan. Wali yang hadir mendapat pemberitahuan untuk mengecek.' + (skipped.length ? ' Belum tersimpan (isi detail dulu): ' + skipped.join(', ') + '.' : ''));
      } catch (e) { toast(errText(e)); }
    });
  },
  'd-move': (el) => { syncForm(); const list = allSantri(); const i = list.findIndex((x) => x.id === S.form.santriId); const n = list[(i + (+el.dataset.v) + list.length) % list.length]; S.form = newForm(n.id); render(); },
  'd-note': (el) => { syncForm(); const c = S.form.catatan.trim(); S.form.catatan = c ? (c.replace(/\.$/, '') + '. ' + el.dataset.v + '.') : el.dataset.v + '.'; render(); },
  'allpdf-quick': async (el) => { await withBusy(el, async () => { try { await pdfSemuaSantri('tingkatan'); } catch (e) { console.error(e); toast('PDF gagal dibuat: ' + (e.message || e)); } }); },
  'copy-text': async (el) => { try { await navigator.clipboard.writeText(el.dataset.text); toast('Disalin.'); } catch (e) { toast('Tidak bisa menyalin otomatis. Silakan catat: ' + el.dataset.text); } },
  'staff-new': () => openModal(staffFormHTML()),
  'user-reset': (el) => { const u = S.users.find((x) => x.uid === el.dataset.id); confirmBox('Buat password sementara untuk ' + u.name + '? Password lamanya tidak berlaku lagi.', 'Buat password sementara', 'user-reset-ok', u.uid); },
  'user-reset-ok': async (el) => {
    await withBusy(el, async () => {
      try {
        const u = S.users.find((x) => x.uid === el.dataset.id);
        const temp = await API.resetPassword(u.uid);
        if (S.resetReqId) { try { await API.deleteResetRequest(S.resetReqId); } catch (e) { /* abaikan */ } S.resetReqId = null; }
        const wa = waOfUser(u) || el.dataset.wa || '';
        await loadData(); render();
        tempPassModal(u.name, temp, wa);
      } catch (e) { closeModal(); toast(errText(e)); }
    });
  },
  'user-del': (el) => { const u = S.users.find((x) => x.uid === el.dataset.id); confirmBox(u.role === 'wali' ? 'Hapus akun ' + u.name + '? Data santri dan seluruh riwayat progresnya ikut terhapus. Tindakan ini tidak bisa dibatalkan.' : 'Hapus akun ' + roleLabel(u.role) + ' ' + u.name + '? Ia tidak bisa login lagi.', 'Hapus akun', 'user-del-ok', u.uid); },
  'user-del-ok': async (el) => { await withBusy(el, async () => { try { await API.deleteUser(el.dataset.id); closeModal(); toast('Akun dihapus.'); await refresh(); } catch (e) { toast(errText(e)); } }); },
  'req-del': async (el) => { try { await API.deleteResetRequest(el.dataset.id); S.resets = S.resets.filter((r) => r.id !== el.dataset.id); render(); toast('Permintaan dihapus.'); } catch (e) { toast(errText(e)); } },
  'req-reset': (el) => {
    const r = S.resets.find((x) => x.id === el.dataset.id);
    const match = S.users.find((u) => slug(u.name) === slug(r.nama));
    const opts = S.users.filter((u) => u.uid !== S.user.uid).sort((a, b) => a.name.localeCompare(b.name));
    S.resetReqId = r.id;
    openModal('<h2>Password sementara</h2><p class="small" style="margin:0">Permintaan dari <b>' + esc(r.nama) + '</b>' + (r.wa ? ' (WA ' + esc(r.wa) + ')' : '') + '. Pastikan akun yang dipilih benar.</p>' +
      '<div class="field"><label for="rq-user">Akun</label><select class="input" id="rq-user">' + opts.map((u) => '<option value="' + esc(u.uid) + '"' + (match && match.uid === u.uid ? ' selected' : '') + '>' + esc(u.name) + ' · ' + esc(roleLabel(u.role)) + '</option>').join('') + '</select></div>' +
      '<div class="row" style="justify-content:flex-end"><button class="btn ghost" data-act="close-modal">Batal</button><button class="btn" data-act="req-reset-go" data-wa="' + esc(r.wa || '') + '">Buat password sementara</button></div>');
  },
  'req-reset-go': (el) => { const sel = document.getElementById('rq-user'); el.dataset.id = sel.value; return ACT['user-reset-ok'](el); },
  'copy-rek': async () => { const r = (S.infaq || {}).rekening || ''; try { await navigator.clipboard.writeText(r.replace(/\D/g, '') || r); toast('Nomor rekening disalin.'); } catch (e) { toast('Tidak bisa menyalin otomatis. Nomor: ' + r); } }
};

const SUBMIT = {
  'f-login': async (f) => {
    const wali = f.dataset.tab === 'wali';
    const nama = f.querySelector('#l-nama').value.trim();
    const pass = ((f.querySelector('#l-pass') || {}).value || '').trim();
    if (!nama || !pass) return showErr('l-err', wali ? 'Ketik nama anak dan password.' : 'Isi nama akun dan password.');
    showErr('l-err', '');
    const bad = (e) => /invalid-credential|wrong-password|user-not-found|invalid-login/.test(e.code || '');
    S.lastLoginName = nama;
    await withBusy(f.querySelector('[type=submit]'), async () => {
      try { await API.login(nama, pass, !wali); fpAfterLogin(nama, pass, !wali); }
      catch (e) {
        // password awal disimpan DDMMYYYY; wali cukup mengetik DDMMYY
        if (bad(e) && /^\d{6}$/.test(pass)) { const p8 = pass.slice(0, 4) + '20' + pass.slice(4); try { await API.login(nama, p8, !wali); fpAfterLogin(nama, p8, !wali); return; } catch (e2) { e = e2; } }
        showErr('l-err', wali && bad(e) ? 'Nama atau password tidak cocok. Pastikan nama dipilih dari daftar. Belum ganti password? Pakai tanggal lahir anak format DDMMYY.' : errText(e));
      }
    });
  },
  'f-register': async (f) => {
    const nama = titleCase(f.querySelector('#r-nama').value);
    if (nama.length < 3) return showErr('r-err', 'Isi nama lengkap anak.');
    const tgl = readDate('rg');
    if (!tgl) return showErr('r-err', 'Pilih tanggal, bulan, dan tahun lahir anak.');
    showErr('r-err', '');
    S.regPrefill = { nama, tglLahir: tgl };
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.register(nama, isoToPass(tgl)); } catch (e) { S.regPrefill = null; showErr('r-err', errText(e)); } });
  },
  'f-lengkapi': async (f) => {
    const d = readSantriForm(); const er = validSantri(d); if (er) return showErr('sf-err', er);
    await withBusy(f.querySelector('[type=submit]'), async () => { try { const id = await API.createOwnSantri(d); S.user.santriId = id; S.regPrefill = null; await refresh(); (S.user.approved === false ? popup('Data tersimpan', 'Terima kasih. Data ananda ' + d.nama + ' sudah tercatat dan menunggu konfirmasi Admin.') : popup('Data tersimpan', 'Ahlan wa sahlan! Data ananda ' + d.nama + ' sudah tercatat.')); } catch (e) { showErr('sf-err', errText(e)); } });
  },
  'f-santri': async (f) => {
    const d = readSantriForm(); const er = validSantri(d); if (er) return showErr('sf-err', er);
    const id = f.dataset.id;
    if (!id && similarSantri(d.nama) && S.simOk !== slug(d.nama)) { renderSim(); const b = document.getElementById('sf-sim'); if (b) b.scrollIntoView({ block: 'center' }); return showErr('sf-err', 'Ada nama santri yang mirip. Cek dulu, lalu ketuk "Beda orang, lanjut" bila memang berbeda.'); }
    await withBusy(f.querySelector('[type=submit]'), async () => {
      try {
        if (id) { delete d.nama; delete d.tglLahir; await API.saveSantri(id, d); closeModal(); await refresh(); popup('Data diperbarui', 'Perubahan data santri sudah disimpan.'); return; }
        Object.assign(d, { addedBy: dispName(S.user), addedByRole: S.user.role, addedByUid: S.user.uid, createdAt: new Date().toISOString() });
        await API.createSantriAccount(d);
        S.simOk = ''; closeModal(); await refresh();
        addedModal(d);
      } catch (e) { showErr('sf-err', errText(e)); }
    });
  },
  'f-input': async (f, sub) => {
    syncForm(); const F = S.form;
    const s = santriById(F.santriId);
    if (!s) return showErr('in-err', 'Pilih santri.');
    if (!F.tanggal) return showErr('in-err', 'Pilih tanggal.');
    const rec = { santriId: s.id, waliUid: s.waliUid || s.id, santriNama: s.nama, tanggal: F.tanggal, hadir: F.hadir, tingkatan: F.tingkatan, status: F.hadir ? F.status : '', alasan: F.hadir ? '' : F.alasan || '', catatan: F.catatan.trim(), ustadz: dispName(S.user), verified: false, verifiedAt: null, createdAt: new Date().toISOString() };
    if (F.hadir) {
      const t = F.tingkatan;
      if (t === 'Iqro') { if (!(+F.iqro.halaman > 0)) return showErr('in-err', 'Isi halaman Iqro.'); rec.iqro = { jilid: +F.iqro.jilid, halaman: +F.iqro.halaman }; }
      const keys = t === 'Alquran' ? ['alquran'] : t === 'Tahfidz' ? ['tahfidz'] : t === 'Alquran & Tahfidz' ? ['alquran', 'tahfidz'] : [];
      for (const k of keys) {
        const q = F[k]; const er = checkAyat(q.juz, q.surat, q.ayat);
        if (er) return showErr('in-err', (k === 'alquran' ? 'Alquran: ' : 'Tahfidz: ') + er);
        rec[k] = { juz: +q.juz, surat: q.surat, ayat: String(q.ayat).trim().replace(/\s*[–—]\s*/g, '-') };
      }
    }
    showErr('in-err', '');
    await withBusy(f.querySelector('[type=submit]'), async () => {
      try {
        await API.saveProgres(rec);
        S.progres = S.progres.filter((p) => !(p.santriId === rec.santriId && p.tanggal === rec.tanggal));
        S.progres.push(Object.assign({ id: rec.santriId + '_' + rec.tanggal }, rec));
        const list = allSantri(); const i = list.findIndex((x) => x.id === rec.santriId);
        if (sub && sub.value === 'next') {
          let nx = null; for (let k = 1; k <= list.length; k++) { const c = list[(i + k) % list.length]; if (!S.progres.some((p) => p.santriId === c.id && p.tanggal === rec.tanggal)) { nx = c; break; } }
          S.form = newForm((nx || list[(i + 1) % list.length]).id); render(); window.scrollTo(0, 0);
          toast(s.nama + ' tersimpan.' + (nx ? ' Lanjut ke ' + nx.nama + '.' : ' Semua santri sudah diisi.'));
        } else {
          S.form = newForm(rec.santriId); render();
          popup('Progres tersimpan', rec.hadir ? 'Kehadiran ' + s.nama + ' tercatat. Wali mendapat pemberitahuan untuk mengecek.' : s.nama + ' dicatat tidak hadir.');
        }
      } catch (e) { showErr('in-err', errText(e)); }
    });
  },
  'f-kajian': async (f) => {
    const v = (id) => f.querySelector('#' + id).value.trim();
    const d = { judul: v('kj-judul'), pemateri: v('kj-pemateri'), tanggal: v('kj-tgl'), waktu: v('kj-waktu'), tempat: v('kj-tempat'), untuk: v('kj-untuk'), keterangan: v('kj-ket') };
    if (!d.judul || !d.pemateri || !d.tanggal) return showErr('kj-err', 'Judul, pemateri, dan tanggal wajib diisi.');
    if (v('kj-id')) d.id = v('kj-id');
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.saveKajian(d); S.kajian = await API.listKajian(); closeModal(); render(); popup('Jadwal tersimpan', 'Jadwal "' + d.judul + '" sudah terlihat oleh semua pengguna.'); } catch (e) { showErr('kj-err', errText(e)); } });
  },
  'f-kontak': async (f) => {
    const v = { nama: f.querySelector('#kt-nama').value.trim(), wa: f.querySelector('#kt-wa').value.trim() };
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.saveKontak(v); S.kontak = v; render(); toast('Kontak Admin disimpan.'); } catch (e) { toast(errText(e)); } });
  },
  'f-infaq': async (f) => {
    const v = (id) => f.querySelector('#' + id).value.trim();
    const d = { bank: v('if-bank'), rekening: v('if-rek'), atasNama: v('if-an') };
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.saveSetting('infaq', d); S.infaq = d; render(); toast('Rekening infaq disimpan.'); } catch (e) { toast(errText(e)); } });
  },
  'f-newpass': async (f) => {
    const a = f.querySelector('#np-1').value, b = f.querySelector('#np-2').value;
    if (a.length < 6) return showErr('np-err', 'Password minimal 6 karakter.');
    if (a !== b) return showErr('np-err', 'Ulangi password belum sama.');
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.setNewPassword(a); fpUpdatePass(a); S.user.mustChange = false; render(); popup('Password tersimpan', 'Gunakan password baru ini untuk login berikutnya.'); } catch (e) { showErr('np-err', errText(e)); } });
  },
  'f-forgot': async (f) => {
    const nama = f.querySelector('#fg-nama').value.trim(), wa = f.querySelector('#fg-wa').value.trim(), pesan = f.querySelector('#fg-pesan').value.trim();
    if (nama.length < 3) return showErr('fg-err', 'Isi nama akun.');
    if (wa.replace(/\D/g, '').length < 9) return showErr('fg-err', 'Isi nomor WhatsApp yang aktif.');
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.requestReset({ nama, wa, pesan }); popup('Permintaan terkirim', 'Admin musholla akan mengirim password sementara ke WhatsApp ' + wa + '.'); } catch (e) { showErr('fg-err', errText(e)); } });
  },
  'f-staff': async (f) => {
    const nama = titleCase(f.querySelector('#st-nama').value), role = f.querySelector('#st-role').value, password = f.querySelector('#st-pass').value.trim();
    if (nama.length < 3) return showErr('st-err', 'Isi nama akun.');
    if (password.length < 6) return showErr('st-err', 'Password minimal 6 karakter.');
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await API.createStaffAccount({ nama, role, password }); await refresh(); tempPassModal(nama, password, ''); } catch (e) { showErr('st-err', errText(e)); } });
  },
  'f-fpsetup': async (f) => {
    let pass = f.querySelector('#fp-pw').value.trim(); if (!pass) return showErr('fp-err', 'Ketik password Anda.');
    const nama = S.lastLoginName || (isWali() && S.mySantri ? S.mySantri.nama : S.user.name); const staff = !isWali();
    await withBusy(f.querySelector('[type=submit]'), async () => {
      // pastikan password benar sebelum disimpan
      const bad = (e) => /invalid-credential|wrong-password|invalid-login/.test(e.code || '');
      try { await API.changePassword(pass, pass); }
      catch (e) { if (bad(e) && /^\d{6}$/.test(pass)) { const p8 = pass.slice(0, 4) + '20' + pass.slice(4); try { await API.changePassword(p8, p8); pass = p8; } catch (e2) { return showErr('fp-err', 'Password salah.'); } } else return showErr('fp-err', bad(e) ? 'Password salah.' : errText(e)); }
      try { await fpEnroll(nama, pass, staff, isWali() && S.mySantri ? 'Wali Ananda ' + panggil(S.mySantri) : dispName(S.user)); S.lastLoginName = nama; closeModal(); render(); toast('Sidik jari aktif di HP ini.'); }
      catch (e) { if (e && e.name === 'NotAllowedError') return showErr('fp-err', 'Dibatalkan.'); showErr('fp-err', 'Sidik jari tidak bisa diaktifkan di HP ini.'); }
    });
  },
  'f-pass': async (f) => {
    const o = f.querySelector('#pw-old').value, n = f.querySelector('#pw-new').value, n2 = f.querySelector('#pw-new2').value;
    if (!o || !n) return showErr('pw-err', 'Isi semua kolom.');
    if (n.length < 6) return showErr('pw-err', 'Password baru minimal 6 karakter.');
    if (n !== n2) return showErr('pw-err', 'Ulangi password baru belum sama.');
    const bad = (e) => /invalid-credential|wrong-password|invalid-login/.test(e.code || '');
    await withBusy(f.querySelector('[type=submit]'), async () => { try {
      try { await API.changePassword(o, n); fpUpdatePass(n); }
      catch (e) { if (bad(e) && /^\d{6}$/.test(o.trim())) { await API.changePassword(o.trim().slice(0, 4) + '20' + o.trim().slice(4), n); fpUpdatePass(n); } else throw e; } // password awal tersimpan DDMMYYYY
      f.reset(); showErr('pw-err', ''); popup('Password diganti', 'Gunakan password baru saat login berikutnya.'); } catch (e) { showErr('pw-err', errText(e)); } });
  },
  'f-laporan': async (f) => {
    const sid = f.querySelector('#lp-santri').value;
    const per = f.querySelector('#lp-per').value;
    const opts = Array.from(f.querySelectorAll('[name=lp-opt]:checked')).map((x) => x.value);
    if (!opts.length) return showErr('lp-err', 'Pilih minimal satu isi laporan.');
    const t = todayISO(); const d = new Date();
    let from, to = t, label;
    if (per === 'ini') { from = t.slice(0, 8) + '01'; label = BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
    else if (per === 'lalu') { const p = new Date(d.getFullYear(), d.getMonth() - 1, 1); from = iso(p); to = iso(new Date(d.getFullYear(), d.getMonth(), 0)); label = BULAN[p.getMonth()] + ' ' + p.getFullYear(); }
    else if (per === '3') { from = iso(new Date(d.getFullYear(), d.getMonth() - 2, 1)); label = fmtDMY(from) + ' s.d. ' + fmtDMY(to); }
    else { from = f.querySelector('#lp-from').value; to = f.querySelector('#lp-to').value; if (!from || !to || from > to) return showErr('lp-err', 'Periode tanggal tidak valid.'); label = fmtDMY(from) + ' s.d. ' + fmtDMY(to); }
    showErr('lp-err', '');
    await withBusy(f.querySelector('[type=submit]'), async () => {
      try {
        const s = santriById(sid);
        const recs = (await API.listProgres({ santriId: sid })).filter((p) => p.tanggal >= from && p.tanggal <= to);
        await pdfLaporan(s, recs, { from, to, label, opts });
      } catch (e) { console.error(e); showErr('lp-err', 'PDF gagal dibuat: ' + (e.message || e)); }
    });
  },
  'f-allpdf': async (f) => {
    const sort = f.querySelector('#ap-sort').value;
    await withBusy(f.querySelector('[type=submit]'), async () => { try { await pdfSemuaSantri(sort); } catch (e) { console.error(e); toast('PDF gagal dibuat: ' + (e.message || e)); } });
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) { if (S.notifOpen && !e.target.closest('.notif-panel')) { S.notifOpen = false; render(); } return; }
  const fn = ACT[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'A') e.preventDefault();
  Promise.resolve(fn(el, e)).catch((err) => { console.error(err); toast(errText(err)); });
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const fn = SUBMIT[e.target.id]; if (fn) Promise.resolve(fn(e.target, e.submitter)).catch((err) => { console.error(err); toast(errText(err)); });
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'in-santri') { S.form = newForm(t.value); render(); return; }
  if (t.id === 'acc-wali') { S.accWali = t.value; render(); const el = document.getElementById('acc-wali'); if (el) el.focus(); return; }
  if (t.id === 'ps-santri') { S.selSantri = t.value; render(); const el = document.getElementById('ps-santri'); if (el) el.focus(); return; }
  if (t.id === 'in-tgl') { syncForm(); render(); return; }
  if (t.id === 'isi-date') { syncForm(); S.isiDate = t.value || todayISO(); S.quick = null; S.form = S.form ? newForm(S.form.santriId) : null; render(); return; }
  if (t.dataset && t.dataset.q) { // juz / surat berubah
    const k = t.dataset.q; syncForm();
    if (t.id === k + '-juz') { S.form[k].surat = JUZ[S.form[k].juz][0][0]; S.form[k].ayat = ''; }
    render(); const el = document.getElementById(k + '-ayat'); if (el && t.id === k + '-surat') el.focus();
    return;
  }
  if (t.id === 'lp-per') { const c = document.getElementById('lp-custom'); if (c) c.hidden = t.value !== 'custom'; return; }
  if (t.dataset && t.dataset.roleUid) {
    const id = t.dataset.roleUid, r = t.value;
    try { await API.setRole(id, r); const u = S.users.find((x) => x.uid === id); if (u) u.role = r; toast('Peran ' + (u ? u.name : '') + ' diubah menjadi ' + roleLabel(r) + '.'); }
    catch (err) { toast(errText(err)); render(); }
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'l-nama' && S.loginTab === 'wali' && S.authView !== 'register') suggestNames(t.value);
  if (t.id === 'sf-nama' && document.getElementById('sf-sim')) renderSim();
  if (t.id === 't-search') { const q = t.value.toLowerCase(); document.querySelectorAll('#t-santri tbody tr').forEach((r) => { r.hidden = !r.dataset.name.includes(q); }); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (modalRoot.innerHTML) closeModal(); else if (S.drawer || S.notifOpen || S.sheet) { S.drawer = false; S.notifOpen = false; S.sheet = false; render(); } } });

/* =========================================================
   12. PDF (jsPDF)
   ========================================================= */
function loadJsPDF() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    sc.onload = () => res(); sc.onerror = () => rej(new Error('Pustaka PDF gagal dimuat. Periksa koneksi internet.'));
    document.head.appendChild(sc);
  });
}
const pdfTxt = (s) => String(s == null ? '' : s).replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
async function savePdf(doc, filename) {
  if (window.claude && typeof window.claude.use === 'function') {
    try {
      const dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename, data: doc.output('blob') }); toast('PDF siap: ' + filename); return; }
    } catch (e) { if (e && e.code === 'declined') return; if (e && e.code) { toast('Unduhan tidak tersedia di pratinjau ini.'); return; } }
  }
  doc.save(filename);
  toast('PDF diunduh: ' + filename);
}
function pdfKit(doc) {
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 14;
  const K = {
    W, H, M, y: 0,
    header(title, sub) {
      doc.setFillColor(15, 93, 74); doc.rect(0, 0, W, 26, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Musholla Al-Falah', M, 12);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text('Perumahan Victoria Permai', M, 18);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(pdfTxt(title), W - M, 12, { align: 'right' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(pdfTxt(sub), W - M, 18, { align: 'right' });
      doc.setFillColor(231, 200, 115); doc.rect(0, 26, W, 1.2, 'F');
      doc.setTextColor(19, 36, 31); K.y = 36;
    },
    ensure(h) { if (K.y + h > H - 16) { doc.addPage(); K.y = 16; return true; } return false; },
    section(t) { K.ensure(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(15, 93, 74); doc.text(pdfTxt(t).toUpperCase(), M, K.y); doc.setTextColor(19, 36, 31); K.y += 6; },
    kv(pairs, cols) {
      cols = cols || 2; const cw = (W - 2 * M) / cols; doc.setFontSize(10);
      for (let i = 0; i < pairs.length; i += cols) {
        K.ensure(7);
        for (let c = 0; c < cols && pairs[i + c]; c++) { const x = M + c * cw; doc.setFont('helvetica', 'normal'); doc.setTextColor(74, 90, 85); doc.text(pdfTxt(pairs[i + c][0]), x, K.y); doc.setFont('helvetica', 'bold'); doc.setTextColor(19, 36, 31); doc.text(pdfTxt(pairs[i + c][1]), x + 32, K.y, { maxWidth: cw - 34 }); }
        K.y += 6.5;
      }
      K.y += 3;
    },
    boxes(items) {
      K.ensure(20); const n = items.length, gap = 3, bw = (W - 2 * M - gap * (n - 1)) / n;
      items.forEach((it, i) => { const x = M + i * (bw + gap); doc.setDrawColor(213, 221, 216); doc.roundedRect(x, K.y, bw, 16, 2, 2, 'S'); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(74, 90, 85); doc.text(pdfTxt(it[0]), x + 3, K.y + 5.5); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(19, 36, 31); doc.text(pdfTxt(it[1]), x + 3, K.y + 12.5); });
      K.y += 22;
    },
    bars(buckets) {
      const h = 40; K.ensure(h + 16); const x0 = M, w = W - 2 * M; const max = Math.max(1, ...buckets.map((b) => b.lanjut + b.ulang + b.absen));
      const slot = w / buckets.length, bw = Math.min(14, slot * 0.6), base = K.y + h;
      doc.setDrawColor(213, 221, 216); doc.line(x0, base, x0 + w, base);
      buckets.forEach((b, i) => {
        let yy = base; const cx = x0 + i * slot + (slot - bw) / 2;
        [['lanjut', [15, 93, 74]], ['ulang', [201, 138, 94]], ['absen', [199, 208, 204]]].forEach((s) => { const v = b[s[0]]; if (!v) return; const hh = v / max * (h - 6); doc.setFillColor(s[1][0], s[1][1], s[1][2]); doc.rect(cx, yy - hh, bw, hh, 'F'); yy -= hh; });
        doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(74, 90, 85); doc.text(pdfTxt(b.label), cx + bw / 2, base + 4.5, { align: 'center' });
        const tot = b.lanjut + b.ulang + b.absen; if (tot) { doc.setFont('helvetica', 'bold'); doc.text(String(tot), cx + bw / 2, yy - 1.5, { align: 'center' }); }
      });
      K.y = base + 9; doc.setFontSize(8); let lx = M;
      [['Lanjut', [15, 93, 74]], ['Diulang', [201, 138, 94]], ['Tidak hadir', [199, 208, 204]]].forEach((s) => { doc.setFillColor(s[1][0], s[1][1], s[1][2]); doc.rect(lx, K.y - 2.6, 3, 3, 'F'); doc.setTextColor(74, 90, 85); doc.text(s[0], lx + 4.5, K.y); lx += 28; });
      doc.setTextColor(19, 36, 31); K.y += 8;
    },
    table(cols, rows, fs) {
      fs = fs || 9; const lh = fs * 0.42; const tw = cols.reduce((a, c) => a + c.w, 0); const scale = (W - 2 * M) / tw; cols.forEach((c) => { c.ww = c.w * scale; });
      const head = () => { doc.setFillColor(15, 93, 74); doc.rect(M, K.y, W - 2 * M, 8, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); doc.setTextColor(255, 255, 255); let x = M; cols.forEach((c) => { doc.text(pdfTxt(c.h), x + 2, K.y + 5.3); x += c.ww; }); K.y += 8; doc.setTextColor(19, 36, 31); doc.setFont('helvetica', 'normal'); };
      K.ensure(16); head();
      rows.forEach((r, ri) => {
        doc.setFontSize(fs);
        const cells = r.map((v, i) => doc.splitTextToSize(pdfTxt(v), cols[i].ww - 4));
        const rh = Math.max(...cells.map((c) => c.length)) * lh + 4;
        if (K.ensure(rh)) head();
        if (ri % 2) { doc.setFillColor(247, 249, 247); doc.rect(M, K.y, W - 2 * M, rh, 'F'); }
        let x = M; cells.forEach((c, i) => { doc.setFont('helvetica', cols[i].b ? 'bold' : 'normal'); doc.text(c, x + 2, K.y + 3 + lh * 0.8); x += cols[i].ww; });
        doc.setDrawColor(226, 232, 228); doc.line(M, K.y + rh, W - M, K.y + rh); K.y += rh;
      });
      K.y += 6;
    },
    footer() {
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(107, 122, 117); doc.text(pdfTxt('Dicetak dari aplikasi Data Santri Al-Falah - ' + fmtDMY(todayISO()) + ' - oleh ' + dispName(S.user)), M, H - 8); doc.text('Hal. ' + i + ' / ' + n, W - M, H - 8, { align: 'right' }); }
    }
  };
  return K;
}
async function pdfLaporan(s, recs, o) {
  await loadJsPDF();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  const K = pdfKit(doc); const has = (k) => o.opts.includes(k);
  recs = recs.slice().sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  K.header('Laporan Perkembangan Santri', 'Periode: ' + o.label);
  if (has('data')) { K.section('Data santri'); K.kv([['Nama', s.nama], ['Nama panggilan', s.panggilan || '-'], ['Nama wali', s.namaWali || '-'], ['Jenis kelamin', s.jk || '-'], ['Alamat', s.blok ? 'BLOK ' + s.blok + ' NO. ' + (s.noRumah || '-') : '-'], ['Tanggal lahir', fmtDMY(s.tglLahir)], ['WhatsApp wali', s.wa || '-'], ['Tingkatan', s.tingkatan], ['Posisi terakhir', posText(recs.filter((p) => p.hadir).slice(-1)[0], true)]]); }
  const h = recs.filter((p) => p.hadir);
  if (has('rekap')) { K.section('Rekap periode'); K.boxes([['Hadir', h.length + ' / ' + recs.length], ['Tidak hadir', String(recs.length - h.length)], ['Lanjut', String(h.filter((p) => p.status !== 'Diulang').length)], ['Diulang', String(h.filter((p) => p.status === 'Diulang').length)], ['Diverifikasi wali', h.filter((p) => p.verified).length + ' / ' + h.length]]); }
  if (has('grafik') && recs.length) {
    K.section('Grafik per pekan');
    const weeks = []; let start = recs[0].tanggal; const sd = toDate(start); start = addDays(start, -((sd.getDay() + 6) % 7));
    for (let w = start; w <= o.to; w = addDays(w, 7)) { const e = addDays(w, 6); const r = recs.filter((p) => p.tanggal >= w && p.tanggal <= e); const d = toDate(w); weeks.push({ label: d.getDate() + ' ' + BLN3[d.getMonth()], lanjut: r.filter((p) => p.hadir && p.status !== 'Diulang').length, ulang: r.filter((p) => p.hadir && p.status === 'Diulang').length, absen: r.filter((p) => !p.hadir).length }); }
    K.bars(weeks.slice(-14));
  }
  if (has('harian')) {
    K.section('Progres harian');
    const cols = [{ h: 'Tanggal', w: 24, b: true }, { h: 'Posisi', w: 70 }, { h: 'Progres', w: 18 }];
    if (has('catatan')) cols.push({ h: 'Catatan ustadz', w: 52 });
    if (has('verif')) cols.push({ h: 'Wali', w: 18 });
    const rows = recs.map((p) => { const r = [fmtDMY(p.tanggal), posText(p), p.hadir ? p.status : '-']; if (has('catatan')) r.push(p.catatan || '-'); if (has('verif')) r.push(!p.hadir ? '-' : p.verified ? 'Sudah' : 'Belum'); return r; });
    if (rows.length) K.table(cols, rows); else { doc.setFontSize(10); doc.text('Belum ada progres pada periode ini.', K.M, K.y); K.y += 10; }
  } else if (has('catatan')) {
    K.section('Catatan ustadz');
    K.table([{ h: 'Tanggal', w: 24, b: true }, { h: 'Catatan', w: 140 }], recs.filter((p) => p.catatan).map((p) => [fmtDMY(p.tanggal), p.catatan]));
  }
  K.ensure(40); K.y += 6; doc.setFontSize(10); doc.setFont('helvetica', 'normal');
  const x1 = K.M + 10, x2 = K.W - K.M - 60;
  doc.text('Ustadz pembimbing', x1 + 25, K.y, { align: 'center' }); doc.text('Wali santri', x2 + 25, K.y, { align: 'center' });
  K.y += 24; doc.line(x1, K.y, x1 + 50, K.y); doc.line(x2, K.y, x2 + 50, K.y);
  doc.setFont('helvetica', 'bold'); doc.text(pdfTxt((recs.slice(-1)[0] || {}).ustadz || ''), x1 + 25, K.y + 5, { align: 'center' }); doc.text(pdfTxt(s.namaWali || ''), x2 + 25, K.y + 5, { align: 'center' });
  K.footer();
  await savePdf(doc, 'Laporan ' + s.nama + ' - ' + o.label.replace(/\//g, '-') + '.pdf');
}
async function pdfSemuaSantri(sort) {
  await loadJsPDF();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const K = pdfKit(doc);
  const list = allSantri();
  const ord = { Iqro: 1, Alquran: 2, Tahfidz: 3, 'Alquran & Tahfidz': 4 };
  list.sort((a, b) => sort === 'tingkatan' ? (ord[a.tingkatan] - ord[b.tingkatan]) || a.nama.localeCompare(b.nama) : sort === 'blok' ? ((a.blok || '') + (a.noRumah || '').padStart(4, '0')).localeCompare((b.blok || '') + (b.noRumah || '').padStart(4, '0')) : a.nama.localeCompare(b.nama));
  K.header('Data Santri & Wali Santri', 'Per ' + fmtDMY(todayISO()));
  const month = todayISO().slice(0, 7);
  const mrec = S.progres.filter((p) => p.tanggal.slice(0, 7) === month);
  const L = list.filter((s) => s.jk === 'Laki-laki').length;
  const hadirPct = mrec.length ? Math.round(mrec.filter((p) => p.hadir).length / mrec.length * 100) + '%' : '-';
  K.boxes([['Total santri', String(list.length)], ['Laki-laki / Perempuan', L + ' / ' + (list.length - L)], ['Iqro / Alquran / Tahfidz / Alq & Tahfidz', TINGKATAN.map((t) => list.filter((s) => s.tingkatan === t).length).join(' / ')], ['Kehadiran bulan ini', hadirPct]]);
  const rows = list.map((s, i) => { const r = mrec.filter((p) => p.santriId === s.id); return [String(i + 1), s.nama, s.jk === 'Perempuan' ? 'P' : s.jk ? 'L' : '-', fmtDMY(s.tglLahir), s.blok ? 'BLOK ' + s.blok + ' NO. ' + (s.noRumah || '-') : '-', s.tingkatan, posText(lastHadir(s.id), true), s.namaWali || '-', s.wa || '-', r.length ? r.filter((p) => p.hadir).length + ' / ' + r.length : '-']; });
  K.table([{ h: 'No', w: 8 }, { h: 'Nama santri', w: 34, b: true }, { h: 'L/P', w: 9 }, { h: 'Tgl lahir', w: 20 }, { h: 'Alamat', w: 26 }, { h: 'Tingkatan', w: 24 }, { h: 'Posisi terakhir', w: 52 }, { h: 'Nama wali', w: 30 }, { h: 'WhatsApp wali', w: 28 }, { h: 'Hadir (bln ini)', w: 18 }], rows, 8.5);
  doc.setFontSize(8); doc.setTextColor(122, 58, 23); K.ensure(8); doc.text('Dokumen berisi data pribadi santri dan wali. Simpan dengan aman dan jangan disebarkan.', K.M, K.y);
  K.footer();
  await savePdf(doc, 'Data Santri dan Wali Al-Falah - ' + fmtDMY(todayISO()).replace(/\//g, '-') + '.pdf');
}

/* =========================================================
   13. MULAI
   ========================================================= */
initTheme();
render();
fpInit().then(() => { if (!S.user) render(); });
API.init(async (user, msg) => {
  closeModal();
  S.authMsg = msg || ''; if (user) S.authMsg = '';
  S.user = user; S.ready = true; S.route = 'beranda'; S.drawer = false; S.notifOpen = false; S.sheet = false; S.isiDate = null; S.quick = null; S.form = null; S.calMonth = null;
  if (!user) { API.listDirectory().then((d) => { S.dir = d || []; }).catch((e) => console.error(e)); }
  if (user) { S.loading = true; render(); await loadData(); }
  render();
}).catch((e) => { console.error(e); S.ready = true; app.innerHTML = '<div class="boot"><div class="err">Gagal terhubung ke Firebase. Periksa isi firebase-config.js dan koneksi internet.<br>' + esc(e.message || e) + '</div></div>'; });

})();
