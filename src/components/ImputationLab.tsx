import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, RefreshCw, Table } from 'lucide-react';
import {
  ImputationMethod,
  ImputedPeatRow,
  RawPeatRow,
  VariableKey,
} from '../types/peat';
import { evaluateImputationMethods } from '../lib/evaluation';
import { IMPUTATION_METHOD_LABELS } from '../lib/imputation';
import { classifyRisk, getRiskRule, WATER_TABLE_THRESHOLD } from '../lib/riskCompliance';

interface ImputationLabProps {
  rawRows: RawPeatRow[];
  imputedRows: ImputedPeatRow[];
  selectedMethod: ImputationMethod;
  onSelectMethod: (method: ImputationMethod) => void;
}

const VARIABLE_META: Record<
  VariableKey,
  { label: string; unit: string; decimals: number }
> = {
  waterTable: { label: 'Muka Air Tanah (WT)', unit: 'm', decimals: 4 },
  soilMoisture: { label: 'Kelembapan Tanah (SM)', unit: '%', decimals: 2 },
  temperature: { label: 'Suhu Permukaan (Temp)', unit: '°C', decimals: 1 },
  rainfall: { label: 'Curah Hujan (Rf)', unit: 'mm', decimals: 4 },
};

type TableFilter = 'all' | 'missing' | 'violation';

export const ImputationLab: React.FC<ImputationLabProps> = ({
  rawRows,
  imputedRows,
  selectedMethod,
  onSelectMethod,
}) => {
  const [selectedVar, setSelectedVar] = useState<VariableKey>('waterTable');
  const [evalSeed, setEvalSeed] = useState<number>(20261216);
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');

  const meta = VARIABLE_META[selectedVar];

  const evaluation = useMemo(
    () => evaluateImputationMethods(rawRows, selectedVar, evalSeed, 0.1),
    [rawRows, selectedVar, evalSeed]
  );

  const chartData = useMemo(
    () =>
      imputedRows.map((row) => ({
        day: row.day,
        observed: row.raw[selectedVar],
        imputed: row[selectedVar],
        isMissing: row.missingFlags[selectedVar],
      })),
    [imputedRows, selectedVar]
  );

  const filteredRows = useMemo(() => {
    if (tableFilter === 'missing') {
      return imputedRows.filter(
        (r) =>
          r.missingFlags.waterTable ||
          r.missingFlags.soilMoisture ||
          r.missingFlags.temperature ||
          r.missingFlags.rainfall
      );
    }
    if (tableFilter === 'violation') {
      return imputedRows.filter((r) => r.waterTable < WATER_TABLE_THRESHOLD);
    }
    return imputedRows;
  }, [imputedRows, tableFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Visualisasi Data Asli vs Hasil Imputasi (W1 & W2)
            </h2>
            <p className="text-sm text-slate-600">
              Titik berwarna jingga menandakan data sensor yang hilang dan diisi dengan metode{' '}
              <strong>{IMPUTATION_METHOD_LABELS[selectedMethod]}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(VARIABLE_META) as VariableKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedVar(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedVar === key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {VARIABLE_META[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                domain={['auto', 'auto']}
              />
              <Tooltip
                formatter={(value: number | string, name: string) => [
                  typeof value === 'number'
                    ? `${value.toFixed(meta.decimals)} ${meta.unit}`
                    : value,
                  name,
                ]}
                labelFormatter={(label) => `Hari ke-${label}`}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="imputed"
                name={`Hasil Imputasi (${IMPUTATION_METHOD_LABELS[selectedMethod]})`}
                stroke="#0284c7"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload?.isMissing && cx !== undefined && cy !== undefined) {
                    return (
                      <circle
                        key={`miss-${payload.day}`}
                        cx={cx}
                        cy={cy}
                        r={5}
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
                dataKey="observed"
                name="Data Asli Sensor"
                stroke="#0f172a"
                strokeWidth={1.5}
                dot={false}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Evaluasi Imputasi — Masking Acak 10% Data (W3)
            </h2>
            <p className="text-sm text-slate-600">
              Menyembunyikan secara acak 10% ({evaluation.metrics[0]?.sampleCount ?? 0} titik) nilai{' '}
              <strong>{meta.label}</strong> yang diketahui, lalu menghitung galat RMSE dan MAPE.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEvalSeed((s) => s + 17)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Acak Ulang Sampel 10%
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="px-3 py-2.5">Metode Imputasi</th>
                <th className="px-3 py-2.5">RMSE ({meta.unit})</th>
                <th className="px-3 py-2.5">MAPE (%)</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {evaluation.metrics.map((m) => {
                const isBest = m.method === evaluation.bestMethod;
                const isActive = m.method === selectedMethod;
                return (
                  <tr key={m.method} className={isBest ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}>
                    <td className="px-3 py-2.5 font-medium text-slate-900">{m.label}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">{m.rmse.toFixed(5)}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-800">
                      {m.mape !== null ? `${m.mape.toFixed(2)}%` : 'N/A (banyak nol)'}
                    </td>
                    <td className="px-3 py-2.5">
                      {isBest ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <Award className="h-3.5 w-3.5" />
                          Terbaik (RMSE terendah)
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Pembanding</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectMethod(m.method)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                          isActive
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isActive ? 'Dipakai' : 'Gunakan'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Table className="h-5 w-5 text-slate-700" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Tabel Pengamatan Harian & Penandaan Data Hilang (W1)
              </h2>
              <p className="text-xs text-slate-500">
                Menampilkan {filteredRows.length} dari {imputedRows.length} baris pengamatan.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua Baris' },
                { id: 'missing', label: 'Hanya Data Hilang' },
                { id: 'violation', label: 'Hanya Pelanggaran (< −0,4 m)' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTableFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tableFilter === f.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 max-h-96 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-[11px] font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-3 py-2">Hari</th>
                <th className="px-3 py-2">Muka Air (m)</th>
                <th className="px-3 py-2">Kelembapan (%)</th>
                <th className="px-3 py-2">Suhu (°C)</th>
                <th className="px-3 py-2">Curah Hujan (mm)</th>
                <th className="px-3 py-2">Kepatuhan (−0,4 m)</th>
                <th className="px-3 py-2">Risiko</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => {
                const isCompliant = row.waterTable >= WATER_TABLE_THRESHOLD;
                const risk = classifyRisk(row.waterTable, row.soilMoisture, row.rainfall);
                const rule = getRiskRule(risk);

                const renderCell = (val: number, decimals: number, isMissing: boolean) => (
                  <span
                    className={`font-mono ${
                      isMissing
                        ? 'rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900'
                        : 'text-slate-800'
                    }`}
                    title={isMissing ? 'Nilai asli hilang (diimputasi)' : 'Nilai asli sensor'}
                  >
                    {isMissing ? `HILANG → ${val.toFixed(decimals)}` : val.toFixed(decimals)}
                  </span>
                );

                return (
                  <tr key={row.day} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">{row.day}</td>
                    <td className="px-3 py-2">
                      {renderCell(row.waterTable, 4, row.missingFlags.waterTable)}
                    </td>
                    <td className="px-3 py-2">
                      {renderCell(row.soilMoisture, 2, row.missingFlags.soilMoisture)}
                    </td>
                    <td className="px-3 py-2">
                      {renderCell(row.temperature, 1, row.missingFlags.temperature)}
                    </td>
                    <td className="px-3 py-2">
                      {renderCell(row.rainfall, 4, row.missingFlags.rainfall)}
                    </td>
                    <td className="px-3 py-2">
                      {isCompliant ? (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                          Patuh
                        </span>
                      ) : (
                        <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-800">
                          Melanggar
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${rule.badgeClass}`}
                      >
                        {risk}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
