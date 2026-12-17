import { EvaluationMetric, ImputationMethod, RawPeatRow, VariableKey } from '../types/peat';
import { IMPUTATION_METHOD_LABELS, imputeSeries } from './imputation';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function evaluateImputationMethods(
  rows: RawPeatRow[],
  variable: VariableKey,
  seed = 20261216,
  maskFraction = 0.1
): {
  metrics: EvaluationMetric[];
  bestMethod: ImputationMethod;
  maskedIndices: number[];
} {
  const original = rows.map((r) => r[variable]);
  const validIndices: number[] = [];
  for (let i = 0; i < original.length; i += 1) {
    if (original[i] !== null) {
      validIndices.push(i);
    }
  }

  const targetCount = Math.max(1, Math.round(validIndices.length * maskFraction));
  const rng = mulberry32(seed);
  const shuffled = [...validIndices];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const maskedIndices = shuffled.slice(0, targetCount).sort((a, b) => a - b);
  const maskedSeries = [...original];
  for (const idx of maskedIndices) {
    maskedSeries[idx] = null;
  }

  const methods: ImputationMethod[] = ['linear', 'spline', 'movingAverage'];
  const metrics: EvaluationMetric[] = methods.map((method) => {
    let predicted = imputeSeries(maskedSeries, method);
    if (variable === 'rainfall') {
      predicted = predicted.map((v) => Math.max(0, v));
    }

    let sqErrorSum = 0;
    let absPctSum = 0;
    let nonZeroCount = 0;

    for (const idx of maskedIndices) {
      const actual = original[idx] as number;
      const pred = predicted[idx];
      const diff = actual - pred;
      sqErrorSum += diff * diff;

      if (Math.abs(actual) > 1e-6) {
        absPctSum += Math.abs(diff / actual) * 100;
        nonZeroCount += 1;
      }
    }

    const rmse = Math.sqrt(sqErrorSum / maskedIndices.length);
    const mape = nonZeroCount > 0 ? absPctSum / nonZeroCount : null;

    return {
      method,
      label: IMPUTATION_METHOD_LABELS[method],
      rmse,
      mape,
      sampleCount: maskedIndices.length,
    };
  });

  const sorted = [...metrics].sort((a, b) => a.rmse - b.rmse);
  return {
    metrics,
    bestMethod: sorted[0].method,
    maskedIndices,
  };
}
