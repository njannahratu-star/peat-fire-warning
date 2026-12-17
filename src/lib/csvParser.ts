import { RawPeatRow } from '../types/peat';

function parseLocalizedNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^"|"$/g, '').trim();
  if (cleaned === '' || cleaned.toLowerCase() === 'na' || cleaned.toLowerCase() === 'null') {
    return null;
  }
  const normalized = cleaned.replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function parsePeatCsv(csvText: string): RawPeatRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('File CSV kosong atau tidak memiliki baris data.');
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const findCol = (keywords: string[], fallback: number): number => {
    const idx = headers.findIndex((h) => keywords.some((k) => h.includes(k)));
    return idx >= 0 ? idx : fallback;
  };

  const dayIdx = findCol(['day', 'hari'], 0);
  const tempIdx = findCol(['temp', 'suhu'], 1);
  const wtIdx = findCol(['water', 'muka air', 'wt'], 2);
  const smIdx = findCol(['soil', 'kelembapan', 'sm'], 3);
  const rfIdx = findCol(['rain', 'hujan', 'rf'], 4);

  const rows: RawPeatRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const dayVal = parseLocalizedNumber(cols[dayIdx]);
    rows.push({
      day: dayVal !== null ? Math.round(dayVal) : i,
      temperature: parseLocalizedNumber(cols[tempIdx]),
      waterTable: parseLocalizedNumber(cols[wtIdx]),
      soilMoisture: parseLocalizedNumber(cols[smIdx]),
      rainfall: parseLocalizedNumber(cols[rfIdx]),
    });
  }

  return rows;
}
