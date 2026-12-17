import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ImputationMethod, RawPeatRow } from './types/peat';
import { parsePeatCsv } from './lib/csvParser';
import { applyImputationToDataset, IMPUTATION_METHOD_LABELS } from './lib/imputation';
import { evaluateImputationMethods } from './lib/evaluation';
import { forecastWaterTableLinear } from './lib/forecast';
import {
  classifyRisk,
  computeComplianceSummary,
  WATER_TABLE_THRESHOLD,
} from './lib/riskCompliance';
import { ComplianceOverview } from './components/ComplianceOverview';
import { ComplianceChartAndViolations } from './components/ComplianceChartAndViolations';
import { ImputationLab } from './components/ImputationLab';
import { MethodologyPage } from './components/MethodologyPage';

type ActiveTab = 'compliance' | 'imputation' | 'methodology';

export function App() {
  const [rawRows, setRawRows] = useState<RawPeatRow[]>([]);
  const [datasetName, setDatasetName] = useState<string>('Sabangau, Kalimantan Tengah (192 hari)');
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMethod, setSelectedMethod] = useState<ImputationMethod>('linear');
  const [forecastWindow, setForecastWindow] = useState<number>(14);
  const [activeTab, setActiveTab] = useState<ActiveTab>('compliance');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDefaultDataset = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/data/sabangau_peat_data.csv');
      if (!response.ok) {
        throw new Error(`Gagal memuat dataset default (HTTP ${response.status}).`);
      }
      const text = await response.text();
      const parsed = parsePeatCsv(text);
      setRawRows(parsed);
      setDatasetName(`Sabangau, Kalimantan Tengah (${parsed.length} hari)`);
      setIsCustomDataset(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat CSV.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDefaultDataset();
  }, []);

  const wtEvaluation = useMemo(() => {
    if (rawRows.length === 0) return null;
    return evaluateImputationMethods(rawRows, 'waterTable', 20261216, 0.1);
  }, [rawRows]);

  useEffect(() => {
    if (wtEvaluation) {
      setSelectedMethod(wtEvaluation.bestMethod);
    }
  }, [wtEvaluation]);

  const imputedRows = useMemo(() => {
    if (rawRows.length === 0) return [];
    return applyImputationToDataset(rawRows, selectedMethod);
  }, [rawRows, selectedMethod]);

  const summary = useMemo(() => {
    return computeComplianceSummary(rawRows, imputedRows);
  }, [rawRows, imputedRows]);

  const forecast = useMemo(() => {
    if (imputedRows.length === 0) {
      return { slope: 0, intercept: 0, rSquared: 0, points: [] };
    }
    return forecastWaterTableLinear(imputedRows, 4, forecastWindow);
  }, [imputedRows, forecastWindow]);

  const handleUploadCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parsePeatCsv(text);
      setRawRows(parsed);
      setDatasetName(`${file.name} (${parsed.length} hari)`);
      setIsCustomDataset(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Format CSV tidak valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportCsv = () => {
    if (imputedRows.length === 0) return;
    const header = [
      'day',
      'water_table_m',
      'water_table_imputed',
      'soil_moisture_pct',
      'temperature_c',
      'rainfall_mm',
      'compliant_pp57_2016',
      'risk_class',
    ].join(',');

    const lines = imputedRows.map((row) => {
      const isCompliant = row.waterTable >= WATER_TABLE_THRESHOLD;
      const risk = classifyRisk(row.waterTable, row.soilMoisture, row.rainfall);
      return [
        row.day,
        row.waterTable.toFixed(6),
        row.missingFlags.waterTable ? 'YES' : 'NO',
        row.soilMoisture.toFixed(4),
        row.temperature.toFixed(2),
        row.rainfall.toFixed(6),
        isCompliant ? 'PATUH' : 'MELANGGAR',
        risk,
      ].join(',');
    });

    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan_kepatuhan_gambut_${selectedMethod}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Konsep 6 · Pengelola Konsesi
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {datasetName}
                </span>
              </div>
              <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Pemantau Kepatuhan Muka Air Lahan Gambut
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm">
                Evaluasi kepatuhan terhadap ambang kritis −0,40 m (PP No. 57 Tahun 2016),
                imputasi sensor, dan proyeksi risiko kebakaran.
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                <span className="text-xs font-medium text-slate-600">Imputasi:</span>
                <select
                  aria-label="Pilih metode imputasi"
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value as ImputationMethod)}
                  className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
                >
                  {(Object.keys(IMPUTATION_METHOD_LABELS) as ImputationMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {IMPUTATION_METHOD_LABELS[m]}
                      {wtEvaluation?.bestMethod === m ? ' (Terbaik)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleUploadCsv}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Unggah CSV
              </button>

              {isCustomDataset && (
                <button
                  type="button"
                  onClick={() => void loadDefaultDataset()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Sabangau
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={imputedRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Ekspor CSV
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak
              </button>
            </div>
          </div>

          <nav className="no-print mt-4 flex gap-2 overflow-x-auto border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab('compliance')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'compliance'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Activity className="h-4 w-4" />
              Pemantau Kepatuhan & Pelanggaran
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('imputation')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'imputation'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Data, Imputasi & Evaluasi (W1–W3)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('methodology')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'methodology'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Metodologi & Keterbatasan (W6)
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
            <strong>Kesalahan:</strong> {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
            Memuat data pengamatan harian lahan gambut Sabangau...
          </div>
        ) : (
          <>
            <ComplianceOverview
              summary={summary}
              latestRow={imputedRows[imputedRows.length - 1]}
              forecastPoints={forecast.points}
            />

            {activeTab === 'compliance' && (
              <ComplianceChartAndViolations
                imputedRows={imputedRows}
                summary={summary}
                forecast={forecast}
                forecastWindow={forecastWindow}
                onChangeForecastWindow={setForecastWindow}
              />
            )}

            {activeTab === 'imputation' && (
              <ImputationLab
                rawRows={rawRows}
                imputedRows={imputedRows}
                selectedMethod={selectedMethod}
                onSelectMethod={setSelectedMethod}
              />
            )}

            {activeTab === 'methodology' && <MethodologyPage />}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        UAS Sistem Informasi Kehutanan · NIM H243600306 · Pemantau Kepatuhan Muka Air Gambut
        (Purwarupa Akademik, Bukan Alat Peringatan Resmi)
      </footer>
    </div>
  );
}

export default App;
