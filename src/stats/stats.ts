import { gameById, type GameId, type PositionDef } from '../rules/games';
import type { DrawRecord } from '../engine/draw';

/** The numbers the statistics of a game analyse: one pool zone, or the digit positions. */
export interface StatsShape {
  gameId: GameId;
  zone: { key: string; label: string; min: number; max: number } | null;
  positions: PositionDef[];
}

export function statsShape(gameId: GameId): StatsShape {
  const def = gameById(gameId);
  if (def.family === 'digits') {
    // 7星彩: the six ordinary positions; the special position is analysed separately in the distribution.
    const positions = gameId === 'qxc' ? def.positions.slice(0, 6) : def.positions;
    return { gameId, zone: null, positions };
  }
  const z = def.zones[0];
  return { gameId, zone: { key: z.key, label: z.label, min: z.min, max: z.max }, positions: [] };
}

/** Numbers of one draw in the analysed range. */
function numbersOf(shape: StatsShape, d: DrawRecord): number[] {
  return shape.zone ? (d.zones[shape.zone.key] ?? []) : shape.positions.map((_, i) => d.digits[i]).filter((n) => n !== undefined);
}

export interface OmissionRow {
  number: number;
  /** Draws since the number last appeared; equals the number of draws if it never appeared. */
  current: number;
  max: number;
}

/** Current and maximum omission of every number, over the draws given in ascending order. */
export function omissionStats(shape: StatsShape, draws: DrawRecord[]): OmissionRow[] {
  if (draws.length === 0) return [];
  const range = shape.zone ?? { min: 0, max: 9 };
  const lastSeen = new Map<number, number>();
  const max = new Map<number, number>();
  draws.forEach((d, i) => {
    const nums = numbersOf(shape, d);
    for (let n = range.min; n <= range.max; n++) {
      if (nums.includes(n)) lastSeen.set(n, i);
      else max.set(n, Math.max(max.get(n) ?? 0, i - (lastSeen.get(n) ?? -1)));
    }
  });
  const rows: OmissionRow[] = [];
  for (let n = range.min; n <= range.max; n++) {
    const current = draws.length - 1 - (lastSeen.get(n) ?? -1);
    rows.push({ number: n, current, max: Math.max(max.get(n) ?? 0, current) });
  }
  return rows;
}

export interface CountRow {
  number: number;
  count: number;
}

/** Appearance count of every number over the most recent `n` draws. */
export function hotCold(shape: StatsShape, draws: DrawRecord[], n: number): CountRow[] {
  const range = shape.zone ?? { min: 0, max: 9 };
  const recent = draws.slice(-n);
  const rows: CountRow[] = [];
  for (let v = range.min; v <= range.max; v++) {
    rows.push({ number: v, count: recent.filter((d) => numbersOf(shape, d).includes(v)).length });
  }
  return rows;
}

export interface HistogramRow {
  label: string;
  draws: number;
}

/** Distribution of the count of odd numbers per draw. */
export function oddEvenStats(shape: StatsShape, draws: DrawRecord[]): HistogramRow[] {
  const rows = draws.map((d) => {
    const nums = numbersOf(shape, d);
    return { odd: nums.filter((n) => n % 2 === 1).length, total: nums.length };
  });
  const counts = new Map<string, number>();
  for (const r of rows) {
    const label = `${r.odd} 奇 ${r.total - r.odd} 偶`;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()].sort((x, y) => Number(x[0]) - Number(y[0])).map(([label, draws]) => ({ label, draws }));
}

/** Distribution of the sum of the analysed numbers per draw. */
export function sumStats(shape: StatsShape, draws: DrawRecord[]): HistogramRow[] {
  return histogram(draws.map((d) => numbersOf(shape, d).reduce((a, b) => a + b, 0)), (v) => String(v));
}

function histogram(values: number[], label: (v: number) => string): HistogramRow[] {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([v, c]) => ({ label: label(v), draws: c }));
}

export interface PositionDistribution {
  position: string;
  counts: CountRow[];
}

/** Appearance count of each digit per position (digit games), or of each number (pool games). */
export function distributionStats(shape: StatsShape, draws: DrawRecord[]): PositionDistribution[] {
  if (shape.zone) return [{ position: shape.zone.label, counts: hotCold(shape, draws, draws.length) }];
  const def = gameById(shape.gameId);
  return shape.positions.map((_, i) => {
    const p = def.positions[i];
    const counts: CountRow[] = [];
    for (let v = p.min; v <= p.max; v++) counts.push({ number: v, count: draws.filter((d) => d.digits[i] === v).length });
    return { position: p.label, counts };
  });
}
