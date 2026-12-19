import { describe, expect, it } from 'vitest';
import { comb, combBig, combos } from '../engine/combinatorics';
import { amountOf, betCount, emptySelection, expandSelection, limitWarning, validateSelection, type Selection } from '../engine/selection';
import { GAMES, gameById, kl8Combinations } from '../rules/games';
import { modesFor } from '../rules/modes';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function lotto(gameId: 'ssq' | 'dlt' | 'qlc', zoneNumbers: Record<string, { banks?: number[]; drag: number[] }>, extra: Partial<Selection> = {}): Selection {
  const modeId = extra.modeId ?? 'single';
  const sel = emptySelection(gameId, modeId);
  for (const [k, v] of Object.entries(zoneNumbers)) sel.zones[k] = { banks: v.banks ?? [], drag: v.drag };
  return { ...sel, ...extra };
}

describe('combinatorics', () => {
  it('computes combinations exactly', () => {
    expect(comb(8, 6)).toBe(28);
    expect(comb(33, 6)).toBe(1107568);
    expect(combBig(80, 20)).toBe(3535316142212174320n);
    expect(comb(5, 6)).toBe(0);
    expect([...combos([1, 2, 3], 2)]).toEqual([[1, 2], [1, 3], [2, 3]]);
  });
});

describe('bet counting (A8, A9)', () => {
  it('reproduces the Report examples', () => {
    const ssq = lotto('ssq', { red: { drag: range(1, 8) }, blue: { drag: [1, 2, 3] } }, { modeId: 'fullComplex' });
    expect(betCount(ssq)).toBe(84);
    expect(amountOf(ssq)).toBe(168);

    const dlt = lotto('dlt', { front: { drag: range(1, 6) }, back: { drag: range(1, 3) } }, { modeId: 'fullComplex' });
    expect(betCount(dlt)).toBe(18);
    expect(amountOf(dlt)).toBe(36);

    const kl8 = emptySelection('kl8', 'complex', 5);
    kl8.zones.main.drag = range(1, 8);
    expect(betCount(kl8)).toBe(56);
    expect(amountOf(kl8)).toBe(112);

    const bankDrag = lotto('ssq', { red: { banks: [1, 2, 3], drag: [4, 5, 6, 7, 8] }, blue: { drag: [9] } }, { modeId: 'complexBankDrag' });
    expect(betCount(bankDrag)).toBe(10);
    expect(validateSelection(bankDrag)).toEqual([]);

    const qxc = emptySelection('qxc', 'positionalComplex');
    qxc.positions = [...Array.from({ length: 6 }, () => [1, 2]), [9]];
    expect(betCount(qxc)).toBe(64);
    expect(validateSelection(qxc)).toEqual([]);
  });

  it('expands to exactly betCount single bets', () => {
    const ssq = lotto('ssq', { red: { banks: [1, 2, 3], drag: [4, 5, 6, 7, 8] }, blue: { drag: [9, 10] } }, { modeId: 'complexBankDrag' });
    const bets = [...expandSelection(ssq)];
    expect(bets).toHaveLength(betCount(ssq));
    for (const b of bets) {
      expect(b.zones.red).toHaveLength(6);
      expect([1, 2, 3].every((n) => b.zones.red.includes(n))).toBe(true);
      expect(b.zones.blue).toHaveLength(1);
    }
  });

  it('applies multiplier and 追加 to the amount', () => {
    const dlt = lotto('dlt', { front: { drag: [1, 2, 3, 4, 5] }, back: { drag: [1, 2] } });
    expect(amountOf({ ...dlt, multiplier: 5 })).toBe(10);
    expect(amountOf({ ...dlt, multiplier: 5, append: true })).toBe(15);
  });

  it('enforces the multiplier range of each game', () => {
    expect(gameById('ssq').multiplier).toEqual({ min: 2, max: 99 });
    expect(gameById('kl8').multiplier).toEqual({ min: 2, max: 15 });
    expect(gameById('fc3d').multiplier).toBeUndefined();
  });

  it('warns about single-ticket limits without deleting the selection', () => {
    const over = lotto('ssq', { red: { drag: range(1, 20) }, blue: { drag: [1] } }, { modeId: 'redComplex' });
    expect(limitWarning(over)).toContain('20,000');
    expect(betCount(over)).toBe(38760);

    const kl8 = emptySelection('kl8', 'complex', 10);
    kl8.zones.main.drag = range(1, 17);
    expect(limitWarning(kl8)).toContain('10,000');

    const dlt = lotto('dlt', { front: { drag: range(1, 13) }, back: { drag: [1, 2] } }, { modeId: 'frontComplex' });
    expect(betCount(dlt)).toBe(1287);
    const big = lotto('dlt', { front: { drag: range(1, 16) }, back: { drag: [1, 2] } }, { modeId: 'frontComplex' });
    // C(16,5) = 4368 bets: 8,736 CNY basic (within 20,000), 13,104 CNY with 追加 (within 30,000)
    expect(limitWarning(big)).toBeNull();
    expect(limitWarning({ ...big, append: true })).toBeNull();
    const huge = lotto('dlt', { front: { drag: range(1, 20) }, back: { drag: [1, 2] } }, { modeId: 'frontComplex' });
    expect(limitWarning(huge)).toContain('20,000');
    expect(limitWarning({ ...huge, append: true })).toContain('30,000');
    void dlt;
  });

  it('reports validation problems by name', () => {
    const few = lotto('ssq', { red: { drag: [1, 2, 3, 4, 5] }, blue: { drag: [1] } });
    expect(validateSelection(few)).toEqual(['红球还需选择 1 个']);
    const many = lotto('ssq', { red: { drag: range(1, 7) }, blue: { drag: [1] } });
    expect(validateSelection(many)).toEqual(['红球最多可选 6 个，当前 7 个']);
    const banks = lotto('ssq', { red: { banks: [1, 2, 3, 4, 5, 6], drag: [] }, blue: { drag: [1] } }, { modeId: 'singleBankDrag' });
    expect(validateSelection(banks).join()).toContain('胆码需为 1–5 个');
    const noBanks = lotto('ssq', { red: { banks: [1], drag: [2, 3, 4, 5, 6] }, blue: { drag: [1] } });
    expect(validateSelection(noBanks).join()).toContain('不支持胆码');
    const out = lotto('ssq', { red: { drag: [1, 2, 3, 4, 5, 34] }, blue: { drag: [1] } });
    expect(validateSelection(out).join()).toContain('超出 1–33 范围');
    const digits = emptySelection('fc3d', 'danxuan');
    digits.positions = [[1], [], [3]];
    expect(validateSelection(digits)).toEqual(['十位还未选择数字']);
    const zx3 = emptySelection('fc3d', 'zx3');
    zx3.groupDigits = [1, 2, 3];
    expect(validateSelection(zx3).join()).toContain('组选3');
    const oneD = emptySelection('fc3d', '1d');
    expect(validateSelection(oneD).join()).toContain('选定 1 个位置');
  });

  it('offers the selection modes of every game (A10)', () => {
    expect(modesFor(gameById('ssq')).map((m) => m.label)).toEqual(['单式', '红球复式', '蓝球复式', '全复式', '单式胆拖', '复式胆拖']);
    expect(modesFor(gameById('dlt')).map((m) => m.label)).toEqual(['单式', '前区复式', '后区复式', '双区复式', '前区胆拖', '后区胆拖', '双区胆拖']);
    expect(modesFor(gameById('qlc')).map((m) => m.label)).toEqual(['单式', '复式', '胆拖']);
    expect(modesFor(gameById('kl8'), 5).map((m) => m.label)).toEqual(['单式', '复式', '胆拖']);
    expect(modesFor(gameById('kl8'), 1).map((m) => m.label)).toEqual(['单式', '复式']);
    expect(modesFor(gameById('fc3d')).map((m) => m.label)).toEqual(['单选', '组选3', '组选6', '1D', '2D']);
    expect(modesFor(gameById('pl3')).map((m) => m.label)).toEqual(['直选', '组选3', '组选6']);
    expect(modesFor(gameById('pl5')).map((m) => m.label)).toEqual(['直选单式', '直选定位复式']);
    expect(modesFor(gameById('qxc')).map((m) => m.label)).toEqual(['单式', '定位复式']);
    expect(GAMES.map((g) => g.id)).toEqual(['ssq', 'dlt', 'qlc', 'kl8', 'fc3d', 'pl3', 'pl5', 'qxc']);
    expect(kl8Combinations(10)).toBe(1646492110120n);
  });
});
