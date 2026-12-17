import { ImputationMethod, ImputedPeatRow, RawPeatRow, VariableKey } from '../types/peat';

export const IMPUTATION_METHOD_LABELS: Record<ImputationMethod, string> = {
  linear: 'Interpolasi Linier',
  spline: 'Natural Cubic Spline',
  movingAverage: 'Rata-rata Bergerak (k=5)',
};

function findNearestValid(values: (number | null)[], index: number): number {
  for (let offset = 1; offset < values.length; offset += 1) {
    if (index - offset >= 0 && values[index - offset] !== null) {
      return values[index - offset] as number;
    }
    if (index + offset < values.length && values[index + offset] !== null) {
      return values[index + offset] as number;
    }
  }
  return 0;
}

export function imputeLinear(values: (number | null)[]): number[] {
  const n = values.length;
  const result = new Array<number>(n);

  for (let i = 0; i < n; i += 1) {
    if (values[i] !== null) {
      result[i] = values[i] as number;
      continue;
    }

    let left = i - 1;
    while (left >= 0 && values[left] === null) left -= 1;

    let right = i + 1;
    while (right < n && values[right] === null) right += 1;

    if (left >= 0 && right < n) {
      const vLeft = values[left] as number;
      const vRight = values[right] as number;
      const ratio = (i - left) / (right - left);
      result[i] = vLeft + ratio * (vRight - vLeft);
    } else if (left >= 0) {
      result[i] = values[left] as number;
    } else if (right < n) {
      result[i] = values[right] as number;
    } else {
      result[i] = 0;
    }
  }

  return result;
}

export function imputeCubicSpline(values: (number | null)[]): number[] {
  const knownIndices: number[] = [];
  const knownValues: number[] = [];

  for (let i = 0; i < values.length; i += 1) {
    if (values[i] !== null) {
      knownIndices.push(i);
      knownValues.push(values[i] as number);
    }
  }

  const m = knownIndices.length;
  if (m < 3) {
    return imputeLinear(values);
  }

  const h = new Array<number>(m - 1);
  for (let i = 0; i < m - 1; i += 1) {
    h[i] = knownIndices[i + 1] - knownIndices[i];
  }

  const alpha = new Array<number>(m).fill(0);
  for (let i = 1; i < m - 1; i += 1) {
    alpha[i] =
      (3 / h[i]) * (knownValues[i + 1] - knownValues[i]) -
      (3 / h[i - 1]) * (knownValues[i] - knownValues[i - 1]);
  }

  const l = new Array<number>(m).fill(1);
  const mu = new Array<number>(m).fill(0);
  const z = new Array<number>(m).fill(0);

  for (let i = 1; i < m - 1; i += 1) {
    l[i] = 2 * (knownIndices[i + 1] - knownIndices[i - 1]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
  }

  const c = new Array<number>(m).fill(0);
  const b = new Array<number>(m - 1).fill(0);
  const d = new Array<number>(m - 1).fill(0);

  for (let j = m - 2; j >= 0; j -= 1) {
    c[j] = z[j] - mu[j] * c[j + 1];
    b[j] = (knownValues[j + 1] - knownValues[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }

  const result = new Array<number>(values.length);
  let seg = 0;

  for (let i = 0; i < values.length; i += 1) {
    if (values[i] !== null) {
      result[i] = values[i] as number;
      continue;
    }

    if (i < knownIndices[0]) {
      result[i] = knownValues[0];
      continue;
    }
    if (i > knownIndices[m - 1]) {
      result[i] = knownValues[m - 1];
      continue;
    }

    while (seg < m - 2 && i > knownIndices[seg + 1]) {
      seg += 1;
    }
    const dx = i - knownIndices[seg];
    result[i] = knownValues[seg] + b[seg] * dx + c[seg] * dx * dx + d[seg] * dx * dx * dx;
  }

  return result;
}

export function imputeMovingAverage(values: (number | null)[], halfWindow = 2): number[] {
  const n = values.length;
  const result = new Array<number>(n);

  for (let i = 0; i < n; i += 1) {
    if (values[i] !== null) {
      result[i] = values[i] as number;
      continue;
    }

    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - halfWindow); j <= Math.min(n - 1, i + halfWindow); j += 1) {
      if (values[j] !== null) {
        sum += values[j] as number;
        count += 1;
      }
    }

    result[i] = count > 0 ? sum / count : findNearestValid(values, i);
  }

  return result;
}

export function imputeSeries(values: (number | null)[], method: ImputationMethod): number[] {
  switch (method) {
    case 'linear':
      return imputeLinear(values);
    case 'spline':
      return imputeCubicSpline(values);
    case 'movingAverage':
      return imputeMovingAverage(values, 2);
  }
}

export function applyImputationToDataset(
  rows: RawPeatRow[],
  method: ImputationMethod
): ImputedPeatRow[] {
  const tempImputed = imputeSeries(
    rows.map((r) => r.temperature),
    method
  );
  const wtImputed = imputeSeries(
    rows.map((r) => r.waterTable),
    method
  );
  const smImputed = imputeSeries(
    rows.map((r) => r.soilMoisture),
    method
  );
  const rfImputed = imputeSeries(
    rows.map((r) => r.rainfall),
    method
  ).map((v) => Math.max(0, v));

  return rows.map((raw, idx) => {
    const missingFlags: Record<VariableKey, boolean> = {
      temperature: raw.temperature === null,
      waterTable: raw.waterTable === null,
      soilMoisture: raw.soilMoisture === null,
      rainfall: raw.rainfall === null,
    };

    return {
      day: raw.day,
      temperature: tempImputed[idx],
      waterTable: wtImputed[idx],
      soilMoisture: Math.min(100, Math.max(0, smImputed[idx])),
      rainfall: rfImputed[idx],
      missingFlags,
      raw,
    };
  });
}
