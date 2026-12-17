export type VariableKey = 'waterTable' | 'soilMoisture' | 'temperature' | 'rainfall';

export type ImputationMethod = 'linear' | 'spline' | 'movingAverage';

export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi' | 'Ekstrem';

export interface RawPeatRow {
  day: number;
  temperature: number | null;
  waterTable: number | null;
  soilMoisture: number | null;
  rainfall: number | null;
}

export interface ImputedPeatRow {
  day: number;
  temperature: number;
  waterTable: number;
  soilMoisture: number;
  rainfall: number;
  missingFlags: Record<VariableKey, boolean>;
  raw: RawPeatRow;
}

export interface EvaluationMetric {
  method: ImputationMethod;
  label: string;
  rmse: number;
  mape: number | null;
  sampleCount: number;
}

export interface ForecastPoint {
  day: number;
  waterTable: number;
  riskLevel: RiskLevel;
  isCompliant: boolean;
}

export interface ViolationPeriod {
  id: number;
  startDay: number;
  endDay: number;
  durationDays: number;
  minWaterTable: number;
  avgWaterTable: number;
  avgSoilMoisture: number;
  peakRisk: RiskLevel;
}

export interface ComplianceSummary {
  totalDays: number;
  compliantDays: number;
  violationDays: number;
  violationPercentage: number;
  compliancePercentage: number;
  minWaterTable: number;
  minWaterTableDay: number;
  avgWaterTable: number;
  missingCounts: Record<VariableKey, number>;
  periods: ViolationPeriod[];
}
