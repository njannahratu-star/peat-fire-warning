import React from 'react';
import { AlertTriangle, CheckCircle2, Droplets, ShieldAlert } from 'lucide-react';
import { ComplianceSummary, ForecastPoint, ImputedPeatRow } from '../types/peat';
import { classifyRisk, getRiskRule, WATER_TABLE_THRESHOLD } from '../lib/riskCompliance';

interface ComplianceOverviewProps {
  summary: ComplianceSummary;
  latestRow: ImputedPeatRow | undefined;
  forecastPoints: ForecastPoint[];
}

export const ComplianceOverview: React.FC<ComplianceOverviewProps> = ({
  summary,
  latestRow,
  forecastPoints,
}) => {
  const latestRisk = latestRow
    ? classifyRisk(latestRow.waterTable, latestRow.soilMoisture, latestRow.rainfall)
    : 'Rendah';
  const latestRule = getRiskRule(latestRisk);

  const longestPeriod = summary.periods.reduce(
    (max, p) => (p.durationDays > max ? p.durationDays : max),
    0
  );

  const totalMissing =
    summary.missingCounts.waterTable +
    summary.missingCounts.soilMoisture +
    summary.missingCounts.temperature +
    summary.missingCounts.rainfall;

  const forecastViolationCount = forecastPoints.filter((p) => !p.isCompliant).length;

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Hari di Bawah Ambang (−0,4 m)
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-rose-600">
              {summary.violationPercentage.toFixed(1)}%
            </p>
          </div>
          <span className="rounded-lg bg-rose-50 p-2.5 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
          <div
            className="h-full bg-rose-500 transition-all duration-300"
            style={{ width: `${Math.min(100, summary.violationPercentage)}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-600">
          <span className="font-semibold text-rose-700">{summary.violationDays} hari</span> melanggar
          vs <span className="font-semibold text-emerald-700">{summary.compliantDays} hari</span>{' '}
          patuh (dari {summary.totalDays} hari).
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Periode Pelanggaran
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-slate-900">
              {summary.periods.length}{' '}
              <span className="font-sans text-base font-medium text-slate-500">episode</span>
            </p>
          </div>
          <span className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
            <Droplets className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          Durasi terpanjang:{' '}
          <span className="font-semibold text-slate-900">{longestPeriod} hari berturut-turut</span>
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Muka air terdalam:{' '}
          <span className="font-mono font-semibold text-rose-700">
            {summary.minWaterTable.toFixed(3)} m
          </span>{' '}
          (Hari ke-{summary.minWaterTableDay})
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Status Terakhir & Proyeksi 4H
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${latestRule.badgeClass}`}
              >
                <span className={`h-2 w-2 rounded-full ${latestRule.dotClass}`} />
                {latestRisk}
              </span>
            </div>
          </div>
          <span className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
            <ShieldAlert className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          Hari ke-{latestRow?.day ?? '-'}: WT{' '}
          <span className="font-mono font-semibold text-slate-900">
            {latestRow ? `${latestRow.waterTable.toFixed(3)} m` : '-'}
          </span>{' '}
          (Ambang {WATER_TABLE_THRESHOLD.toFixed(1)} m)
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Proyeksi h=4:{' '}
          <span className="font-semibold text-slate-900">
            {forecastViolationCount} dari {forecastPoints.length} hari
          </span>{' '}
          di bawah ambang
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Integritas Data Sensor
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-emerald-700">
              {totalMissing}{' '}
              <span className="font-sans text-base font-medium text-slate-500">titik hilang</span>
            </p>
          </div>
          <span className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          WT: <span className="font-mono font-semibold">{summary.missingCounts.waterTable}</span> ·
          SM: <span className="font-mono font-semibold">{summary.missingCounts.soilMoisture}</span>{' '}
          · Temp:{' '}
          <span className="font-mono font-semibold">{summary.missingCounts.temperature}</span> · Rf:{' '}
          <span className="font-mono font-semibold">{summary.missingCounts.rainfall}</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">Semua kekosongan telah diimputasi otomatis.</p>
      </div>
    </section>
  );
};
