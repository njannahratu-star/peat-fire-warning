import React from 'react';
import { BookOpen, Info, ShieldAlert } from 'lucide-react';

export const MethodologyPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-700" />
          <div>
            <h2 className="text-base font-bold text-rose-900">
              Pernyataan Penafian (Bukan Alat Peringatan Resmi)
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-rose-800">
              Aplikasi web ini dikembangkan sebagai proyek akademik untuk analisis kepatuhan muka
              air tanah gambut dan purwarupa sistem informasi kehutanan.{' '}
              <strong>
                Aplikasi ini BUKAN alat peringatan dini kebakaran resmi pemerintah atau pengelola
                konsesi.
              </strong>{' '}
              Seluruh keputusan operasional pengendalian kebakaran lahan gambut di lapangan harus
              tetap mengacu pada sistem pemantauan dan instruksi resmi dari instansi berwenang
              seperti KLHK, BMKG, BRGM, dan BPBD setempat.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Metodologi, Asumsi, dan Keterbatasan (W6)
          </h2>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
          <div>
            <h3 className="font-semibold text-slate-900">1. Sumber Data</h3>
            <p className="mt-1">
              Dataset utama yang digunakan terdiri dari 192 pengamatan harian stasiun pemantauan
              lahan gambut di kawasan Sabangau, Kalimantan Tengah. Variabel yang diamati meliputi
              suhu permukaan (<em>Temperature</em>, °C), muka air tanah (<em>Water Table</em>, m),
              kelembapan tanah (<em>Soil Moisture</em>, %), serta curah hujan (<em>Rainfall</em>,
              mm). Dataset ini memuat kekosongan data alami (<em>missing values</em>) akibat
              gangguan transmisi sensor, khususnya pada hari ke-114 hingga 116 serta suhu pada hari
              ke-145.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">2. Metode Perhitungan di Peramban</h3>
            <ul className="mt-1 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Imputasi Data Hilang:</strong> Mengimplementasikan tiga metode secara murni
                di peramban (TypeScript), yaitu <em>Interpolasi Linier</em> (wajib),{' '}
                <em>Natural Cubic Spline</em> untuk kurva halus polinomial derajat tiga, serta{' '}
                <em>Rata-rata Bergerak</em> dengan jendela k = 5 hari.
              </li>
              <li>
                <strong>Evaluasi Akurasi Imputasi:</strong> Sebanyak 10% titik pengamatan valid
                disembunyikan secara acak (<em>random masking</em> deterministik), lalu diimputasi
                ulang untuk menghitung galat <em>Root Mean Square Error</em> (RMSE) dan{' '}
                <em>Mean Absolute Percentage Error</em> (MAPE) guna memilih metode terbaik secara
                objektif.
              </li>
              <li>
                <strong>Proyeksi 4 Langkah (h = 4):</strong> Muka air tanah diproyeksikan 4 hari ke
                depan menggunakan <em>Regresi Linier Sederhana</em> berbasis N titik terakhir
                (default N = 14 hari) untuk menangkap tren pengeringan atau pembasahan jangka pendek.
              </li>
              <li>
                <strong>Pemantauan Kepatuhan & Klasifikasi Risiko:</strong> Mengacu pada ambang
                regulasi muka air tanah kritis −0,40 m sesuai PP No. 57 Tahun 2016. Setiap hari di
                bawah −0,40 m dicatat sebagai pelanggaran dan dikelompokkan menjadi episode periode
                pelanggaran beserta kelas risiko Rendah, Sedang, Tinggi, dan Ekstrem berdasarkan
                kombinasi muka air tanah, kelembapan tanah, dan curah hujan.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">3. Asumsi dan Keterbatasan</h3>
            <p className="mt-1">
              Aplikasi ini menggunakan pendekatan statistik sederhana yang berjalan sepenuhnya di sisi
              klien tanpa server basis data. Berbeda dengan paket R <code>peatfr</code> yang memakai
              model peramalan deret waktu kompleks (ARIMA, LSTM, GRU) dan indeks kerentanan PFVI
              penuh, proyeksi regresi linier pada aplikasi ini mengasumsikan laju perubahan muka air
              berjalan konstan dalam jangka pendek dan belum memperhitungkan prakiraan curah hujan
              eksternal dari BMKG maupun kondisi hidrologi spasial antar-kanal.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Info className="h-4 w-4 text-sky-600" />
              <span>Daftar Pustaka & Rujukan</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
              <li>
                Mahdiyasa, A. et al. (2025). <em>Ecological Informatics</em>,
                doi:10.1016/j.ecoinf.2025.103532.
              </li>
              <li>
                Taufik, M. et al. (2022). <em>Agricultural and Forest Meteorology</em>.
              </li>
              <li>
                Repositori referensi paket R <code>peatfr</code>: github.com/mellygsln/peatfr.
              </li>
              <li>
                Peraturan Pemerintah Republik Indonesia Nomor 57 Tahun 2016 tentang Perubahan atas
                PP Nomor 71 Tahun 2014 tentang Perlindungan dan Pengelolaan Ekosistem Gambut.
              </li>
              <li>
                Syam’ani (2025).{' '}
                <em>
                  Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1:
                  Fundamentals
                </em>
                . ULM Press (Bab II.E–F, Bab III.D, Bab III.H, Bab III.J).
              </li>
              <li>
                Pustaka antarmuka: React, TypeScript, Tailwind CSS, Recharts, dan Lucide Icons.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
