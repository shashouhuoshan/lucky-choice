import { cartesian, comb, combos } from './combinatorics';
import { gameById, type GameDef, type GameId, type Zone } from '../rules/games';
import { modeById, type ModeDef } from '../rules/modes';

export interface ZoneSel {
  banks: number[];
  drag: number[];
}

/** One single bet after expanding a complex / bank-drag / positional selection. */
export interface SingleBet {
  /** Pool-zone numbers, keyed by zone. */
  zones: Record<string, number[]>;
  /** Positional digits; `null` marks a position the play does not specify. */
  digits?: (number | null)[];
  group?: 'zx3' | 'zx6';
}

export interface Selection {
  gameId: GameId;
  modeId: string;
  kl8Pick: number;
  zones: Record<string, ZoneSel>;
  /** Per position: the selected digit(s). */
  positions: number[][];
  /** 组选3: [对子数字, 对子数字, 单数字]; 组选6: three distinct digits. */
  groupDigits: number[];
  /** Positions chosen for 1D / 2D. */
  fixedPositions: number[];
  multiplier: number;
  append: boolean;
}

const emptyZone = (): ZoneSel => ({ banks: [], drag: [] });

export function emptySelection(gameId: GameId, modeId: string, kl8Pick = 1): Selection {
  const def = gameById(gameId);
  const sel: Selection = {
    gameId,
    modeId,
    kl8Pick,
    zones: {},
    positions: def.positions.map(() => []),
    groupDigits: [],
    fixedPositions: [],
    multiplier: 1,
    append: false,
  };
  for (const z of def.zones) sel.zones[z.key] = emptyZone();
  return sel;
}

const zonePick = (sel: Selection, zone: Zone) => zone.pick ?? sel.kl8Pick;
const zoneTotal = (z: ZoneSel) => z.banks.length + z.drag.length;
const zoneOf = (sel: Selection, key: string) => sel.zones[key] ?? emptyZone();

export function modeOf(sel: Selection): ModeDef {
  return modeById(sel.gameId, sel.modeId, sel.kl8Pick);
}

/** Human-readable validation errors; an empty list means the selection is complete and valid. */
export function validateSelection(sel: Selection): string[] {
  const def = gameById(sel.gameId);
  const mode = modeOf(sel);
  const errors: string[] = [];
  if (mode.zones) {
    for (const zone of def.zones) {
      const rule = mode.zones[zone.key];
      const s = zoneOf(sel, zone.key);
      const total = zoneTotal(s);
      if ([...s.banks, ...s.drag].some((n) => n < zone.min || n > zone.max)) {
        errors.push(`${zone.label}存在超出 ${zone.min}–${zone.max} 范围的号码`);
      }
      if (!rule) continue;
      if (total < rule.min) errors.push(`${zone.label}还需选择 ${rule.min - total} 个`);
      else if (total > rule.max) errors.push(`${zone.label}最多可选 ${rule.max} 个，当前 ${total} 个`);
      if (rule.banks) {
        const [bMin, bMax] = rule.banks;
        if (s.banks.length < bMin || s.banks.length > bMax) {
          errors.push(`${zone.label}胆码需为 ${bMin}–${bMax} 个，当前 ${s.banks.length} 个`);
        }
        const need = zonePick(sel, zone) - s.banks.length;
        if (s.drag.length < need) errors.push(`${zone.label}拖码不足，至少需要 ${need} 个`);
      } else if (s.banks.length > 0) {
        errors.push(`${zone.label}在“${mode.label}”方式下不支持胆码`);
      }
    }
  }
  const d = mode.digit;
  if (d?.kind === 'positional') {
    const single = mode.id === 'single' || mode.id === 'danxuan' || mode.id === 'zhixuan';
    def.positions.forEach((p, i) => {
      const n = sel.positions[i]?.length ?? 0;
      if (n === 0) errors.push(`${p.label}还未选择数字`);
      if (single && n > 1) errors.push(`${p.label}在“${mode.label}”方式下只能选 1 个数字`);
    });
  } else if (d?.kind === 'group3') {
    const counts = new Map<number, number>();
    for (const x of sel.groupDigits) counts.set(x, (counts.get(x) ?? 0) + 1);
    const ok = sel.groupDigits.length === 3 && counts.size === 2 && [...counts.values()].includes(2);
    if (!ok) errors.push('组选3 需为 2 个相同数字加 1 个不同数字');
  } else if (d?.kind === 'group6') {
    if (sel.groupDigits.length !== 3) errors.push('组选6 需选择 3 个数字');
    else if (new Set(sel.groupDigits).size !== 3) errors.push('组选6 的 3 个数字必须互不相同');
  } else if (d?.kind === 'fixedPositions') {
    const n = d.chosen ?? 1;
    if (sel.fixedPositions.length !== n) errors.push(`${mode.label} 需要选定 ${n} 个位置，当前 ${sel.fixedPositions.length} 个`);
    for (const p of sel.fixedPositions) {
      if ((sel.positions[p]?.length ?? 0) !== 1) errors.push(`${def.positions[p]?.label ?? `第${p + 1}位`}还需选择 1 个数字`);
    }
  }
  return errors;
}

/** Number of single bets the selection expands to. */
export function betCount(sel: Selection): number {
  const mode = modeOf(sel);
  if (mode.zones) {
    let n = 1;
    for (const z of gameById(sel.gameId).zones) {
      const s = zoneOf(sel, z.key);
      n *= comb(s.drag.length, zonePick(sel, z) - s.banks.length);
    }
    return n;
  }
  const d = mode.digit;
  if (d?.kind === 'positional') return sel.positions.reduce((acc, p) => acc * p.length, 1);
  if (d?.kind === 'fixedPositions') return sel.fixedPositions.length === (d.chosen ?? 1) ? 1 : 0;
  return validateSelection(sel).length === 0 ? 1 : 0;
}

export function unitPrice(sel: Selection): number {
  const def = gameById(sel.gameId);
  return def.pricePerBet + (sel.append ? (def.appendPerBet ?? 0) : 0);
}

export const roundMoney = (n: number) => Math.round(n * 100) / 100;

/** Total cost of the selection: bets × unit price × multiplier. */
export function amountOf(sel: Selection): number {
  return roundMoney(betCount(sel) * unitPrice(sel) * sel.multiplier);
}

/** The single-ticket limit the selection exceeds, or null. */
export function limitWarning(sel: Selection): string | null {
  const def: GameDef = gameById(sel.gameId);
  const bets = betCount(sel);
  if (def.maxBetsPerTicket && bets > def.maxBetsPerTicket) {
    return `超出单票上限：每张票最多 ${def.maxBetsPerTicket.toLocaleString('zh-CN')} 注，当前 ${bets.toLocaleString('zh-CN')} 注`;
  }
  const limit = sel.append ? (def.maxTicketAmountWithAppend ?? def.maxTicketAmount) : def.maxTicketAmount;
  if (limit && amountOf(sel) > limit) {
    return `超出单票限额：每张票最多 ${limit.toLocaleString('zh-CN')} 元，当前 ${amountOf(sel).toLocaleString('zh-CN')} 元`;
  }
  return null;
}

/** Expands the selection into single bets. */
export function* expandSelection(sel: Selection): Generator<SingleBet> {
  const mode = modeOf(sel);
  const def = gameById(sel.gameId);
  if (mode.zones) {
    const lists = def.zones.map((z) => {
      const s = zoneOf(sel, z.key);
      return [...combos(s.drag, zonePick(sel, z) - s.banks.length)].map((c) => [...s.banks, ...c].sort((a, b) => a - b));
    });
    for (const combo of cartesian(lists)) {
      const zones: Record<string, number[]> = {};
      def.zones.forEach((z, i) => (zones[z.key] = combo[i]));
      yield { zones };
    }
    return;
  }
  const d = mode.digit;
  if (d?.kind === 'positional') {
    for (const digits of cartesian(sel.positions)) yield { zones: {}, digits };
  } else if (d?.kind === 'fixedPositions') {
    const digits: (number | null)[] = def.positions.map(() => null);
    for (const p of sel.fixedPositions) digits[p] = sel.positions[p][0];
    yield { zones: {}, digits };
  } else if (d) {
    yield { zones: {}, digits: sel.groupDigits, group: d.kind === 'group3' ? 'zx3' : 'zx6' };
  }
}
