import { gameById, type GameId, type PositionDef, type Zone } from '../rules/games';

/** A draw result entered or imported by the user. */
export interface DrawRecord {
  id: string;
  gameId: GameId;
  period: string;
  /** YYYY-MM-DD, optional. */
  date?: string;
  /** Drawn numbers per pool zone. */
  zones: Record<string, number[]>;
  /** Drawn digits per position. */
  digits: number[];
}

export interface DrawZoneShape {
  key: string;
  label: string;
  count: number;
  min: number;
  max: number;
}

export interface DrawShape {
  gameId: GameId;
  zones: DrawZoneShape[];
  /** Positions drawn (digit games). */
  positions: PositionDef[];
}

/** Numbers a valid draw record of the game contains. */
export function drawShape(gameId: GameId): DrawShape {
  const def = gameById(gameId);
  if (def.family !== 'digits') {
    const zones = def.zones.map((z: Zone) => ({ key: z.key, label: z.label, count: z.pick ?? 20, min: z.min, max: z.max }));
    // 七乐彩 draws one special number besides the seven basic numbers.
    if (gameId === 'qlc') zones.push({ key: 'special', label: '特别号', count: 1, min: 1, max: 30 });
    return { gameId, zones, positions: [] };
  }
  return { gameId, zones: [], positions: def.positions };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Sorts a copy of the numbers of a pool zone ascending. */
export const sortNumbers = (nums: number[]) => [...nums].sort((a, b) => a - b);

/** Validates the numbers of one draw; returns human-readable errors. */
export function validateDrawNumbers(gameId: GameId, zones: Record<string, number[]>, digits: number[]): string[] {
  const shape = drawShape(gameId);
  const errors: string[] = [];
  for (const z of shape.zones) {
    const nums = zones[z.key] ?? [];
    if (nums.length !== z.count) errors.push(`${z.label}需要 ${z.count} 个号码，当前 ${nums.length} 个`);
    if (nums.some((n) => !Number.isInteger(n) || n < z.min || n > z.max)) errors.push(`${z.label}存在超出 ${z.min}–${z.max} 范围的号码`);
    if (new Set(nums).size !== nums.length) errors.push(`${z.label}存在重复号码`);
  }
  if (shape.positions.length) {
    if (digits.length !== shape.positions.length) errors.push(`需要 ${shape.positions.length} 位数字，当前 ${digits.length} 位`);
    if (digits.length !== shape.positions.length) return errors;
    shape.positions.forEach((p, i) => {
      const d = digits[i];
      if (!Number.isInteger(d) || d < p.min || d > p.max) errors.push(`${p.label}需要 ${p.min}–${p.max} 之间的数字`);
    });
  }
  return errors;
}

export const isValidDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime());

export const isValidPeriod = (s: string) => /^\d{5,7}$/.test(s);

/** One-line display of a draw's numbers, e.g. "01 05 12 18 23 31 + 09". */
export function drawText(rec: DrawRecord): string {
  const shape = drawShape(rec.gameId);
  if (shape.positions.length) return rec.digits.join(' ');
  return shape.zones
    .map((z) => sortNumbers(rec.zones[z.key] ?? []).map(pad2).join(' '))
    .join(shape.zones.length > 1 ? ' + ' : ' ');
}
