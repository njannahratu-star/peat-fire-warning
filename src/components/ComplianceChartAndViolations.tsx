import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, FileText, TrendingDown } from 'lucide-react';
import { ComplianceSummary, ImputedPeatRow } from '../types/peat';
import { LinearRegressionResult } from '../lib/forecast';
import { getRiskRule, RISK_RULES, WATER_TABLE_THRESHOLD } from '../lib/riskCompliance';

interface ComplianceChartAndViolationsProps {
  imputedRows: ImputedPeatRow[];
  summary: ComplianceSummary;
  forecast: LinearRegressionResult;
  forecastWindow: number;
  onChangeForecastWindow: (n: number) => void;
}

interface ChartDatum {
  day: number;
  observedWt: number | null;
  imputedWt: number | null;
  forecastWt: number | null;
  isMissing: boolean;
}

export const ComplianceChartAndViolations: React.FC<ComplianceChartAndViolationsProps> = ({
  imputedRows,
  summary,
  forecast,
  forecastWindow,
  onChangeForecastWindow,
}) => {
  const chartData: ChartDatum[] = imputedRows.map((row) => ({
    day: row.day,
    observedWt: row.raw.waterTable,
    imputedWt: row.waterTable,
    forecastWt: null,
    isMissing: row.missingFlags.waterTable,
  }));

  if (chartData.length > 0 && forecast.points.length > 0) {
    chartData[chartData.length - 1].forecastWt = chartData[chartData.length - 1].imputedWt;
    for (const pt of forecast.points) {
      chartData.push({
        day: pt.day,
        observedWt: null,
        imputedWt: null,
        forecastWt: Number(pt.waterTable.toFixed(4)),
        isMissing: false,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Grafik Kepatuhan Muka Air Tanah & Proyeksi 4 Langkah (h = 4)
            </h2>
            <p className="text-sm text-slate-600">
              Membandingkan data pengamatan asli, hasil imputasi, ambang regulasi −0,40 m (PP No.
              57/2016), dan proyeksi regresi linier.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="forecast-window" className="text-xs font-medium text-slate-600">
              Jendela Regresi (N):
            </label>
            <select
              id="forecast-window"
              value={forecastWindow}
              onChange={(e) => onChangeForecastWindow(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              <option value={7}>7 hari terakhir</option>
              <option value={14}>14 hari terakhir</option>
              <option value={30}>30 hari terakhir</option>
            </select>
          </div>
        </div>

        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{ value: 'Hari ke-', position: 'insideBottomRight', offset: -4, fontSize: 11 }}
              />
              <YAxis
                domain={[-1.2, -0.3]}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(v: number) => `${v.toFixed(1)} m`}
              />
              <Tooltip
                formatter={(value: number | string, name: string) => [
                  typeof value === 'number' ? `${value.toFixed(4)} m` : value,
                  name,
                ]}
                labelFormatter={(label) => `Hari ke-${label}`}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                y={WATER_TABLE_THRESHOLD}
                stroke="#e11d48"
                strokeDasharray="6 4"
                strokeWidth={2}
                label={{
                  value: 'Ambang Kritis −0,40 m (PP 57/2016)',
                  position: 'insideTopRight',
                  fill: '#be123c',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Line
                type="monotone"
                dataKey="imputedWt"
                name="Muka Air (Terimputasi)"
                stroke="#0284c7"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload?.isMissing && cx !== undefined && cy !== undefined) {
                    return (
                      <circle
                        key={`missing-${payload.day}`}
                        cx={cx}
                        cy={cy}
                        r={4.5}
                        fill="#f59e0b"
                        stroke="#78350f"
                        strokeWidth={1.5}
                      />
                    );
                  }
                  return <g key={`ok-${payload?.day ?? Math.random()}`} />;
                }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="observedWt"
                name="Data Asli Sensor"
                stroke="#0f172a"
                strokeWidth={1.5}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecastWt"
                name="Proyeksi (h=4)"
                stroke="#7c3aed"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={{ r: 4, fill: '#7c3aed' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <TrendingDown className="h-4 w-4 text-violet-600" />
              <span>Proyeksi Muka Air Tanah 4 Hari ke Depan (W4)</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Menggunakan <strong>Regresi Linier Sederhana</strong> pada {forecastWindow} hari
              terakhir (slope:{' '}
              <span className="font-mono font-semibold">
                {forecast.slope >= 0 ? '+' : ''}
                {forecast.slope.toFixed(5)} m/hari
              </span>
              , R² = <span className="font-mono font-semibold">{forecast.rSquared.toFixed(3)}</span>
              ). Metode ini dipilih karena transparan, menangkap kecenderungan laju pengeringan
              atau pemulihan muka air jangka pendek secara langsung tanpa parameter kompleks.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {forecast.points.map((pt) => {
              const rule = getRiskRule(pt.riskLevel);
              return (
                <div
                  key={pt.day}
                  className="rounded-lg border border-slate-200 bg-white p-2.5 text-center"
                >
                  <p className="text-[11px] font-medium text-slate-500">Hari ke-{pt.day}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                    {pt.waterTable.toFixed(3)} m
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${rule.badgeClass}`}
                  >
                    {pt.riskLevel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <AlertOctagon className="h-5 w-5 text-rose-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Periode Pelanggaran Ambang Muka Air (&lt; −0,40 m)
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Rekapitulasi rentang hari berturut-turut ketika muka air tanah berada di bawah baku mutu
          kerusakan gambut (−0,40 m).
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="px-3 py-2.5">Periode</th>
                <th className="px-3 py-2.5">Rentang Hari</th>
                <th className="px-3 py-2.5">Durasi</th>
                <th className="px-3 py-2.5">WT Terdalam</th>
                <th className="px-3 py-2.5">Rata-rata WT</th>
                <th className="px-3 py-2.5">Rata-rata SM</th>
                <th className="px-3 py-2.5">Risiko Puncak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.periods.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                    Tidak ada periode pelanggaran ambang −0,40 m pada dataset ini.
                  </td>
                </tr>
              ) : (
                summary.periods.map((period) => {
                  const rule = getRiskRule(period.peakRisk);
                  return (
                    <tr key={period.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-medium text-slate-900">#{period.id}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700">
                        Hari {period.startDay} – {period.endDay}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-slate-900">
                        {period.durationDays} hari
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-rose-700">
                        {period.minWaterTable.toFixed(4)} m
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700">
                        {period.avgWaterTable.toFixed(4)} m
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700">
                        {period.avgSoilMoisture.toFixed(2)}%
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${rule.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${rule.dotClass}`} />
                          {period.peakRisk}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Ringkasan Laporan & Aturan Klasifikasi Risiko Transparan (W5)
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Selama <strong>{summary.totalDays} hari</strong> pemantauan, muka air tanah berada di
          bawah ambang −0,40 m selama <strong>{summary.violationDays} hari</strong> (
          <strong>{summary.violationPercentage.toFixed(1)}%</strong>), dengan rata-rata kedalaman{' '}
          <span className="font-mono font-semibold">{summary.avgWaterTable.toFixed(3)} m</span>.
          Pengelola konsesi wajib memprioritaskan pembasahan pada periode risiko Tinggi dan Ekstrem.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {RISK_RULES.map((rule) => (
            <div key={rule.level} className={`rounded-lg border p-4 ${rule.borderClass} bg-white`}>
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${rule.badgeClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${rule.dotClass}`} />
                  Kelas {rule.level}
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-slate-800">
                <span className="text-slate-500">Aturan:</span> {rule.condition}
              </p>
              <p className="mt-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Rekomendasi:</span>{' '}
                {rule.recommendation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
