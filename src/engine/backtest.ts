import type { GameId } from '../rules/games';
import type { DrawRecord } from './draw';
import { defaultParams, judgeBet } from './judge';
import { randomCandidate } from './generate';
import { STRATEGIES, strategyWeights, type Strategy } from './strategies';

export interface BacktestRow {
  strategy: Strategy;
  label: string;
  /** Single bets simulated. */
  tickets: number;
  /** Bets that won any prize (fixed or floating). */
  winning: number;
  /** Sum of fixed prizes; floating prizes are unknown per period and only counted. */
  fixedPrize: number;
  /** Bets that won a floating tier. */
  floatingWins: number;
  tiers: { level: string; count: number }[];
}

export interface BacktestResult {
  /** Draws simulated. */
  draws: number;
  /** Leading draws used only to build the statistics of the first simulated draw. */
  warmup: number;
  ticketsPerDraw: number;
  rows: BacktestRow[];
}

/**
 * Walk-forward backtest: for every stored draw, each strategy picks single bets using only the
 * draws before it, and the bets are judged against that draw. Draws are independent, so this
 * describes the past only; it is not evidence about future results.
 */
export function backtest(gameId: GameId, draws: DrawRecord[], strategies: Strategy[], ticketsPerDraw: number, lookback: number): BacktestResult {
  const perDraw = Math.max(1, Math.min(200, Math.floor(ticketsPerDraw) || 1));
  // At most half of the draws are reserved for statistics, so the rest are actually simulated.
  const warmup = Math.max(1, Math.min(lookback, Math.floor(draws.length / 2), draws.length - 1));
  const rows: BacktestRow[] = strategies.map((strategy) => {
    const meta = STRATEGIES.find((s) => s.id === strategy)!;
    return { strategy, label: meta.label, tickets: 0, winning: 0, fixedPrize: 0, floatingWins: 0, tiers: [] };
  });
  const params = defaultParams(gameId);
  for (let i = warmup; i < draws.length; i++) {
    const history = draws.slice(0, i);
    const target = draws[i];
    rows.forEach((row) => {
      const weights = strategyWeights(gameId, { strategy: row.strategy, draws: history, lookback });
      for (let t = 0; t < perDraw; t++) {
        const sel = randomCandidate(gameId, 'single', 1, { weights });
        const bet = { zones: Object.fromEntries(Object.entries(sel.zones).map(([k, v]) => [k, v.drag])) };
        const { hit } = judgeBet(gameId, 'current', bet, target, params, { kl8Pick: 1, modeId: 'single' });
        row.tickets++;
        if (!hit) continue;
        row.winning++;
        if (hit.type === 'floating') row.floatingWins++;
        else row.fixedPrize += hit.amount ?? 0;
        const tier = row.tiers.find((x) => x.level === hit.level);
        if (tier) tier.count++;
        else row.tiers.push({ level: hit.level, count: 1 });
      }
    });
  }
  for (const row of rows) row.tiers.sort((a, b) => (a.level < b.level ? -1 : 1));
  return { draws: draws.length - warmup, warmup, ticketsPerDraw: perDraw, rows };
}
