import { ForecastPoint, ImputedPeatRow } from '../types/peat';
import { classifyRisk, WATER_TABLE_THRESHOLD } from './riskCompliance';

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  points: ForecastPoint[];
}

export function forecastWaterTableLinear(
  rows: ImputedPeatRow[],
  horizon = 4,
  windowSize = 14
): LinearRegressionResult {
  const n = Math.min(windowSize, rows.length);
  const slice = rows.slice(rows.length - n);

  const xs = slice.map((_, idx) => idx);
  const ys = slice.map((r) => r.waterTable);

  const meanX = xs.reduce((acc, v) => acc + v, 0) / n;
  const meanY = ys.reduce((acc, v) => acc + v, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    num += dx * (ys[i] - meanY);
    den += dx * dx;
  }

  const slope = den > 0 ? num / den : 0;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i += 1) {
    const pred = intercept + slope * xs[i];
    ssRes += (ys[i] - pred) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
  }
  const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 1;

  const lastRow = rows[rows.length - 1];
  const points: ForecastPoint[] = [];

  for (let step = 1; step <= horizon; step += 1) {
    const xFuture = n - 1 + step;
    const projectedWt = intercept + slope * xFuture;
    const riskLevel = classifyRisk(projectedWt, lastRow.soilMoisture, lastRow.rainfall);
    points.push({
      day: lastRow.day + step,
      waterTable: projectedWt,
      riskLevel,
      isCompliant: projectedWt >= WATER_TABLE_THRESHOLD,
    });
  }

  return {
    slope,
    intercept,
    rSquared,
    points,
  };
}
