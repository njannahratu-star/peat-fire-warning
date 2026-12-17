# Pemantau Kepatuhan Muka Air Lahan Gambut — Sabangau

Proyek UAS **Sistem Informasi Kehutanan** (Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda).

- **NIM**: `H243600306` (Digit terakhir: `6`)
- **Konsep Tampilan**: **Pemantau Kepatuhan Muka Air** (Pengguna sasaran: Pengelola konsesi)
- **Dataset**: 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (`public/data/sabangau_peat_data.csv`)
- **Arsitektur**: Aplikasi web statis murni di peramban (React + TypeScript + Vite + Tailwind CSS + Recharts), siap di-deploy ke **Vercel Hobby**.

---

## Fitur Utama (W1–W6 & Konsep 6)

1. **Pemantau Kepatuhan Muka Air (Konsep 6)**:
   - Menghitung persentase hari di bawah ambang regulasi **−0,40 m** (PP No. 57 Tahun 2016), jumlah hari patuh vs pelanggaran, dan muka air terdalam.
   - Menyajikan **Daftar Periode Pelanggaran** berturut-turut beserta durasi, muka air minimum, rata-rata muka air, rata-rata kelembapan tanah, dan risiko puncak.
   - Menyediakan ringkasan laporan siap cetak (`Cetak`) dan ekspor ke CSV.
2. **Data & Grafik Deret Waktu (W1)**:
   - Memuat dataset 192 hari secara otomatis dan menampilkan tabel interaktif serta grafik deret waktu dengan penandaan jelas untuk titik data yang hilang (`HILANG → nilai imputasi` & titik jingga pada grafik).
3. **Imputasi Data Hilang (W2)**:
   - Mengimplementasikan tiga metode secara mandiri di sisi klien: **Interpolasi Linier** (wajib), **Natural Cubic Spline**, dan **Rata-rata Bergerak (k=5)**.
4. **Evaluasi Imputasi (W3)**:
   - Menyembunyikan secara acak **10%** nilai pengamatan valid, mengimputasi ulang, lalu membandingkan **RMSE** dan **MAPE** tiap metode serta merekomendasikan metode terbaik secara otomatis.
5. **Proyeksi Sederhana (W4)**:
   - Memproyeksikan muka air tanah untuk **h = 4 langkah ke depan** menggunakan **Regresi Linier Sederhana** dari N titik terakhir (dapat diatur 7, 14, atau 30 hari).
6. **Klasifikasi Risiko Transparan (W5)**:
   - Empat kelas risiko (**Rendah, Sedang, Tinggi, Ekstrem**) berbasis ambang muka air **−0,40 m**, kelembapan tanah, dan curah hujan, lengkap dengan rekomendasi tindakan tiap kelas.
7. **Metodologi & Keterbatasan (W6)**:
   - Halaman khusus yang menjelaskan sumber data, metode, asumsi, keterbatasan, dan pernyataan penafian bahwa aplikasi ini **bukan alat peringatan resmi**.
8. **Fitur Tambahan (Bonus)**:
   - **Unggah CSV sendiri** untuk menguji dataset lain dan **Ekspor Hasil ke CSV**.

---

## Cara Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk membangun versi produksi statis (Vercel):

```bash
npm run build
```

---

## Tangkapan Layar

> _Tambahkan tangkapan layar tampilan aplikasi setelah dijalankan / di-deploy ke Vercel di bagian ini sebelum pengumpulan._

---

## Ringkasan Satu Halaman (Evaluasi, Aturan Risiko & Keterbatasan)

### 1. Evaluasi Metode Imputasi
Aplikasi menguji tiga metode imputasi (**Interpolasi Linier**, **Natural Cubic Spline**, dan **Rata-rata Bergerak k=5**) dengan menyembunyikan 10% nilai valid secara acak dan menghitung **RMSE** serta **MAPE**. Nilai RMSE dan MAPE aktual untuk masing-masing variabel dapat dilihat langsung pada tab **Data, Imputasi & Evaluasi (W1–W3)**; sistem secara otomatis memilih metode dengan nilai **RMSE terendah** sebagai metode terbaik untuk variabel muka air tanah.

### 2. Aturan Klasifikasi Risiko (Berbasis PP No. 57 Tahun 2016)
| Kelas Risiko | Aturan | Rekomendasi Tindakan |
| :--- | :--- | :--- |
| **Rendah** | `WT ≥ −0,40 m` | Pertahankan operasi sekat kanal eksisting dan patroli rutin mingguan. |
| **Sedang** | `−0,70 m ≤ WT < −0,40 m` dengan `SM ≥ 50%` atau `Rf > 0 mm` | Tutup rapat sekat kanal untuk menahan penurunan muka air dan tingkatkan pencatatan harian. |
| **Tinggi** | `−0,90 m ≤ WT < −0,70 m`, atau (`−0,70 m ≤ WT < −0,40 m` saat `SM < 50%` dan `Rf = 0 mm`) | Aktifkan patroli harian di blok konsesi, siagakan pompa/sumur bor, dan larang pembakaran penuh. |
| **Ekstrem** | `WT < −0,90 m`, atau (`WT < −0,70 m` dengan `SM < 45%` dan `Rf = 0 mm`) | Tetapkan status siaga darurat kebakaran gambut, lakukan pembasahan aktif (*rewetting*), dan koordinasi dengan BPBD/Manggala Agni. |

### 3. Keterbatasan
- Aplikasi merupakan purwarupa akademik yang berjalan statis di peramban dan **bukan alat peringatan dini resmi**.
- Proyeksi jangka pendek menggunakan regresi linier N titik terakhir sebagai penyederhanaan dari model deret waktu kompleks (ARIMA/LSTM/GRU pada `peatfr`) dan belum memasukkan prakiraan curah hujan eksternal.

---

## Daftar Sumber & Pustaka

- Mahdiyasa, A. et al. (2025). *Ecological Informatics*, doi:10.1016/j.ecoinf.2025.103532.
- Taufik, M. et al. (2022). *Agricultural and Forest Meteorology*.
- Repositori referensi paket R `peatfr`: `github.com/mellygsln/peatfr`.
- Peraturan Pemerintah Republik Indonesia No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut.
- Syam’ani (2025). *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals*. ULM Press.
- Pustaka perangkat lunak: React, TypeScript, Vite, Tailwind CSS, Recharts, dan Lucide React.
