import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDraws, deleteDraw, listDraws, replaceDraw, upsertDraw } from '../storage/draws';
import { importDraws } from '../storage/import';
import { validateDrawNumbers, type DrawRecord } from '../engine/draw';
import { distributionStats, hotCold, oddEvenStats, omissionStats, statsShape, sumStats } from '../stats/stats';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe('draw storage (A17)', () => {
  it('stores, lists, edits and deletes draws', () => {
    const a = upsertDraw({ gameId: 'ssq', period: '2026100', date: '2026-09-01', zones: { red: [6, 1, 2, 3, 4, 5], blue: [9] }, digits: [] });
    upsertDraw({ gameId: 'ssq', period: '2026099', zones: { red: [1, 2, 3, 4, 5, 6], blue: [8] }, digits: [] });
    expect(a.id).toBe('ssq:2026100');
    expect(listDraws('ssq').map((d) => d.period)).toEqual(['2026099', '2026100']);
    expect(listDraws('ssq')[1].zones.red).toEqual([1, 2, 3, 4, 5, 6]);
    replaceDraw('ssq:2026099', { gameId: 'ssq', period: '2026098', zones: { red: [1, 2, 3, 4, 5, 6], blue: [8] }, digits: [] });
    expect(listDraws('ssq').map((d) => d.period)).toEqual(['2026098', '2026100']);
    deleteDraw('ssq:2026098');
    expect(listDraws('ssq')).toHaveLength(1);
    clearDraws();
    expect(listDraws()).toHaveLength(0);
  });
});

describe('draw validation (A17)', () => {
  it('validates count, range and uniqueness per game', () => {
    expect(validateDrawNumbers('ssq', { red: [1, 2, 3, 4, 5], blue: [9] }, [])).toEqual(['红球需要 6 个号码，当前 5 个']);
    expect(validateDrawNumbers('ssq', { red: [1, 2, 3, 4, 5, 34], blue: [9] }, [])).toEqual(['红球存在超出 1–33 范围的号码']);
    expect(validateDrawNumbers('ssq', { red: [1, 2, 3, 4, 5, 5], blue: [9] }, [])).toEqual(['红球存在重复号码']);
    expect(validateDrawNumbers('dlt', { front: [1, 2, 3, 4, 5], back: [1, 2] }, [])).toEqual([]);
    expect(validateDrawNumbers('qlc', { main: [1, 2, 3, 4, 5, 6, 7], special: [8] }, [])).toEqual([]);
    expect(validateDrawNumbers('qlc', { main: [1, 2, 3, 4, 5, 6, 7] }, [])).toEqual(['特别号需要 1 个号码，当前 0 个']);
    expect(validateDrawNumbers('kl8', { main: Array.from({ length: 20 }, (_, i) => i + 1) }, [])).toEqual([]);
    expect(validateDrawNumbers('kl8', { main: [1, 2, 3] }, [])).toEqual(['号码池需要 20 个号码，当前 3 个']);
    expect(validateDrawNumbers('fc3d', {}, [0, 6, 9])).toEqual([]);
    expect(validateDrawNumbers('fc3d', {}, [0, 6])).toEqual(['需要 3 位数字，当前 2 位']);
    expect(validateDrawNumbers('qxc', {}, [1, 2, 3, 4, 5, 6, 15])).toEqual(['特别号需要 0–14 之间的数字']);
    expect(validateDrawNumbers('pl5', {}, [1, 2, 3, 4, 5])).toEqual([]);
  });
});

describe('import (A17)', () => {
  it('imports JSON rows with game names or ids and flat or zoned numbers', () => {
    const text = JSON.stringify([
      { game: '双色球', period: '2026100', date: '2026-09-01', numbers: [1, 2, 3, 4, 5, 6, 9] },
      { game: 'dlt', period: '26014', numbers: '03 11 19 26 34 | 04 09' },
      { gameId: 'qlc', issue: '2026100', numbers: { main: [1, 2, 3, 4, 5, 6, 7], special: [8] } },
      { game: '7星彩', period: '2026100', numbers: '6 4 8 1 6 6 9' },
      { game: 'fc3d', period: '2026100', numbers: '069' },
    ]);
    const r = importDraws(text, 'json', []);
    expect(r.errors).toEqual([]);
    expect(r.imported.map((d) => d.id)).toEqual(['ssq:2026100', 'dlt:26014', 'qlc:2026100', 'qxc:2026100', 'fc3d:2026100']);
    expect(r.imported[1].zones).toEqual({ front: [3, 11, 19, 26, 34], back: [4, 9] });
    expect(r.imported[4].digits).toEqual([0, 6, 9]);
    for (const rec of r.imported) upsertDraw(rec);
    expect(listDraws()).toHaveLength(5);
  });

  it('imports CSV and reports invalid rows with their line numbers', () => {
    const csv = ['game,period,date,numbers', '双色球,2026100,2026-09-01,"01 02 03 04 05 06 | 09"', '排列3,2026101,,1 2 3', '大乐透,abc,,1 2 3 4 5 1 2', '快乐8,2026102,,1 2 3', 'ssq,2026100,,1 2 3 4 5 6 7'].join('\n');
    const r = importDraws(csv, 'csv', []);
    expect(r.imported.map((d) => d.id)).toEqual(['ssq:2026100', 'pl3:2026101']);
    expect(r.errors.map((e) => e.line)).toEqual([4, 5, 6]);
    expect(r.errors[0].message).toContain('期号');
    expect(r.errors[1].message).toContain('20 个号码');
    expect(r.errors[2].message).toContain('重复');
  });

  it('rejects duplicates of existing draws', () => {
    const existing: DrawRecord[] = [{ id: 'ssq:2026100', gameId: 'ssq', period: '2026100', zones: { red: [1, 2, 3, 4, 5, 6], blue: [9] }, digits: [] }];
    const r = importDraws(JSON.stringify([{ game: 'ssq', period: '2026100', numbers: [1, 2, 3, 4, 5, 6, 9] }]), 'json', existing);
    expect(r.imported).toHaveLength(0);
    expect(r.errors[0].message).toContain('已存在');
  });

  it('explains unreadable files', () => {
    expect(() => importDraws('not json', 'json', [])).toThrow('文件无法读取');
    expect(() => importDraws('a,b\n1,2', 'csv', [])).toThrow('game、period、numbers');
    expect(() => importDraws('[]', 'json', [])).toThrow('没有开奖记录');
  });
});

describe('statistics (A18)', () => {
  const draws: DrawRecord[] = [
    { id: '1', gameId: 'ssq', period: '2026098', zones: { red: [1, 2, 3, 4, 5, 6], blue: [9] }, digits: [] },
    { id: '2', gameId: 'ssq', period: '2026099', zones: { red: [1, 7, 8, 9, 10, 11], blue: [9] }, digits: [] },
    { id: '3', gameId: 'ssq', period: '2026100', zones: { red: [2, 3, 12, 13, 14, 15], blue: [9] }, digits: [] },
  ];
  const shape = statsShape('ssq');

  it('computes current and maximum omission', () => {
    const rows = omissionStats(shape, draws);
    const by = (n: number) => rows.find((r) => r.number === n)!;
    expect([by(1).current, by(1).max]).toEqual([1, 1]);
    expect([by(2).current, by(2).max]).toEqual([0, 1]);
    expect([by(4).current, by(4).max]).toEqual([2, 2]);
    expect([by(33).current, by(33).max]).toEqual([3, 3]);
    expect(omissionStats(shape, [])).toEqual([]);
    expect(shape.zone?.key).toBe('red');
  });

  it('counts appearances over the most recent draws', () => {
    const recent = hotCold(shape, draws, 2);
    expect(recent.find((r) => r.number === 1)?.count).toBe(1);
    expect(recent.find((r) => r.number === 2)?.count).toBe(1);
    expect(hotCold(shape, draws, 30).find((r) => r.number === 2)?.count).toBe(2);
    expect(hotCold(statsShape('qxc'), [{ id: 'q', gameId: 'qxc', period: '1', zones: {}, digits: [6, 4, 8, 1, 6, 6, 9] }], 30).find((r) => r.number === 6)?.count).toBe(1);
  });

  it('builds the odd-even, sum and distribution tables', () => {
    expect(oddEvenStats(shape, draws)).toEqual([
      { label: '3 奇 3 偶', draws: 2 },
      { label: '4 奇 2 偶', draws: 1 },
    ]);
    expect(sumStats(shape, draws)).toEqual([
      { label: '21', draws: 1 },
      { label: '46', draws: 1 },
      { label: '59', draws: 1 },
    ]);
    const dist = distributionStats(shape, draws);
    expect(dist).toHaveLength(1);
    expect(dist[0].position).toBe('红球');
    expect(dist[0].counts.find((c) => c.number === 2)?.count).toBe(2);
    const digits = distributionStats(statsShape('fc3d'), [{ id: 'd', gameId: 'fc3d', period: '1', zones: {}, digits: [0, 6, 9] }]);
    expect(digits.map((d) => d.position)).toEqual(['百位', '十位', '个位']);
    expect(digits[1].counts.find((c) => c.number === 6)?.count).toBe(1);
  });
});
