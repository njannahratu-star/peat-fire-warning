import {
  ComplianceSummary,
  ImputedPeatRow,
  RawPeatRow,
  RiskLevel,
  VariableKey,
  ViolationPeriod,
} from '../types/peat';

export const WATER_TABLE_THRESHOLD = -0.4;

export interface RiskRuleDefinition {
  level: RiskLevel;
  condition: string;
  recommendation: string;
  badgeClass: string;
  dotClass: string;
  borderClass: string;
}

export const RISK_RULES: RiskRuleDefinition[] = [
  {
    level: 'Rendah',
    condition: 'WT ≥ −0,40 m (Memenuhi baku mutu PP No. 57 Tahun 2016)',
    recommendation:
      'Pertahankan operasi sekat kanal eksisting dan lakukan patroli pemantauan rutin mingguan.',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dotClass: 'bg-emerald-500',
    borderClass: 'border-emerald-200',
  },
  {
    level: 'Sedang',
    condition: '−0,70 m ≤ WT < −0,40 m dengan SM ≥ 50% atau curah hujan > 0 mm',
    recommendation:
      'Periksa dan tutup rapat sekat kanal untuk menahan penurunan muka air serta tingkatkan pencatatan harian.',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
    borderClass: 'border-amber-200',
  },
  {
    level: 'Tinggi',
    condition:
      '−0,90 m ≤ WT < −0,70 m, atau (−0,70 m ≤ WT < −0,40 m saat SM < 50% dan hujan = 0 mm)',
    recommendation:
      'Aktifkan patroli harian di blok konsesi, siagakan pompa/sumur bor, dan terapkan larangan pembakaran penuh.',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    dotClass: 'bg-orange-500',
    borderClass: 'border-orange-200',
  },
  {
    level: 'Ekstrem',
    condition: 'WT < −0,90 m, atau (WT < −0,70 m dengan SM < 45% dan hujan = 0 mm)',
    recommendation:
      'Tetapkan status siaga darurat kebakaran gambut, lakukan pembasahan aktif (rewetting), dan koordinasi dengan BPBD/Manggala Agni.',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    dotClass: 'bg-rose-600',
    borderClass: 'border-rose-200',
  },
];

const RISK_ORDER: Record<RiskLevel, number> = {
  Rendah: 0,
  Sedang: 1,
  Tinggi: 2,
  Ekstrem: 3,
};

export function classifyRisk(waterTable: number, soilMoisture: number, rainfall: number): RiskLevel {
  if (waterTable < -0.9 || (waterTable < -0.7 && soilMoisture < 45 && rainfall <= 0)) {
    return 'Ekstrem';
  }
  if (waterTable < -0.7 || (waterTable < WATER_TABLE_THRESHOLD && soilMoisture < 50 && rainfall <= 0)) {
    return 'Tinggi';
  }
  if (waterTable < WATER_TABLE_THRESHOLD) {
    return 'Sedang';
  }
  return 'Rendah';
}

export function getRiskRule(level: RiskLevel): RiskRuleDefinition {
  return RISK_RULES.find((r) => r.level === level) ?? RISK_RULES[0];
}

export function computeComplianceSummary(
  rawRows: RawPeatRow[],
  imputedRows: ImputedPeatRow[]
): ComplianceSummary {
  const missingCounts: Record<VariableKey, number> = {
    waterTable: 0,
    soilMoisture: 0,
    temperature: 0,
    rainfall: 0,
  };

  for (const r of rawRows) {
    if (r.waterTable === null) missingCounts.waterTable += 1;
    if (r.soilMoisture === null) missingCounts.soilMoisture += 1;
    if (r.temperature === null) missingCounts.temperature += 1;
    if (r.rainfall === null) missingCounts.rainfall += 1;
  }

  let compliantDays = 0;
  let violationDays = 0;
  let wtSum = 0;
  let minWt = Infinity;
  let minWtDay = imputedRows[0]?.day ?? 1;

  const periods: ViolationPeriod[] = [];
  let activePeriodRows: ImputedPeatRow[] = [];

  const finalizePeriod = () => {
    if (activePeriodRows.length === 0) return;
    let pMinWt = Infinity;
    let pWtSum = 0;
    let pSmSum = 0;
    let peakRisk: RiskLevel = 'Sedang';

    for (const row of activePeriodRows) {
      if (row.waterTable < pMinWt) pMinWt = row.waterTable;
      pWtSum += row.waterTable;
      pSmSum += row.soilMoisture;
      const rLevel = classifyRisk(row.waterTable, row.soilMoisture, row.rainfall);
      if (RISK_ORDER[rLevel] > RISK_ORDER[peakRisk]) {
        peakRisk = rLevel;
      }
    }

    periods.push({
      id: periods.length + 1,
      startDay: activePeriodRows[0].day,
      endDay: activePeriodRows[activePeriodRows.length - 1].day,
      durationDays: activePeriodRows.length,
      minWaterTable: pMinWt,
      avgWaterTable: pWtSum / activePeriodRows.length,
      avgSoilMoisture: pSmSum / activePeriodRows.length,
      peakRisk,
    });
    activePeriodRows = [];
  };

  for (const row of imputedRows) {
    wtSum += row.waterTable;
    if (row.waterTable < minWt) {
      minWt = row.waterTable;
      minWtDay = row.day;
    }

    if (row.waterTable >= WATER_TABLE_THRESHOLD) {
      compliantDays += 1;
      finalizePeriod();
    } else {
      violationDays += 1;
      activePeriodRows.push(row);
    }
  }
  finalizePeriod();

  const totalDays = imputedRows.length;
  return {
    totalDays,
    compliantDays,
    violationDays,
    violationPercentage: totalDays > 0 ? (violationDays / totalDays) * 100 : 0,
    compliancePercentage: totalDays > 0 ? (compliantDays / totalDays) * 100 : 0,
    minWaterTable: Number.isFinite(minWt) ? minWt : 0,
    minWaterTableDay: minWtDay,
    avgWaterTable: totalDays > 0 ? wtSum / totalDays : 0,
    missingCounts,
    periods,
  };
}
