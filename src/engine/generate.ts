import { gameById, type GameDef, type GameId, type Zone } from '../rules/games';
import { modeById } from '../rules/modes';
import { emptySelection, type Selection } from './selection';

export type Range = [number, number];

export interface Filters {
  /** Numbers that must not appear, keyed by zone. */
  excluded: Record<string, number[]>;
  /** Zone the numeric filters apply to. */
  zone: string;
  odd: Range | null;
  big: Range | null;
  sum: Range | null;
  maxRun: number | null;
  maxRepeat: number | null;
}

export const MAX_ATTEMPTS = 10000;
export const PREFERRED_WEIGHT = 3;

export function emptyFilters(game: GameDef): Filters {
  return { excluded: {}, zone: game.zones.find((z) => (z.pick ?? 0) >= 2)?.key ?? game.zones[0]?.key ?? '', odd: null, big: null, sum: null, maxRun: null, maxRepeat: null };
}

/** The zone numeric filters target by default: the first pool zone with at least two numbers to pick. */
export function filterZone(game: GameDef): Zone {
  const zone = game.zones.find((z) => (z.pick ?? game.zones[0]?.pick ?? 0) >= 2) ?? game.zones[0];
  if (!zone) throw new Error(`${game.id} has no number zone`);
  return zone;
}

/** "Big" numbers are those above the midpoint of the zone range. */
export function isBig(n: number, zone: Zone): boolean {
  return n > (zone.min + zone.max) / 2;
}

export function longestRun(numbers: readonly number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

export function passesFilters(byZone: Record<string, number[]>, f: Filters, zone: Zone, latest?: Record<string, number[]>): boolean {
  for (const [key, excluded] of Object.entries(f.excluded)) {
    if (excluded.length && (byZone[key] ?? []).some((n) => excluded.includes(n))) return false;
  }
  const nums = byZone[f.zone] ?? [];
  const inRange = (n: number, r: Range) => n >= r[0] && n <= r[1];
  if (f.odd && !inRange(nums.filter((n) => n % 2 === 1).length, f.odd)) return false;
  if (f.big && !inRange(nums.filter((n) => isBig(n, zone)).length, f.big)) return false;
  if (f.sum && !inRange(nums.reduce((a, b) => a + b, 0), f.sum)) return false;
  if (f.maxRun !== null && longestRun(nums) > f.maxRun) return false;
  if (f.maxRepeat !== null && latest) {
    const prev = latest[f.zone] ?? [];
    if (nums.filter((n) => prev.includes(n)).length > f.maxRepeat) return false;
  }
  return true;
}

function weightedPick(pool: number[], k: number, weightOf: (n: number) => number): number[] {
  const items = [...pool];
  const weights = items.map((n) => Math.max(0, weightOf(n)));
  const result: number[] = [];
  for (let i = 0; i < k && items.length > 0; i++) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let idx = 0;
    while (idx < items.length - 1 && r >= weights[idx]) {
      r -= weights[idx];
      idx++;
    }
    result.push(items[idx]);
    items.splice(idx, 1);
    weights.splice(idx, 1);
  }
  return result.sort((a, b) => a - b);
}

/** Weight of a number: history-strategy weight × preferred-number weight. */
function zoneWeightFn(zoneKey: string, preferred: readonly number[], weights?: Record<string, Map<number, number>>): (n: number) => number {
  return (n) => (weights?.[zoneKey]?.get(n) ?? 1) * (preferred.includes(n) ? PREFERRED_WEIGHT : 1);
}

/** Zone selections as plain number lists, for filter checks. */
export const zoneNumbers = (zones: Selection['zones']) => Object.fromEntries(Object.entries(zones).map(([k, v]) => [k, v.drag]));

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

export interface GenerateOptions {
  preferred?: Record<string, number[]>;
  filters?: Filters;
  latestDraw?: Record<string, number[]>;
  /** Positions the user chose for 1D / 2D. */
  fixedPositions?: number[];
  /** Per-zone weights from a history strategy; multiplied with the preferred-number weight. */
  weights?: Record<string, Map<number, number>>;
}

/** Draws one candidate ticket for the mode. It does not apply filters. */
export function randomCandidate(gameId: GameId, modeId: string, kl8Pick: number, opts: GenerateOptions = {}): Selection {
  const def = gameById(gameId);
  const mode = modeById(gameId, modeId, kl8Pick);
  const sel = emptySelection(gameId, modeId, kl8Pick);
  if (mode.zones) {
    for (const zone of def.zones) {
      const pool: number[] = [];
      for (let n = zone.min; n <= zone.max; n++) pool.push(n);
      const rule = mode.zones[zone.key];
      const preferred = opts.preferred?.[zone.key] ?? [];
      // 胆拖: random bank count within the rule, then enough 拖码 for a valid ticket.
      if (rule?.banks) {
        const [bMin, bMax] = rule.banks;
        const bankCount = randomInt(bMin, Math.min(bMax, pool.length));
        const weightOf = zoneWeightFn(zone.key, preferred, opts.weights);
        const banks = weightedPick(pool, bankCount, weightOf);
        const rest = pool.filter((n) => !banks.includes(n));
        const pick = zone.pick ?? kl8Pick;
        const dragMin = Math.max(pick - bankCount, rule.min - bankCount);
        const dragMax = Math.min(Number.isFinite(rule.max) ? rule.max - bankCount : dragMin + 2, dragMin + 2);
        const drag = weightedPick(rest, Math.max(dragMin, randomInt(dragMin, Math.max(dragMin, dragMax))), weightOf);
        sel.zones[zone.key] = { banks, drag };
        continue;
      }
      // 复式 (and plain single bets): a random count between the rule minimum and a small spread above it.
      const min = rule?.min ?? zone.pick ?? kl8Pick;
      const max = rule?.max !== undefined && Number.isFinite(rule.max) ? rule.max : min + 2;
      const total = Math.max(min, randomInt(min, Math.min(max, min + 2)));
      sel.zones[zone.key] = { banks: [], drag: weightedPick(pool, total, zoneWeightFn(zone.key, preferred, opts.weights)) };
    }
    return sel;
  }
  const d = mode.digit;
  if (!d) return sel;
  if (d.kind === 'positional') {
    sel.positions = def.positions.map((p) => [randomInt(p.min, p.max)]);
  } else if (d.kind === 'group3') {
    const pair = randomInt(0, 9);
    let single = randomInt(0, 8);
    if (single >= pair) single++;
    sel.groupDigits = [pair, pair, single];
  } else if (d.kind === 'group6') {
    const digits = new Set<number>();
    while (digits.size < 3) digits.add(randomInt(0, 9));
    sel.groupDigits = [...digits];
  } else if (d.kind === 'fixedPositions') {
    sel.fixedPositions = [...(opts.fixedPositions ?? [])];
    sel.positions = def.positions.map((p, i) => (sel.fixedPositions.includes(i) ? [randomInt(p.min, p.max)] : []));
  }
  return sel;
}

/**
 * Generates `count` tickets for the mode. Returns null when 10,000 candidates in a row fail the filters.
 * Tickets share the set's multiplier and 追加 setting from `like`.
 */
export function generateTickets(like: Selection, count: number, opts: GenerateOptions = {}): Selection[] | null {
  const def = gameById(like.gameId);
  const mode = modeById(like.gameId, like.modeId, like.kl8Pick);
  const useFilters = !!opts.filters && !!mode.zones;
  const tickets: Selection[] = [];
  let failures = 0;
  while (tickets.length < count) {
    const candidate = randomCandidate(like.gameId, like.modeId, like.kl8Pick, opts);
    if (useFilters && !passesFilters(zoneNumbers(candidate.zones), opts.filters!, filterZone(def), opts.latestDraw)) {
      if (++failures >= MAX_ATTEMPTS) return null;
      continue;
    }
    candidate.multiplier = like.multiplier;
    candidate.append = like.append;
    tickets.push(candidate);
  }
  return tickets;
}
