import { GAMES, GAME_IDS, type GameId } from '../rules/games';
import { drawShape, isValidDate, isValidPeriod, validateDrawNumbers, type DrawRecord } from '../engine/draw';
import { drawId } from './draws';

export interface ImportError {
  line: number;
  message: string;
}

export interface ImportReport {
  imported: DrawRecord[];
  errors: ImportError[];
}

const GAME_ALIASES: Record<string, GameId> = {
  大乐透: 'dlt',
  '3d': 'fc3d',
  七星彩: 'qxc',
};

function findGame(value: unknown): GameId | null {
  const raw = String(value ?? '').trim();
  if ((GAME_IDS as readonly string[]).includes(raw)) return raw as GameId;
  const byName = GAMES.find((g) => g.name === raw);
  if (byName) return byName.id;
  return GAME_ALIASES[raw.toLowerCase()] ?? null;
}

type Numbers = number[] | string | Record<string, unknown>;

function splitNumbers(text: string): number[] {
  return text
    .split(/[\s,;|+]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map(Number);
}

/** Splits a flat number list into the game's zones (pool games) or positions (digit games). */
function placeNumbers(gameId: GameId, numbers: Numbers): { zones: Record<string, number[]>; digits: number[] } {
  const shape = drawShape(gameId);
  const zones: Record<string, number[]> = {};
  if (shape.positions.length) {
    let list = typeof numbers === 'object' && !Array.isArray(numbers) ? Object.values(numbers).flat() : toList(numbers);
    // A compact digit string such as "069" or "6481669" is accepted for digit games.
    if (typeof numbers === 'string' && /^[0-9]+$/.test(numbers) && numbers.length === shape.positions.length) list = [...numbers].map(Number);
    return { zones, digits: list.map(Number) };
  }
  if (typeof numbers === 'object' && !Array.isArray(numbers)) {
    for (const z of shape.zones) zones[z.key] = (numbers[z.key] as unknown[] | undefined)?.map((n) => Number(n)) ?? [];
    return { zones, digits: [] };
  }
  const list = toList(numbers);
  let i = 0;
  for (const z of shape.zones) {
    zones[z.key] = list.slice(i, i + z.count).map(Number);
    i += z.count;
  }
  return { zones, digits: [] };
}

function toList(numbers: Numbers): number[] {
  if (typeof numbers === 'string') return splitNumbers(numbers);
  if (Array.isArray(numbers)) return numbers.map(Number);
  return [];
}

function parseRow(row: unknown): DrawRecord {
  const r = (row ?? {}) as Record<string, unknown>;
  const game = findGame(r.game ?? r.gameId ?? r.id);
  if (!game) throw new Error('无法识别彩种，请填写彩种名称或编号（如 双色球、ssq）');
  const period = String(r.period ?? r.issue ?? '').trim();
  if (!isValidPeriod(period)) throw new Error('期号应为 5–7 位数字');
  const dateRaw = String(r.date ?? r.drawDate ?? '').trim();
  const date = dateRaw || undefined;
  if (date && !isValidDate(date)) throw new Error('开奖日期格式应为 YYYY-MM-DD');
  const { zones, digits } = placeNumbers(game, (r.numbers ?? r.result ?? r.numbers) as Numbers);
  const problems = validateDrawNumbers(game, zones, digits);
  if (problems.length) throw new Error(problems.join('；'));
  return { id: drawId(game, period), gameId: game, period, date, zones, digits };
}

function parseCsv(text: string): { rows: Record<string, string>[]; lines: number[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) throw new Error('文件为空');
  const cells = (line: string) => line.split(',').map((c) => c.trim().replace(/^"(.*)"$/, '$1'));
  const header = cells(lines[0]).map((h) => h.toLowerCase());
  const need = ['game', 'period', 'numbers'];
  if (!need.every((n) => header.includes(n))) throw new Error('CSV 需要包含 game、period、numbers 三列');
  const idx = (name: string) => header.indexOf(name);
  const rows = lines.slice(1).map((line, i) => {
    const c = cells(line);
    const row: Record<string, string> = { game: c[idx('game')] ?? '', period: c[idx('period')] ?? '', numbers: c[idx('numbers')] ?? '' };
    if (idx('date') >= 0) row.date = c[idx('date')] ?? '';
    return { row, line: i + 2 };
  });
  return { rows: rows.map((r) => r.row), lines: rows.map((r) => r.line) };
}

/**
 * Imports draw results from JSON (an array, or `{ "draws": [...] }`) or CSV
 * (`game,period,date,numbers`). Invalid rows are reported with their line or entry
 * number; valid rows that duplicate an existing or earlier draw are also reported.
 */
export function importDraws(text: string, format: 'json' | 'csv', existing: DrawRecord[]): ImportReport {
  const report: ImportReport = { imported: [], errors: [] };
  const taken = new Set(existing.map((d) => d.id));
  let rows: unknown[];
  let lines: number[];
  try {
    if (format === 'csv') {
      const csv = parseCsv(text);
      rows = csv.rows;
      lines = csv.lines;
    } else {
      const parsed: unknown = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : (parsed as { draws?: unknown[] })?.draws;
      if (!Array.isArray(list)) throw new Error('JSON 应为数组，或包含 draws 数组的对象');
      rows = list;
      lines = list.map((_, i) => i + 1);
    }
  } catch (e) {
    throw new Error(`文件无法读取：${(e as Error).message}`);
  }
  if (rows.length === 0) throw new Error('文件中没有开奖记录');
  rows.forEach((row, i) => {
    const line = lines[i];
    try {
      const rec = parseRow(row);
      if (taken.has(rec.id)) throw new Error(`第 ${line} 条记录重复：${rec.gameId} 第 ${rec.period} 期已存在`);
      taken.add(rec.id);
      report.imported.push(rec);
    } catch (e) {
      report.errors.push({ line, message: (e as Error).message });
    }
  });
  return report;
}
