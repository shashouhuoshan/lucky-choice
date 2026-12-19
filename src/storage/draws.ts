import { GAME_IDS, type GameId } from '../rules/games';
import { sortNumbers, type DrawRecord } from '../engine/draw';

const KEY = 'lucky-choice.draws.v1';

function readStore(): DrawRecord[] {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecord);
  } catch {
    return [];
  }
}

function writeStore(list: DrawRecord[]): void {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(list));
}

function isRecord(x: unknown): x is DrawRecord {
  if (!x || typeof x !== 'object') return false;
  const r = x as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.period === 'string' && (GAME_IDS as readonly string[]).includes(String(r.gameId));
}

const periodValue = (p: string) => Number.parseInt(p, 10) || 0;

/** All stored draws, oldest period first. */
export function listDraws(gameId?: GameId): DrawRecord[] {
  const list = readStore().map(normalize);
  const filtered = gameId ? list.filter((d) => d.gameId === gameId) : list;
  return filtered.sort((a, b) => periodValue(a.period) - periodValue(b.period) || (a.date ?? '').localeCompare(b.date ?? ''));
}

export function getDraw(gameId: GameId, period: string): DrawRecord | undefined {
  return listDraws(gameId).find((d) => d.period === period);
}

export const drawId = (gameId: GameId, period: string) => `${gameId}:${period}`;

/** Inserts or replaces the draw of the same game and period. */
export function upsertDraw(rec: Omit<DrawRecord, 'id'>): DrawRecord {
  const next: DrawRecord = { ...rec, id: drawId(rec.gameId, rec.period) };
  const list = readStore().filter((d) => d.id !== next.id);
  list.push(next);
  writeStore(list);
  return next;
}

/** Replaces the draw with id `oldId` (used when editing changes the period). */
export function replaceDraw(oldId: string, rec: Omit<DrawRecord, 'id'>): DrawRecord {
  const next: DrawRecord = { ...rec, id: drawId(rec.gameId, rec.period) };
  const list = readStore().filter((d) => d.id !== oldId && d.id !== next.id);
  list.push(next);
  writeStore(list);
  return next;
}

export function deleteDraw(id: string): void {
  writeStore(readStore().filter((d) => d.id !== id));
}

export function clearDraws(): void {
  writeStore([]);
}

function normalize(d: DrawRecord): DrawRecord {
  const zones: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(d.zones ?? {})) zones[k] = sortNumbers(Array.isArray(v) ? v.map(Number) : []);
  return { ...d, zones, digits: Array.isArray(d.digits) ? d.digits.map(Number) : [] };
}
