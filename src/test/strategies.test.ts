import { describe, expect, it } from 'vitest';
import { STRATEGIES, strategyWeights, zoneCounts, zoneOmission } from '../engine/strategies';
import { backtest } from '../engine/backtest';
import { randomCandidate } from '../engine/generate';
import { validateSelection } from '../engine/selection';
import type { DrawRecord } from '../engine/draw';
import { gameById } from '../rules/games';

const draw = (period: string, red: number[], blue: number[]): DrawRecord => ({ id: `ssq:${period}`, gameId: 'ssq', period, zones: { red, blue }, digits: [] });
const draws = [draw('1', [1, 2, 3, 4, 5, 6], [1]), draw('2', [1, 7, 8, 9, 10, 11], [2]), draw('3', [1, 2, 12, 13, 14, 15], [2])];

describe('history strategies', () => {
  it('counts appearances and omission per zone', () => {
    const counts = zoneCounts(gameById('ssq'), draws, 3);
    expect(counts.red.get(1)).toBe(3);
    expect(counts.red.get(2)).toBe(2);
    expect(counts.red.get(33)).toBe(0);
    expect(counts.blue.get(2)).toBe(2);
    const omission = zoneOmission(gameById('ssq'), draws);
    expect(omission.red.get(1)).toBe(0);
    expect(omission.red.get(7)).toBe(1);
    expect(omission.red.get(33)).toBe(3);
    expect(omission.blue.get(1)).toBe(2);
  });

  it('gives uniform weights for the uniform strategy and weights in [1, 3] otherwise', () => {
    const uniform = strategyWeights('ssq', { strategy: 'uniform', draws, lookback: 3 });
    expect([...uniform.red.values()].every((w) => w === 1)).toBe(true);
    const hot = strategyWeights('ssq', { strategy: 'hot', draws, lookback: 3 });
    const cold = strategyWeights('ssq', { strategy: 'cold', draws, lookback: 3 });
    const omission = strategyWeights('ssq', { strategy: 'omission', draws, lookback: 3 });
    expect(hot.red.get(1)).toBe(3);
    expect(hot.red.get(33)).toBe(1);
    expect(cold.red.get(1)).toBe(1);
    expect(cold.red.get(33)).toBe(3);
    expect(omission.red.get(33)).toBe(3);
    expect(omission.red.get(1)).toBe(1);
    for (const w of [hot, cold, omission]) for (const zone of Object.values(w)) for (const v of zone.values()) expect(v).toBeGreaterThanOrEqual(1), expect(v).toBeLessThanOrEqual(3);
  });

  it('multiplies the preferred-number weight', () => {
    const w = strategyWeights('ssq', { strategy: 'hot', draws, lookback: 3, preferred: { red: [33] } });
    expect(w.red.get(33)).toBe(3);
    expect(w.red.get(1)).toBe(3);
  });

  it('keeps quick pick valid under a strategy and favours the weighted numbers', () => {
    const weights = strategyWeights('ssq', { strategy: 'hot', draws, lookback: 3 });
    const tickets = Array.from({ length: 6000 }, () => randomCandidate('ssq', 'single', 1, { weights }));
    const seen = (n: number) => tickets.filter((t) => t.zones.red.drag.includes(n)).length;
    for (const t of tickets) expect(validateSelection(t)).toEqual([]);
    expect(seen(1) / seen(33)).toBeGreaterThan(2);
    // 大乐透 works the same for both zones
    const dltWeights = strategyWeights('dlt', { strategy: 'omission', draws: [], lookback: 10 });
    for (let i = 0; i < 200; i++) expect(validateSelection(randomCandidate('dlt', 'single', 1, { weights: dltWeights }))).toEqual([]);
  });
});

describe('backtest', () => {
  it('simulates every draw after the warm-up for each strategy', () => {
    const fixed = [draw('1', [1, 2, 3, 4, 5, 6], [1]), draw('2', [1, 2, 3, 4, 5, 6], [1]), draw('3', [1, 2, 3, 4, 5, 6], [1]), draw('4', [1, 2, 3, 4, 5, 6], [1])];
    const r = backtest('ssq', fixed, STRATEGIES.map((s) => s.id), 50, 2);
    expect(r.draws).toBe(2);
    expect(r.warmup).toBe(2);
    for (const row of r.rows) {
      expect(row.tickets).toBe(100);
      expect(row.winning).toBeLessThanOrEqual(100);
      expect(row.tiers.reduce((sum, t) => sum + t.count, 0)).toBe(row.winning);
    }
    // with every draw identical the hot strategy is much more likely to match than uniform
    const byId = Object.fromEntries(r.rows.map((row) => [row.strategy, row]));
    expect(byId.hot.winning).toBeGreaterThan(0);
    expect(byId.uniform.winning).toBeGreaterThan(0);
    expect(byId.hot.winning).toBeGreaterThan(byId.uniform.winning);
    expect(byId.hot.fixedPrize).toBeGreaterThan(byId.uniform.fixedPrize);
    expect(byId.hot.tiers.map((t) => t.level)).toEqual(expect.arrayContaining(['五等奖', '六等奖']));
  });

  it('handles too few draws and empty strategies', () => {
    const r = backtest('dlt', [draw('1', [1, 2, 3, 4, 5], [1])], ['uniform'], 5, 10);
    expect(r.draws).toBe(0);
    expect(r.rows[0].tickets).toBe(0);
    expect(backtest('ssq', draws.slice(0, 2), [], 5, 10).rows).toEqual([]);
  });
});
