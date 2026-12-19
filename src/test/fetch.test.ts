import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseCwl, parseSporttery } from '../../scripts/fetch-draws.mjs';
import { loadBundledDraws, mergeBundled } from '../storage/bundled';
import { listDraws } from '../storage/draws';
import type { GameId } from '../rules/games';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe('official API parsers', () => {
  it('parses the 体彩 history response into draw records', () => {
    const payload = {
      success: true,
      value: {
        list: [
          { lotteryDrawNum: '26144', lotteryDrawTime: '2026-12-16', lotteryDrawResult: '11 23 24 26 31 06 12' },
          { lotteryDrawNum: '26143', lotteryDrawTime: '2026-12-14', lotteryDrawResult: '03 07 12 22 33 02 09' },
          { lotteryDrawNum: '26142', lotteryDrawTime: '2026-12-12', lotteryDrawResult: '' },
          { lotteryDrawNum: 'x', lotteryDrawTime: '2026-12-11', lotteryDrawResult: '1 2' },
        ],
      },
    };
    const r = parseSporttery('dlt', payload);
    expect(r.records.map((x) => x.period)).toEqual(['26144', '26143']);
    expect(r.records[0].zones).toEqual({ front: [11, 23, 24, 26, 31], back: [6, 12] });
    expect(r.records[0].date).toBe('2026-12-16');
    expect(r.problems).toHaveLength(2);
    const pl5 = parseSporttery('pl5', { success: true, value: { list: [{ lotteryDrawNum: '26336', lotteryDrawTime: '2026-12-16', lotteryDrawResult: '8 2 0 1 4' }] } });
    expect(pl5.records[0].digits).toEqual([8, 2, 0, 1, 4]);
    const qxc = parseSporttery('qxc', { success: true, value: { list: [{ lotteryDrawNum: '26150', lotteryDrawTime: '2026-12-16', lotteryDrawResult: '6 4 8 1 6 6 9' }] } });
    expect(qxc.records[0].digits).toEqual([6, 4, 8, 1, 6, 6, 9]);
    expect(parseSporttery('dlt', {}).records).toEqual([]);
  });

  it('parses the 福彩 history response into draw records', () => {
    const payload = {
      state: 0,
      result: [
        { name: '双色球', code: '2026147', date: '2026-12-14(一)', red: '01,07,12,18,23,31', blue: '09' },
        { name: '双色球', code: '2026146', date: '2026-12-12(六)', red: '02,05,11,19,26,33', blue: '15' },
        { name: '双色球', code: '2026145', date: '2026-12-10(四)', red: '01,02,03,04,05,06', blue: 'abc' },
      ],
    };
    const r = parseCwl('ssq', payload);
    expect(r.records.map((x) => x.period)).toEqual(['2026147', '2026146']);
    expect(r.records[0].zones).toEqual({ red: [1, 7, 12, 18, 23, 31], blue: [9] });
    expect(r.records[0].date).toBe('2026-12-14');
    expect(r.problems).toHaveLength(1);
    const qlc = parseCwl('qlc', { result: [{ code: '2026148', date: '2026-12-15(二)', red: '04,08,10,14,17,24,27', blue: '30' }] });
    expect(qlc.records[0].zones).toEqual({ main: [4, 8, 10, 14, 17, 24, 27], special: [30] });
    const kl8 = parseCwl('kl8', { result: [{ code: '2026347', date: '2026-12-16(三)', red: Array.from({ length: 20 }, (_, i) => String(i + 1).padStart(2, '0')).join(','), blue: '' }] });
    expect(kl8.records[0].zones.main).toHaveLength(20);
    const fc3d = parseCwl('fc3d', { result: [{ code: '2026347', date: '2026-12-16(三)', red: '2,9,5', blue: '' }] });
    expect(fc3d.records[0].digits).toEqual([2, 9, 5]);
  });
});

describe('bundled draw auto-load', () => {
  const valid = { id: 'dlt:26144', gameId: 'dlt', period: '26144', date: '2026-12-16', zones: { front: [11, 23, 24, 26, 31], back: [6, 12] }, digits: [] };

  it('merges valid records and skips duplicates and invalid ones', () => {
    expect(mergeBundled('dlt', [valid, { ...valid }, { period: '26145', zones: { front: [1], back: [1] }, digits: [] }, { period: 'abc', zones: {}, digits: [] }])).toBe(1);
    expect(listDraws('dlt').map((d) => d.period)).toEqual(['26144']);
    expect(mergeBundled('dlt', [valid])).toBe(0);
    expect(mergeBundled('dlt', 'nope')).toBe(0);
  });

  it('user-entered records keep precedence over bundled ones', () => {
    const manual = { ...valid, date: '2026-12-20' };
    delete (manual as { id?: string }).id;
    expect(mergeBundled('dlt', [manual])).toBe(1);
    expect(mergeBundled('dlt', [valid])).toBe(0);
    expect(listDraws('dlt')[0].date).toBe('2026-12-20');
  });

  it('loads the bundled file when present and fails quietly otherwise', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([valid]), { status: 200 })));
    expect(await loadBundledDraws('dlt')).toBe(1);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 404 })));
    expect(await loadBundledDraws('dlt' as GameId)).toBe(0);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not json', { status: 200 })));
    expect(await loadBundledDraws('dlt')).toBe(0);
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('offline');
    }));
    expect(await loadBundledDraws('dlt')).toBe(0);
  });
});
