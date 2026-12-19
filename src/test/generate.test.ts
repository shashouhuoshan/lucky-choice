import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS, emptyFilters, filterZone, generateTickets, isBig, longestRun, passesFilters, randomCandidate, zoneNumbers, type Filters } from '../engine/generate';
import { betCount, emptySelection } from '../engine/selection';
import { GAMES, type GameId } from '../rules/games';
import { modesFor } from '../rules/modes';
import { validateSelection } from '../engine/selection';
import { overallWinRate } from '../rules/odds';
import { jsonGame } from '../rules/games';
import { tiersFor } from '../rules/tiers';

function frequency(tickets: { zones: Record<string, { drag: number[] }> }[], key: string, max: number) {
  const counts = new Map<number, number>();
  for (let n = 1; n <= max; n++) counts.set(n, 0);
  for (const t of tickets) for (const n of t.zones[key].drag) counts.set(n, (counts.get(n) ?? 0) + 1);
  return counts;
}

describe('quick pick (A3)', () => {
  it('generates valid bets for every game and every mode', () => {
    for (const game of GAMES) {
      for (const pickN of game.id === 'kl8' ? [1, 5, 10] : [1]) {
        for (const mode of modesFor(game, pickN)) {
          const opts = game.id === 'fc3d' && (mode.id === '1d' || mode.id === '2d') ? { fixedPositions: mode.id === '1d' ? [1] : [0, 2] } : {};
          for (let i = 0; i < 400; i++) {
            const t = randomCandidate(game.id, mode.id, pickN, opts);
            expect(validateSelection(t), `${game.id}/${mode.id}`).toEqual([]);
          }
        }
      }
    }
  });

  it('generates bets that count towards the totals in complex and bank-drag modes', () => {
    // Regression: quick pick used to produce single-bet numbers under complex / bank-drag
    // modes, which failed validation and never updated 注数与金额.
    const cases: [GameId, string, number][] = [
      ['ssq', 'redComplex', 1],
      ['ssq', 'blueComplex', 1],
      ['ssq', 'fullComplex', 1],
      ['ssq', 'singleBankDrag', 1],
      ['ssq', 'complexBankDrag', 1],
      ['dlt', 'fullComplex', 1],
      ['dlt', 'frontBankDrag', 1],
      ['dlt', 'bothBankDrag', 1],
      ['qlc', 'complex', 1],
      ['qlc', 'bankDrag', 1],
      ['kl8', 'complex', 5],
      ['kl8', 'bankDrag', 5],
    ];
    for (const [gameId, modeId, pickN] of cases) {
      for (let i = 0; i < 100; i++) {
        const t = randomCandidate(gameId, modeId, pickN);
        expect(validateSelection(t), `${gameId}/${modeId}`).toEqual([]);
        expect(betCount(t), `${gameId}/${modeId}`).toBeGreaterThan(0);
      }
      const tickets = generateTickets({ ...emptySelection(gameId, modeId, pickN), multiplier: 1, append: false }, 10, {});
      expect(tickets, gameId).not.toBeNull();
      for (const t of tickets!) expect(validateSelection(t), `${gameId}/${modeId}`).toEqual([]);
    }
    // a generated 复式 ticket expands to more than one single bet
    const red7 = randomCandidate('ssq', 'redComplex', 1);
    expect(red7.zones.red.drag.length).toBeGreaterThanOrEqual(7);
    expect(betCount(red7)).toBeGreaterThanOrEqual(7);
  });

  it('is uniform for pool numbers', () => {
    const tickets = Array.from({ length: 20000 }, () => randomCandidate('ssq', 'single', 1));
    const red = frequency(tickets, 'red', 33);
    const expected = (20000 * 6) / 33;
    for (const n of red.values()) expect(Math.abs(n - expected) / expected).toBeLessThan(0.08);
    const blue = frequency(tickets, 'blue', 16);
    for (const n of blue.values()) expect(Math.abs(n - 1250) / 1250).toBeLessThan(0.15);
  });
});

describe('filtered generation (A5)', () => {
  const game = GAMES.find((g) => g.id === 'ssq')!;
  const zone = filterZone(game);

  it('applies every filter', () => {
    const f: Filters = { ...emptyFilters(game), excluded: { red: [7], blue: [3] }, odd: [3, 3], big: [2, 4], sum: [90, 120], maxRun: 2, maxRepeat: 1 };
    const latest = { red: [1, 5, 9, 14, 20, 33], blue: [8] };
    const like = randomCandidate('ssq', 'single', 1);
    const tickets = generateTickets(like, 400, { filters: f, latestDraw: latest });
    expect(tickets).not.toBeNull();
    for (const t of tickets!) {
      expect(passesFilters(zoneNumbers(t.zones), f, zone, latest)).toBe(true);
      const red = t.zones.red.drag;
      expect(red).not.toContain(7);
      expect(red.filter((n) => n % 2 === 1)).toHaveLength(3);
      expect(red.filter((n) => isBig(n, zone)).length).toBeGreaterThanOrEqual(2);
      expect(red.filter((n) => isBig(n, zone)).length).toBeLessThanOrEqual(4);
      expect(red.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(90);
      expect(longestRun(red)).toBeLessThanOrEqual(2);
      expect(red.filter((n) => latest.red.includes(n)).length).toBeLessThanOrEqual(1);
    }
  });

  it('gives up after 10,000 failed candidates and returns nothing', () => {
    const f: Filters = { ...emptyFilters(game), excluded: { red: range(1, 33) } };
    const like = randomCandidate('ssq', 'single', 1);
    expect(generateTickets(like, 5, { filters: f })).toBeNull();
    expect(MAX_ATTEMPTS).toBe(10000);
  });

  it('ignores the repeat filter when no draw is recorded', () => {
    const f: Filters = { ...emptyFilters(game), maxRepeat: 0 };
    const like = randomCandidate('ssq', 'single', 1);
    expect(passesFilters(zoneNumbers(like.zones), f, zone, undefined)).toBe(true);
    expect(generateTickets(like, 5, { filters: f })).toHaveLength(5);
  });
});

describe('weighted quick pick (A6)', () => {
  it('favours preferred numbers and stays uniform without marks', () => {
    const preferred = { red: [1, 2, 3, 4, 5] };
    const tickets = Array.from({ length: 20000 }, () => randomCandidate('ssq', 'single', 1, { preferred }));
    const red = frequency(tickets, 'red', 33);
    const preferredAvg = [1, 2, 3, 4, 5].reduce((s, n) => s + red.get(n)!, 0) / 5;
    const otherAvg = [...red.entries()].filter(([n]) => n > 5).reduce((s, [, c]) => s + c, 0) / 28;
    expect(preferredAvg / otherAvg).toBeGreaterThan(2.4);
    expect(preferredAvg / otherAvg).toBeLessThan(3.6);
    const plain = frequency(Array.from({ length: 20000 }, () => randomCandidate('ssq', 'single', 1, { preferred: {} })), 'red', 33);
    for (const n of plain.values()) expect(Math.abs(n - (20000 * 6) / 33) / ((20000 * 6) / 33)).toBeLessThan(0.06);
  });
});

function range(a: number, b: number) {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

describe('rule tables and win rates (A1, A2)', () => {
  it('matches the rule config tier tables', () => {
    for (const id of ['ssq', 'dlt', 'qlc', 'qxc'] as const) {
      const structured = tiersFor(id, 'current');
      const json = jsonGame(id).prizeTiers ?? [];
      expect(structured.map((t) => t.level)).toEqual(json.map((t) => t.level));
      expect(structured.map((t) => t.type)).toEqual(json.map((t) => t.type ?? 'fixed'));
      expect(structured.map((t) => t.amount)).toEqual(json.map((t) => (t.type === 'fixed' ? (t.amountBelow8Yi ?? t.amount ?? null) : null)));
    }
    expect(tiersFor('ssq', 'pre-2026').map((t) => t.level)).not.toContain('福运奖');
    expect(tiersFor('dlt', 'pre-2026').map((t) => t.level)).toHaveLength(9);
    expect(tiersFor('dlt', 'pre-2026').map((t) => t.amount)).toEqual([null, null, 10000, 3000, 300, 200, 100, 15, 5]);
  });

  it('computes overall win rates from combinations', () => {
    const pct = (x: number) => Math.round(x * 10000) / 100;
    expect(pct(overallWinRate('ssq'))).toBe(6.71);
    expect(pct(overallWinRate('ssq', { fuyunActive: true }))).toBe(11.66);
    expect(pct(overallWinRate('dlt'))).toBe(6.67);
    expect(pct(overallWinRate('qlc'))).toBe(3.31);
    expect(pct(overallWinRate('qxc'))).toBe(8.15);
    for (const [mode, rate] of Object.entries(jsonGame('kl8').winRatesByMode ?? {}) as [string, number][]) {
      const pick = jsonGame('kl8').playModes?.find((m) => m.mode === mode)?.pick ?? 0;
      expect(Math.abs(overallWinRate('kl8', { kl8Pick: pick }) - rate)).toBeLessThan(0.0005);
    }
    expect(JSON.stringify(jsonGame('ssq'))).not.toContain('0.0826');
  });
});
