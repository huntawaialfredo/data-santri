/* Jumlah halaman per jilid Iqro (dipakai untuk meteran & posisi otomatis).
   Ubah angka ini bila buku Iqro yang dipakai berbeda. */
window.IQRO_HALAMAN = 40;

/* Pembagian surat per juz (sumber batas juz: tafsirweb.com/juz).
   Format: [nama surat, ayat awal di juz ini, ayat akhir di juz ini] */
window.JUZ_DATA = {
  1: [["Al-Fatihah",1,7],["Al-Baqarah",1,141]],
  2: [["Al-Baqarah",142,252]],
  3: [["Al-Baqarah",253,286],["Ali 'Imran",1,92]],
  4: [["Ali 'Imran",93,200],["An-Nisa'",1,23]],
  5: [["An-Nisa'",24,147]],
  6: [["An-Nisa'",148,176],["Al-Ma'idah",1,82]],
  7: [["Al-Ma'idah",83,120],["Al-An'am",1,110]],
  8: [["Al-An'am",111,165],["Al-A'raf",1,87]],
  9: [["Al-A'raf",88,206],["Al-Anfal",1,40]],
  10: [["Al-Anfal",41,75],["At-Taubah",1,92]],
  11: [["At-Taubah",93,129],["Yunus",1,109],["Hud",1,5]],
  12: [["Hud",6,123],["Yusuf",1,52]],
  13: [["Yusuf",53,111],["Ar-Ra'd",1,43],["Ibrahim",1,52]],
  14: [["Al-Hijr",1,99],["An-Nahl",1,128]],
  15: [["Al-Isra'",1,111],["Al-Kahf",1,74]],
  16: [["Al-Kahf",75,110],["Maryam",1,98],["Taha",1,135]],
  17: [["Al-Anbiya'",1,112],["Al-Hajj",1,78]],
  18: [["Al-Mu'minun",1,118],["An-Nur",1,64],["Al-Furqan",1,20]],
  19: [["Al-Furqan",21,77],["Asy-Syu'ara'",1,227],["An-Naml",1,55]],
  20: [["An-Naml",56,93],["Al-Qasas",1,88],["Al-'Ankabut",1,45]],
  21: [["Al-'Ankabut",46,69],["Ar-Rum",1,60],["Luqman",1,34],["As-Sajdah",1,30],["Al-Ahzab",1,30]],
  22: [["Al-Ahzab",31,73],["Saba'",1,54],["Fatir",1,45],["Yasin",1,27]],
  23: [["Yasin",28,83],["As-Saffat",1,182],["Sad",1,88],["Az-Zumar",1,31]],
  24: [["Az-Zumar",32,75],["Ghafir",1,85],["Fussilat",1,46]],
  25: [["Fussilat",47,54],["Asy-Syura",1,53],["Az-Zukhruf",1,89],["Ad-Dukhan",1,59],["Al-Jasiyah",1,37]],
  26: [["Al-Ahqaf",1,35],["Muhammad",1,38],["Al-Fath",1,29],["Al-Hujurat",1,18],["Qaf",1,45],["Az-Zariyat",1,30]],
  27: [["Az-Zariyat",31,60],["At-Tur",1,49],["An-Najm",1,62],["Al-Qamar",1,55],["Ar-Rahman",1,78],["Al-Waqi'ah",1,96],["Al-Hadid",1,29]],
  28: [["Al-Mujadilah",1,22],["Al-Hasyr",1,24],["Al-Mumtahanah",1,13],["As-Saff",1,14],["Al-Jumu'ah",1,11],["Al-Munafiqun",1,11],["At-Tagabun",1,18],["At-Talaq",1,12],["At-Tahrim",1,12]],
  29: [["Al-Mulk",1,30],["Al-Qalam",1,52],["Al-Haqqah",1,52],["Al-Ma'arij",1,44],["Nuh",1,28],["Al-Jinn",1,28],["Al-Muzzammil",1,20],["Al-Muddassir",1,56],["Al-Qiyamah",1,40],["Al-Insan",1,31],["Al-Mursalat",1,50]],
  30: [["An-Naba'",1,40],["An-Nazi'at",1,46],["'Abasa",1,42],["At-Takwir",1,29],["Al-Infitar",1,19],["Al-Mutaffifin",1,36],["Al-Insyiqaq",1,25],["Al-Buruj",1,22],["At-Tariq",1,17],["Al-A'la",1,19],["Al-Gasyiyah",1,26],["Al-Fajr",1,30],["Al-Balad",1,20],["Asy-Syams",1,15],["Al-Lail",1,21],["Ad-Duha",1,11],["Asy-Syarh",1,8],["At-Tin",1,8],["Al-'Alaq",1,19],["Al-Qadr",1,5],["Al-Bayyinah",1,8],["Az-Zalzalah",1,8],["Al-'Adiyat",1,11],["Al-Qari'ah",1,11],["At-Takasur",1,8],["Al-'Asr",1,3],["Al-Humazah",1,9],["Al-Fil",1,5],["Quraisy",1,4],["Al-Ma'un",1,7],["Al-Kausar",1,3],["Al-Kafirun",1,6],["An-Nasr",1,3],["Al-Lahab",1,5],["Al-Ikhlas",1,4],["Al-Falaq",1,5],["An-Nas",1,6]]
};
