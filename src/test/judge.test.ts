import { describe, expect, it } from 'vitest';
import { defaultParams, judgeBet, type RuntimeParams } from '../engine/judge';
import { moneyText, prizeMoney, simulateSelections, taxOf } from '../engine/prize';
import { emptySelection, type Selection, type SingleBet } from '../engine/selection';
import type { DrawRecord } from '../engine/draw';
import { resolveVersion, UNSHIPPED_MESSAGE } from '../rules/versions';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const draw = (gameId: DrawRecord['gameId'], zones: Record<string, number[]>, digits: number[] = [], period = '2026100', date?: string): DrawRecord => ({
  id: `${gameId}:${period}`,
  gameId,
  period,
  date,
  zones,
  digits,
});

const judge = (gameId: DrawRecord['gameId'], bet: SingleBet, d: DrawRecord, params: Partial<RuntimeParams> = {}, versionId: 'current' | 'pre-2026' = 'current', modeId = 'single', kl8Pick = 10) =>
  judgeBet(gameId, versionId, bet, d, { ...defaultParams(gameId), ...params }, { kl8Pick, modeId });

const ssqTicket = (red: number[], blue: number[], modeId = 'single'): Selection => ({ ...emptySelection('ssq', modeId), zones: { red: { banks: [], drag: red }, blue: { banks: [], drag: blue } } });

describe('双色球 (A11, A12)', () => {
  const d = draw('ssq', { red: [1, 2, 3, 4, 5, 6], blue: [9] });
  const level = (red: number[], blue: number[], params: Partial<RuntimeParams> = {}) =>
    judge('ssq', { zones: { red, blue } }, d, params).hit?.level ?? null;

  it('awards every tier by the highest match only', () => {
    expect(level([1, 2, 3, 4, 5, 6], [9])).toBe('一等奖');
    expect(level([1, 2, 3, 4, 5, 6], [8])).toBe('二等奖');
    expect(level([1, 2, 3, 4, 5, 7], [9])).toBe('三等奖');
    expect(level([1, 2, 3, 4, 5, 7], [8])).toBe('四等奖');
    expect(level([1, 2, 3, 4, 7, 8], [9])).toBe('四等奖');
    expect(level([1, 2, 3, 4, 7, 8], [8])).toBe('五等奖');
    expect(level([1, 2, 3, 7, 8, 9], [9])).toBe('五等奖');
    expect(level([1, 2, 7, 8, 9, 10], [9])).toBe('六等奖');
    expect(level([7, 8, 9, 10, 11, 12], [9])).toBe('六等奖');
    expect(level([1, 2, 7, 8, 9, 10], [8])).toBeNull();
    expect(level([7, 8, 9, 10, 11, 12], [8])).toBeNull();
  });

  it('applies the 福运奖 switch', () => {
    expect(level([1, 2, 3, 7, 8, 9], [8])).toBeNull();
    expect(level([1, 2, 3, 7, 8, 9], [8], { fuyunActive: true })).toBe('福运奖');
    expect(level([1, 2, 3, 7, 8, 9], [8], { fuyunActive: true })).toBe('福运奖');
    expect(defaultParams('ssq').fuyunActive).toBe(false);
    expect(judge('ssq', { zones: { red: [1, 2, 3, 7, 8, 9], blue: [8] } }, d, { fuyunActive: true }).hit?.amount).toBe(5);
  });

  it('sums a complex ticket that wins several tiers', () => {
    const r = simulateSelections([ssqTicket([1, 2, 3, 4, 5, 6], [9, 8], 'blueComplex')], d, defaultParams('ssq'));
    expect(r.rows.map((x) => [x.level, x.count])).toEqual([
      ['一等奖', 1],
      ['二等奖', 1],
    ]);
    expect(r.bets).toBe(2);
    expect(moneyText(r.preTax)).toBe('18,000 – 15,000,000');
    const fixed = simulateSelections([ssqTicket([1, 2, 3, 4, 7, 8], [9, 8, 10], 'blueComplex')], d, defaultParams('ssq'));
    expect(fixed.rows.map((x) => [x.level, x.count])).toEqual([
      ['四等奖', 1],
      ['五等奖', 2],
    ]);
    expect(fixed.preTax).toEqual({ kind: 'value', value: 220 });
  });

  it('awards only the highest tier to a single bet', () => {
    const r = simulateSelections([ssqTicket([1, 2, 3, 4, 5, 6], [9])], d, defaultParams('ssq'));
    expect(r.rows.map((x) => x.level)).toEqual(['一等奖']);
    expect(r.winningBets).toBe(1);
  });
});

describe('超级大乐透 (A11, A12, A15, A21)', () => {
  const d = draw('dlt', { front: [1, 2, 3, 4, 5], back: [1, 2] });
  const j = (front: number[], back: number[], versionId: 'current' | 'pre-2026' = 'current', params: Partial<RuntimeParams> = {}) =>
    judge('dlt', { zones: { front, back } }, d, params, versionId).hit;
  const cases: [string, number[], number[]][] = [
    ['5+2', [1, 2, 3, 4, 5], [1, 2]],
    ['5+1', [1, 2, 3, 4, 5], [1, 3]],
    ['5+0', [1, 2, 3, 4, 5], [3, 4]],
    ['4+2', [1, 2, 3, 4, 6], [1, 2]],
    ['4+1', [1, 2, 3, 4, 6], [1, 3]],
    ['4+0', [1, 2, 3, 4, 6], [3, 4]],
    ['3+2', [1, 2, 3, 6, 7], [1, 2]],
    ['3+1', [1, 2, 3, 6, 7], [1, 3]],
    ['2+2', [1, 2, 6, 7, 8], [1, 2]],
    ['3+0', [1, 2, 3, 6, 7], [3, 4]],
    ['2+1', [1, 2, 6, 7, 8], [1, 3]],
    ['1+2', [1, 6, 7, 8, 9], [1, 2]],
    ['0+2', [6, 7, 8, 9, 10], [1, 2]],
  ];

  it('covers all thirteen conditions in seven tiers (A11)', () => {
    expect(cases.map(([, f, b]) => j(f, b)?.level)).toEqual(['一等奖', '二等奖', '三等奖', '三等奖', '四等奖', '五等奖', '五等奖', '六等奖', '六等奖', '七等奖', '七等奖', '七等奖', '七等奖']);
    expect(cases.map(([, f, b]) => j(f, b)?.amount)).toEqual([null, null, 5000, 5000, 300, 150, 150, 15, 15, 5, 5, 5, 5]);
    expect(j([1, 2, 6, 7, 8], [3, 4])).toBeNull();
  });

  it('switches fixed amounts when the pool is at or above 8 亿 (A12)', () => {
    expect(cases.map(([, f, b]) => j(f, b, 'current', { poolAbove8Yi: true })?.amount)).toEqual([null, null, 6666, 6666, 380, 200, 200, 18, 18, 7, 7, 7, 7]);
  });

  it('uses the nine-tier table before period 26014 (A21)', () => {
    expect(cases.map(([, f, b]) => j(f, b, 'pre-2026')?.level)).toEqual(['一等奖', '二等奖', '四等奖', '三等奖', '五等奖', '七等奖', '六等奖', '八等奖', '八等奖', '九等奖', '九等奖', '九等奖', '九等奖']);
    expect(cases.map(([, f, b]) => j(f, b, 'pre-2026')?.amount)).toEqual([null, null, 3000, 10000, 300, 100, 200, 15, 15, 5, 5, 5, 5]);
  });

  it('applies 追加 to floating tiers only (A15)', () => {
    const floating = { 'dlt:一等奖': { pool: 20000000, bets: 2 }, 'dlt:二等奖': { pool: 10000000, bets: 2 } };
    const params = { ...defaultParams('dlt'), floating };
    const first = j([1, 2, 3, 4, 5], [1, 2], 'current', { floating })!;
    const second = j([1, 2, 3, 4, 5], [1, 3], 'current', { floating })!;
    const third = j([1, 2, 3, 4, 5], [3, 4], 'current', { floating })!;
    expect(moneyText(prizeMoney(first, params, false))).toBe('10,000,000');
    expect(moneyText(prizeMoney(first, params, true))).toBe('18,000,000');
    expect(moneyText(prizeMoney(second, params, true))).toBe('9,000,000');
    expect(moneyText(prizeMoney(third, params, true))).toBe('5,000');
  });
});

describe('七乐彩 and 7星彩 (A11, A14)', () => {
  it('covers the 七乐彩 tiers', () => {
    const d = draw('qlc', { main: [1, 2, 3, 4, 5, 6, 7], special: [8] });
    const j = (nums: number[]) => judge('qlc', { zones: { main: nums } }, d).hit;
    expect(j([1, 2, 3, 4, 5, 6, 7])).toMatchObject({ level: '一等奖', type: 'floating' });
    expect(j([1, 2, 3, 4, 5, 6, 8])?.level).toBe('二等奖');
    expect(j([1, 2, 3, 4, 5, 6, 9])?.level).toBe('三等奖');
    expect([j([1, 2, 3, 4, 5, 8, 9])?.level, j([1, 2, 3, 4, 5, 8, 9])?.amount]).toEqual(['四等奖', 200]);
    expect(j([1, 2, 3, 4, 5, 9, 10])?.amount).toBe(50);
    expect(j([1, 2, 3, 4, 8, 9, 10])?.amount).toBe(10);
    expect(j([1, 2, 3, 4, 9, 10, 11])?.amount).toBe(5);
    expect(j([1, 2, 3, 9, 10, 11, 12])).toBeNull();
  });

  it('matches 7星彩 positions without requiring them to be consecutive', () => {
    const d = draw('qxc', {}, [6, 4, 8, 1, 6, 6, 9]);
    const j = (digits: number[]) => judge('qxc', { zones: {}, digits }, d).hit;
    expect(j([6, 4, 8, 1, 6, 6, 9])).toMatchObject({ level: '一等奖', type: 'floating' });
    expect(j([6, 4, 8, 1, 6, 6, 8])?.level).toBe('二等奖');
    expect(j([6, 4, 8, 1, 6, 0, 9])?.amount).toBe(3000);
    expect(j([6, 4, 8, 1, 6, 0, 8])?.amount).toBe(500);
    expect(j([6, 4, 8, 1, 0, 0, 9])?.amount).toBe(500);
    expect(j([6, 4, 8, 1, 0, 0, 8])?.amount).toBe(30);
    expect(j([6, 0, 8, 1, 0, 0, 9])?.amount).toBe(30);
    expect(j([6, 0, 8, 1, 0, 0, 8])?.amount).toBe(5);
    expect(j([0, 0, 0, 0, 0, 0, 9])?.amount).toBe(5);
    expect(j([0, 0, 0, 0, 0, 0, 8])).toBeNull();
  });
});

describe('快乐8 (A13)', () => {
  const d = draw('kl8', { main: range(1, 20) });
  const j = (pick: number, nums: number[]) => {
    const hit = judge('kl8', { zones: { main: nums } }, d, {}, 'current', 'single', pick).hit;
    return hit && [hit.level, hit.type === 'floating' ? 'floating' : hit.amount];
  };
  it('pays every mode by match count', () => {
    expect(j(10, range(1, 10))).toEqual(['选十中十', 'floating']);
    expect(j(10, [...range(1, 9), 21])).toEqual(['选十中九', 8000]);
    expect(j(10, [...range(1, 8), 21, 22])).toEqual(['选十中八', 720]);
    expect(j(10, [...range(1, 7), 21, 22, 23])).toEqual(['选十中七', 80]);
    expect(j(10, [...range(1, 6), 21, 22, 23, 24])).toEqual(['选十中六', 5]);
    expect(j(10, [...range(1, 5), 21, 22, 23, 24, 25])).toEqual(['选十中五', 3]);
    expect(j(10, range(21, 30))).toEqual(['选十中零', 2]);
    expect(j(9, range(1, 9))).toEqual(['选九中九', 'floating']);
    expect(j(9, [...range(1, 8), 21])).toEqual(['选九中八', 2000]);
    expect(j(9, [...range(1, 7), 21, 22])).toEqual(['选九中七', 225]);
    expect(j(9, [...range(1, 6), 21, 22, 23])).toEqual(['选九中六', 22]);
    expect(j(9, [...range(1, 5), 21, 22, 23, 24])).toEqual(['选九中五', 5]);
    expect(j(9, [...range(1, 4), 21, 22, 23, 24, 25])).toEqual(['选九中四', 3]);
    expect(j(9, range(21, 29))).toEqual(['选九中零', 2]);
    expect(j(8, range(1, 8))).toEqual(['选八中八', 50000]);
    expect(j(8, [...range(1, 7), 21])).toEqual(['选八中七', 800]);
    expect(j(8, [...range(1, 6), 21, 22])).toEqual(['选八中六', 80]);
    expect(j(8, [...range(1, 5), 21, 22, 23])).toEqual(['选八中五', 10]);
    expect(j(8, [...range(1, 4), 21, 22, 23, 24])).toEqual(['选八中四', 3]);
    expect(j(8, range(21, 28))).toEqual(['选八中零', 2]);
    expect(j(7, range(1, 7))).toEqual(['选七中七', 8500]);
    expect(j(7, [...range(1, 6), 21])).toEqual(['选七中六', 300]);
    expect(j(7, [...range(1, 5), 21, 22])).toEqual(['选七中五', 30]);
    expect(j(7, [...range(1, 4), 21, 22, 23])).toEqual(['选七中四', 4]);
    expect(j(7, range(21, 27))).toEqual(['选七中零', 2]);
    expect(j(6, range(1, 6))).toEqual(['选六中六', 2880]);
    expect(j(6, [...range(1, 5), 21])).toEqual(['选六中五', 30]);
    expect(j(6, [...range(1, 4), 21, 22])).toEqual(['选六中四', 10]);
    expect(j(6, [...range(1, 3), 21, 22, 23])).toEqual(['选六中三', 3]);
    expect(j(6, range(21, 26))).toBeNull();
    expect(j(5, range(1, 5))).toEqual(['选五中五', 1000]);
    expect(j(5, [...range(1, 4), 21])).toEqual(['选五中四', 20]);
    expect(j(5, [...range(1, 3), 21, 22])).toEqual(['选五中三', 3]);
    expect(j(4, range(1, 4))).toEqual(['选四中四', 93]);
    expect(j(4, [...range(1, 3), 21])).toEqual(['选四中三', 5]);
    expect(j(4, [1, 2, 21, 22])).toEqual(['选四中二', 3]);
    expect(j(3, [1, 2, 3])).toEqual(['选三中三', 52]);
    expect(j(3, [1, 2, 21])).toEqual(['选三中二', 3]);
    expect(j(2, [1, 2])).toEqual(['选二中二', 19]);
    expect(j(2, [1, 21])).toBeNull();
    expect(j(1, [1])).toEqual(['选一中一', 4.5]);
    expect(j(1, [21])).toBeNull();
  });

  it('treats 选十中十 and 选九中九 as floating with their caps', () => {
    const p = defaultParams('kl8');
    const hit10 = judge('kl8', { zones: { main: range(1, 10) } }, d, {}, 'current', 'single', 10).hit!;
    const hit9 = judge('kl8', { zones: { main: range(1, 9) } }, d, {}, 'current', 'single', 9).hit!;
    expect(prizeMoney(hit10, p, false)).toEqual({ kind: 'range', min: 16000, max: 5000000 });
    expect(prizeMoney(hit9, p, false)).toEqual({ kind: 'range', min: 4000, max: 250000 });
    expect(prizeMoney(hit10, { ...p, floating: { 'kl8:选十中十': { pool: 500000000, bets: 100 } } }, false)).toEqual({ kind: 'value', value: 1000000 });
  });
});

describe('digit games (A14, A23)', () => {
  const d3 = draw('fc3d', {}, [0, 6, 9]);
  const j = (gameId: 'fc3d' | 'pl3', modeId: string, digits: (number | null)[], d = d3, params: Partial<RuntimeParams> = {}) =>
    judge(gameId, { zones: {}, digits }, d, params, 'current', modeId).hit;

  it('judges the 福彩3D core plays and 排列3 (A14)', () => {
    const pair = draw('fc3d', {}, [5, 5, 7]);
    expect(j('fc3d', 'danxuan', [0, 6, 9])?.amount).toBe(1040);
    expect(j('fc3d', 'danxuan', [0, 9, 6])).toBeNull();
    expect(j('fc3d', 'zx3', [5, 5, 7], pair)?.amount).toBe(346);
    expect(j('fc3d', 'zx3', [7, 5, 5], pair)?.amount).toBe(346);
    expect(j('fc3d', 'zx3', [0, 6, 9])).toBeNull();
    expect(j('fc3d', 'zx6', [0, 6, 9])?.amount).toBe(173);
    expect(j('fc3d', 'zx6', [9, 6, 0])?.amount).toBe(173);
    expect(j('fc3d', 'zx6', [0, 6, 8])).toBeNull();
    expect(j('fc3d', 'zx6', [5, 5, 7], pair)).toBeNull();
    expect(j('fc3d', '1d', [null, 6, null])?.amount).toBe(10);
    expect(j('fc3d', '1d', [null, 7, null])).toBeNull();
    expect(j('fc3d', '2d', [null, 6, 9])?.amount).toBe(104);
    expect(j('fc3d', '2d', [0, null, 9])?.amount).toBe(104);
    expect(j('fc3d', '2d', [0, null, 8])).toBeNull();
    expect(j('pl3', 'zhixuan', [0, 6, 9])?.amount).toBe(1040);
    expect(j('pl3', 'zx3', [7, 5, 5], pair)?.amount).toBe(346);
    expect(j('pl3', 'zx6', [0, 6, 9])?.amount).toBe(173);
    const d5 = draw('pl5', {}, [1, 2, 3, 4, 5]);
    expect(judge('pl5', { zones: {}, digits: [1, 2, 3, 4, 5] }, d5).hit?.amount).toBe(100000);
    expect(judge('pl5', { zones: {}, digits: [1, 2, 3, 4, 6] }, d5).hit).toBeNull();
  });

  it('applies province promotion overrides (A23)', () => {
    const over = { fc3dOverrides: { danxuan: 1400, zx3: 480, zx6: 240 } };
    expect(j('fc3d', 'danxuan', [0, 6, 9], d3, over)?.amount).toBe(1400);
    expect(j('fc3d', 'zx3', [5, 5, 7], draw('fc3d', {}, [5, 5, 7]), over)?.amount).toBe(480);
    expect(j('fc3d', 'zx6', [0, 6, 9], d3, over)?.amount).toBe(240);
    expect(j('fc3d', '1d', [null, 6, null], d3, over)?.amount).toBe(10);
    expect(j('pl3', 'zhixuan', [0, 6, 9], d3, over)?.amount).toBe(1040);
  });
});

describe('floating prizes and tax (A15, A16)', () => {
  const d = draw('ssq', { red: [1, 2, 3, 4, 5, 6], blue: [9] });
  const hit = (blue: number) => judge('ssq', { zones: { red: [1, 2, 3, 4, 5, 6], blue: [blue] } }, d).hit!;
  const withFloating = (floating: RuntimeParams['floating']): RuntimeParams => ({ ...defaultParams('ssq'), floating });

  it('shows a range from the guarantee floor to the cap without parameters', () => {
    expect(prizeMoney(hit(9), defaultParams('ssq'), false)).toEqual({ kind: 'range', min: 12000, max: 10000000 });
    expect(prizeMoney(hit(8), defaultParams('ssq'), false)).toEqual({ kind: 'range', min: 6000, max: 5000000 });
  });

  it('calculates with tier parameters, the period cap and the guarantee floor', () => {
    expect(prizeMoney(hit(9), withFloating({ 'ssq:一等奖': { pool: 50000000, bets: 20 } }), false)).toEqual({ kind: 'value', value: 2500000 });
    // per-bet cap 10,000,000 × 20 bets = 200,000,000 > period cap 100,000,000 → 100,000,000 ÷ 20
    expect(prizeMoney(hit(9), withFloating({ 'ssq:一等奖': { pool: 3000000000, bets: 20 } }), false)).toEqual({ kind: 'value', value: 5000000 });
    // below the guarantee floor → raised to the floor
    expect(prizeMoney(hit(9), withFloating({ 'ssq:一等奖': { pool: 1000, bets: 20 } }), false)).toEqual({ kind: 'value', value: 12000 });
  });

  it('applies tax to the combined prizes of one game and period', () => {
    expect(taxOf(10000)).toBe(0);
    expect(taxOf(10000.5)).toBe(2000.1);
    const params = withFloating({ 'ssq:一等奖': { pool: 20000000, bets: 4 }, 'ssq:二等奖': { pool: 90000, bets: 15 } });
    const r = simulateSelections([ssqTicket([1, 2, 3, 4, 5, 6], range(1, 16), 'blueComplex')], d, params);
    // 5,000,000 (one bet 6+1) + 15 × 6,000 (fifteen bets 6+0, at the guarantee floor) = 5,090,000
    expect(r.preTax).toEqual({ kind: 'value', value: 5090000 });
    expect(r.tax).toEqual({ kind: 'value', value: 1018000 });
    expect(r.afterTax).toEqual({ kind: 'value', value: 4072000 });
    const small = simulateSelections([ssqTicket([1, 2, 3, 4, 5, 6], range(1, 16), 'blueComplex')], d, withFloating({}));
    expect(moneyText(small.preTax)).toBe('102,000 – 85,000,000');
    expect(small.rows.map((x) => x.level)).toEqual(['一等奖', '二等奖']);
    // each bound of a range is taxed on its own value: 102,000 → 81,600; 85,000,000 → 68,000,000
    expect(moneyText(small.afterTax)).toBe('81,600 – 68,000,000');
    expect(small.afterTax.kind).toBe('range');
  });
});

describe('rule versions (A20, A21)', () => {
  it('selects the version by period for 双色球 and 大乐透', () => {
    expect(resolveVersion('ssq', '2026013')).toMatchObject({ status: 'superseded', versionId: 'pre-2026' });
    expect(resolveVersion('ssq', '2026014')).toMatchObject({ status: 'current', versionId: 'current' });
    expect(resolveVersion('dlt', '26013')).toMatchObject({ status: 'superseded', versionId: 'pre-2026' });
    expect(resolveVersion('dlt', '26014').status).toBe('current');
    expect(resolveVersion('dlt', '15001').status).toBe('superseded');
  });

  it('refuses to simulate draws older than the shipped versions (A20)', () => {
    expect(resolveVersion('kl8', '2025100').status).toBe('needs-date');
    expect(resolveVersion('kl8', '2025100', '2025-06-01').status).toBe('unshipped');
    expect(resolveVersion('kl8', '2025100', '2025-12-29').status).toBe('current');
    expect(resolveVersion('kl8', '2024300').status).toBe('unshipped');
    expect(resolveVersion('qxc', '2020050').status).toBe('needs-date');
    expect(resolveVersion('qxc', '2019150').status).toBe('unshipped');
    expect(resolveVersion('qxc', '2021150').status).toBe('current');
    const sel = emptySelection('kl8', 'single', 10);
    sel.zones.main.drag = range(1, 10);
    const r = simulateSelections([sel], draw('kl8', { main: range(1, 20) }, [], '2024300'), defaultParams('kl8'));
    expect(r.blocked).toBe(UNSHIPPED_MESSAGE);
    expect(r.rows).toHaveLength(0);
    const needsDate = simulateSelections([sel], draw('kl8', { main: range(1, 20) }, [], '2025100'), defaultParams('kl8'));
    expect(needsDate.blocked).toContain('补填开奖日期');
  });

  it('uses the six-tier 双色球 version before period 2026014 (A21)', () => {
    const d = draw('ssq', { red: [1, 2, 3, 4, 5, 6], blue: [9] }, [], '2026013');
    const params = { ...defaultParams('ssq'), fuyunActive: true };
    expect(simulateSelections([ssqTicket([1, 2, 3, 7, 8, 9], [8])], d, params).winningBets).toBe(0);
    const first = simulateSelections([ssqTicket([1, 2, 3, 4, 5, 6], [9])], d, params);
    expect(first.version.versionId).toBe('pre-2026');
    expect(moneyText(first.preTax)).toBe('12,000 – 5,000,000');
    expect(first.rows.map((x) => x.level)).toEqual(['一等奖']);
    const current = simulateSelections([ssqTicket([1, 2, 3, 7, 8, 9], [8])], draw('ssq', d.zones, [], '2026014'), params);
    expect(current.rows.map((x) => x.level)).toEqual(['福运奖']);
  });
});
