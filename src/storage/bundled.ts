import { isValidPeriod, validateDrawNumbers, type DrawRecord } from '../engine/draw';
import { GAME_IDS, type GameId } from '../rules/games';
import { listDraws, upsertDraw } from './draws';

const BASE = import.meta.env.BASE_URL ?? './';

/**
 * Loads the draw records fetched by `npm run fetch` into public/draws/<gameId>.json
 * and merges the ones that are not already stored. User-entered records always win:
 * an existing record with the same game and period is never overwritten.
 * Returns the number of newly merged records; 0 when the file is absent or unreadable.
 */
export async function loadBundledDraws(gameId: GameId): Promise<number> {
  let res: Response;
  try {
    res = await fetch(`${BASE}draws/${gameId}.json`);
  } catch {
    return 0;
  }
  if (!res.ok) return 0;
  let entries: unknown;
  try {
    entries = await res.json();
  } catch {
    return 0;
  }
  return mergeBundled(gameId, entries);
}

/** Merge logic, separated from fetch so it can be tested without network. */
export function mergeBundled(gameId: GameId, entries: unknown): number {
  if (!Array.isArray(entries)) return 0;
  const existing = new Set(listDraws().map((d) => d.id));
  let merged = 0;
  for (const e of entries) {
    const r = e as Partial<DrawRecord>;
    const period = String(r.period ?? '');
    if (!isValidPeriod(period)) continue;
    const date = r.date ? String(r.date) : undefined;
    const zones: Record<string, number[]> = {};
    for (const [k, v] of Object.entries(r.zones ?? {})) zones[k] = Array.isArray(v) ? v.map(Number) : [];
    const digits = Array.isArray(r.digits) ? r.digits.map(Number) : [];
    if (validateDrawNumbers(gameId, zones, digits).length > 0) continue;
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const id = `${gameId}:${period}`;
    if (existing.has(id)) continue;
    upsertDraw({ gameId, period, date, zones, digits });
    existing.add(id);
    merged++;
  }
  return merged;
}

/** Loads every game's bundled file once; returns the total number of merged records. */
export async function loadAllBundledDraws(): Promise<number> {
  const counts = await Promise.all(GAME_IDS.map((id) => loadBundledDraws(id)));
  return counts.reduce((a, b) => a + b, 0);
}
