import { TAX_RULE, gameById } from '../rules/games';
import { NEEDS_DATE_MESSAGE, UNSHIPPED_MESSAGE, resolveVersion, type VersionResolution } from '../rules/versions';
import type { DrawRecord } from './draw';
import { judgeBet, type RuntimeParams, type TierHit } from './judge';
import { expandSelection, roundMoney, type Selection } from './selection';

/** A simulated prize: a single value, or a range when a floating tier has no parameters. */
export type Money = { kind: 'value'; value: number } | { kind: 'range'; min: number; max: number };

export const value = (v: number): Money => ({ kind: 'value', value: roundMoney(v) });
export const zero: Money = value(0);

export const minOf = (m: Money) => (m.kind === 'value' ? m.value : m.min);
export const maxOf = (m: Money) => (m.kind === 'value' ? m.value : m.max);

export function addMoney(a: Money, b: Money): Money {
  if (a.kind === 'value' && b.kind === 'value') return value(a.value + b.value);
  return { kind: 'range', min: roundMoney(minOf(a) + minOf(b)), max: roundMoney(maxOf(a) + maxOf(b)) };
}

export function scaleMoney(m: Money, k: number): Money {
  return m.kind === 'value' ? value(m.value * k) : { kind: 'range', min: roundMoney(m.min * k), max: roundMoney(m.max * k) };
}

/** Simulated tax: prizes of one person, period and game combined; ≤ threshold tax-free, otherwise the full amount × rate. */
export function taxOf(total: number): number {
  return total > TAX_RULE.threshold ? roundMoney(total * TAX_RULE.rate) : 0;
}

/** After-tax amount. For a range, each bound is taxed on its own value. */
export function afterTaxMoney(total: Money): Money {
  if (total.kind === 'value') return value(total.value - taxOf(total.value));
  return { kind: 'range', min: roundMoney(total.min - taxOf(total.min)), max: roundMoney(total.max - taxOf(total.max)) };
}

export function taxMoney(total: Money): Money {
  return total.kind === 'value' ? value(taxOf(total.value)) : { kind: 'range', min: taxOf(minOf(total)), max: taxOf(maxOf(total)) };
}

/** Per-bet prize for a tier hit, applying floating parameters, caps, the guarantee floor and 追加. */
export function prizeMoney(hit: TierHit, params: RuntimeParams, append: boolean): Money {
  if (hit.type === 'fixed') return value(hit.amount ?? 0);
  const cap = hit.capPerBet ?? Number.POSITIVE_INFINITY;
  const capAppend = hit.capPerBetAppend ?? cap * 1.8;
  const floor = Math.min(hit.floor, cap);
  const p = params.floating[`${hit.gameId}:${hit.level}`];
  if (p && p.bets > 0) {
    let base = Math.min(p.pool / p.bets, cap);
    if (hit.periodTotalCap && base * p.bets > hit.periodTotalCap) base = hit.periodTotalCap / p.bets;
    if (base < floor) base = floor;
    return value(append ? Math.min(base * 1.8, capAppend) : base);
  }
  const top = append ? capAppend : cap;
  return { kind: 'range', min: roundMoney(Math.min(floor, top)), max: roundMoney(top) };
}

export interface SimulationRow {
  level: string;
  type: 'fixed' | 'floating';
  count: number;
  perBet: Money;
  subtotal: Money;
  rank: number;
}

export interface SimulationResult {
  version: VersionResolution;
  /** Set when the draw cannot be simulated because no shipped rule version applies. */
  blocked: string | null;
  /** Total number of single bets (before the multiplier). */
  bets: number;
  winningBets: number;
  rows: SimulationRow[];
  preTax: Money;
  tax: Money;
  afterTax: Money;
}

/**
 * Simulates selections against one draw: each selection is expanded into single bets, every
 * single bet is awarded only its highest matching tier, and all prizes are summed.
 */
export function simulateSelections(selections: Selection[], draw: DrawRecord, params: RuntimeParams): SimulationResult {
  const gameId = draw.gameId;
  const version = resolveVersion(gameId, draw.period, draw.date);
  const blocked =
    version.status === 'unshipped'
      ? UNSHIPPED_MESSAGE
      : version.status === 'needs-date'
        ? NEEDS_DATE_MESSAGE(gameById(gameId).name, gameId === 'kl8' ? '2025-12-29' : '2020-10-11')
        : null;
  const result: SimulationResult = { version, blocked, bets: 0, winningBets: 0, rows: [], preTax: zero, tax: zero, afterTax: zero };
  if (blocked) return result;
  const rows = new Map<string, SimulationRow>();
  for (const sel of selections) {
    if (sel.gameId !== gameId) continue;
    for (const bet of expandSelection(sel)) {
      result.bets++;
      const { hit } = judgeBet(gameId, version.versionId ?? 'current', bet, draw, params, { kl8Pick: sel.kl8Pick, modeId: sel.modeId });
      if (!hit) continue;
      result.winningBets++;
      const perBet = prizeMoney(hit, params, sel.append);
      const row = rows.get(hit.level) ?? { level: hit.level, type: hit.type, count: 0, perBet, subtotal: zero, rank: hit.rank };
      row.count++;
      row.subtotal = addMoney(row.subtotal, scaleMoney(perBet, sel.multiplier));
      rows.set(hit.level, row);
    }
  }
  result.rows = [...rows.values()].sort((a, b) => a.rank - b.rank);
  result.preTax = result.rows.reduce((sum, r) => addMoney(sum, r.subtotal), zero);
  result.tax = taxMoney(result.preTax);
  result.afterTax = afterTaxMoney(result.preTax);
  return result;
}

export function moneyText(m: Money): string {
  if (m.kind === 'value') return m.value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  return `${m.min.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} – ${m.max.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
}
