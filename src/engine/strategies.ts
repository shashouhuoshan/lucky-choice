import { gameById, type GameDef, type GameId } from '../rules/games';
import type { DrawRecord } from './draw';

/**
 * History-based selection strategies. A strategy only changes how likely a number is to be
 * picked; draws are independent, so no strategy changes the probability of winning.
 */
export type Strategy = 'uniform' | 'hot' | 'cold' | 'omission';

export const STRATEGIES: { id: Strategy; label: string; hint: string }[] = [
  { id: 'uniform', label: '均匀随机', hint: '每个号码入选概率相同。' },
  { id: 'hot', label: '偏热号', hint: '最近出现次数越多的号码，入选概率越高。' },
  { id: 'cold', label: '偏冷号', hint: '最近出现次数越少的号码，入选概率越高。' },
  { id: 'omission', label: '偏遗漏号', hint: '当前遗漏期数越长的号码，入选概率越高。' },
];

export const STRATEGY_GAMES: GameId[] = ['ssq', 'dlt'];

/** Per-zone weight of every number, keyed by zone key. */
export type Weights = Record<string, Map<number, number>>;

export interface WeightOptions {
  strategy: Strategy;
  /** Draws (oldest first) the statistics are computed from. */
  draws: DrawRecord[];
  /** Recent draws used for hot / cold counts. */
  lookback: number;
  /** Numbers marked as preferred by the user; their weight is multiplied. */
  preferred?: Record<string, number[]>;
  preferredWeight?: number;
}

/** Appearance count of every number of a zone over the most recent `lookback` draws. */
export function zoneCounts(game: GameDef, draws: DrawRecord[], lookback: number): Record<string, Map<number, number>> {
  const out: Record<string, Map<number, number>> = {};
  for (const zone of game.zones) {
    const counts = new Map<number, number>();
    for (let n = zone.min; n <= zone.max; n++) counts.set(n, 0);
    for (const d of draws.slice(-lookback)) {
      for (const n of d.zones[zone.key] ?? []) counts.set(n, (counts.get(n) ?? 0) + 1);
    }
    out[zone.key] = counts;
  }
  return out;
}

/** Draws since each number of a zone last appeared (equals the number of draws if it never appeared). */
export function zoneOmission(game: GameDef, draws: DrawRecord[]): Record<string, Map<number, number>> {
  const out: Record<string, Map<number, number>> = {};
  for (const zone of game.zones) {
    const lastSeen = new Map<number, number>();
    draws.forEach((d, i) => {
      for (const n of d.zones[zone.key] ?? []) lastSeen.set(n, i);
    });
    const omission = new Map<number, number>();
    for (let n = zone.min; n <= zone.max; n++) omission.set(n, draws.length - 1 - (lastSeen.get(n) ?? -1));
    out[zone.key] = omission;
  }
  return out;
}

/** Maps a statistic to weights in [1, 3]: `high` means a larger statistic gets the larger weight. */
function scale(stat: Map<number, number>, high: boolean): Map<number, number> {
  const values = [...stat.values()];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const weights = new Map<number, number>();
  for (const [n, v] of stat) {
    const r = max > min ? (v - min) / (max - min) : 0;
    weights.set(n, 1 + 2 * (high ? r : 1 - r));
  }
  return weights;
}

/** Weights of every number for a strategy. Uniform gives 1 everywhere. */
export function strategyWeights(gameId: GameId, opts: WeightOptions): Weights {
  const game = gameById(gameId);
  if (opts.strategy === 'uniform') {
    const out: Weights = {};
    for (const zone of game.zones) {
      out[zone.key] = new Map<number, number>();
      for (let n = zone.min; n <= zone.max; n++) out[zone.key].set(n, 1);
    }
    return applyPreferred(out, opts);
  }
  const stat = opts.strategy === 'omission' ? zoneOmission(game, opts.draws) : zoneCounts(game, opts.draws, opts.lookback);
  const out: Weights = {};
  for (const zone of game.zones) out[zone.key] = scale(stat[zone.key], opts.strategy !== 'cold');
  return applyPreferred(out, opts);
}

function applyPreferred(weights: Weights, opts: WeightOptions): Weights {
  const factor = opts.preferredWeight ?? 3;
  const out: Weights = {};
  for (const [key, map] of Object.entries(weights)) {
    const preferred = opts.preferred?.[key] ?? [];
    const next = new Map<number, number>();
    for (const [n, w] of map) next.set(n, w * (preferred.includes(n) ? factor : 1));
    out[key] = next;
  }
  return out;
}
