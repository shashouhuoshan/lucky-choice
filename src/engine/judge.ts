import { gameById, jsonGame, type GameId } from '../rules/games';
import { tiersFor, type StructuredTier } from '../rules/tiers';
import type { DrawRecord } from './draw';
import type { SingleBet } from './selection';

export interface FloatingParams {
  /** Prize pool of the tier for the period, in CNY. */
  pool: number;
  /** Number of winning bets of the tier in the period. */
  bets: number;
}

/** Runtime parameters the user enters for the simulated period. */
export interface RuntimeParams {
  /** 双色球 福运奖 switch. Off by default (as of 2026-11-29). */
  fuyunActive: boolean;
  /** 大乐透 pool ≥ 8 亿 switch. */
  poolAbove8Yi: boolean;
  /** 福彩3D province promotion overrides. */
  fc3dOverrides: { danxuan?: number; zx3?: number; zx6?: number };
  /** Floating tier parameters, keyed `${gameId}:${level}`. */
  floating: Record<string, FloatingParams>;
}

export function defaultParams(gameId: GameId): RuntimeParams {
  const active = gameId === 'ssq' ? !!(jsonGame('ssq').specialRules?.fuyunPrize as { active?: boolean } | undefined)?.active : false;
  return { fuyunActive: active, poolAbove8Yi: false, fc3dOverrides: {}, floating: {} };
}

export interface TierHit {
  gameId: GameId;
  level: string;
  type: 'fixed' | 'floating';
  /** Fixed amount; null for floating tiers. */
  amount: number | null;
  capPerBet: number | null;
  /** Per-bet cap with 大乐透 追加 (first prize). */
  capPerBetAppend: number | null;
  periodTotalCap: number | null;
  floor: number;
  /** Position in the game's high-to-low tier order. */
  rank: number;
}

export interface BetResult {
  /** Human-readable match detail, e.g. "命中 4+1". */
  detail: string;
  hit: TierHit | null;
}

const fromTier = (gameId: GameId, t: StructuredTier, amount: number | null, rank: number): TierHit => ({
  gameId,
  level: t.level,
  type: t.type,
  amount,
  capPerBet: t.capPerBet,
  capPerBetAppend: null,
  periodTotalCap: t.periodTotalCap,
  floor: t.floor,
  rank,
});

const hitsIn = (bet: number[] | undefined, drawn: number[] | undefined) => (bet ?? []).filter((n) => (drawn ?? []).includes(n)).length;

export interface JudgeContext {
  /** 快乐8 play: number of picked numbers. */
  kl8Pick: number;
  /** 福彩3D / 排列3 play id (danxuan / zhixuan / zx3 / zx6 / 1d / 2d). */
  modeId: string;
}

const matchesPattern = (patterns: number[][], hits: number[]) => patterns.some((p) => p.length === hits.length && p.every((v, i) => v === hits[i]));

function patternHit(gameId: 'ssq' | 'dlt' | 'qlc' | 'qxc', versionId: 'current' | 'pre-2026', hits: number[], params: RuntimeParams): TierHit | null {
  const tiers = tiersFor(gameId, versionId);
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    if (t.conditional && !params.fuyunActive) continue;
    if (!matchesPattern(t.patterns, hits)) continue;
    const amount = t.type === 'fixed' ? (t.amountAbovePool !== null && params.poolAbove8Yi ? t.amountAbovePool : t.amount) : null;
    return fromTier(gameId, t, amount, i);
  }
  return null;
}

const digitsOf = (bet: SingleBet) => bet.digits ?? [];
const sameMultiset = (a: number[], b: number[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const isPair = (d: number[]) => new Set(d).size === 2;

/** Judges one single bet against a draw. Each bet is awarded only its highest matching tier. */
export function judgeBet(gameId: GameId, versionId: 'current' | 'pre-2026', bet: SingleBet, draw: DrawRecord, params: RuntimeParams, ctx: JudgeContext): BetResult {
  switch (gameId) {
    case 'ssq':
    case 'dlt':
    case 'qlc': {
      const hits = gameById(gameId).zones.map((z) => hitsIn(bet.zones[z.key], draw.zones[z.key]));
      if (gameId === 'qlc') hits.push(hitsIn(bet.zones.main, draw.zones.special));
      const hit = patternHit(gameId, versionId, hits, params);
      return { detail: `命中 ${hits.join('+')}`, hit };
    }
    case 'qxc': {
      const d = digitsOf(bet);
      const hits = d.slice(0, 6).filter((v, i) => v === draw.digits[i]).length;
      const special = d[6] === draw.digits[6] ? 1 : 0;
      const hit = patternHit('qxc', versionId, [hits, special], params);
      return { detail: `对位 ${hits}+${special}`, hit };
    }
    case 'kl8': {
      const mode = jsonGame('kl8').playModes?.find((m) => m.pick === ctx.kl8Pick);
      const m = hitsIn(bet.zones.main, draw.zones.main);
      const prize = mode?.prizes.find((p) => p.match === m);
      const rank = mode ? mode.prizes.findIndex((p) => p.match === m) : -1;
      if (!mode || !prize) return { detail: `命中 ${m} 个`, hit: null };
      const floating = prize.amount === null;
      return {
        detail: `命中 ${m} 个`,
        hit: {
          gameId: 'kl8',
          level: `${mode.mode}中${['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][m]}`,
          type: floating ? 'floating' : 'fixed',
          amount: prize.amount ?? null,
          capPerBet: floating ? (prize.cap ?? null) : null,
          capPerBetAppend: null,
          periodTotalCap: floating ? 100000000 : null,
          floor: floating ? 2 * (mode.prizes.find((p) => p.match === m - 1)?.amount ?? 0) : 0,
          rank,
        },
      };
    }
    default:
      return judgeDigitPlay(gameId, ctx.modeId, bet, draw, params);
  }
}

function digitTier(gameId: 'fc3d' | 'pl3' | 'pl5', level: string, amount: number, rank: number): TierHit {
  return { gameId, level, type: 'fixed', amount, capPerBet: null, capPerBetAppend: null, periodTotalCap: null, floor: 0, rank };
}

function judgeDigitPlay(gameId: 'fc3d' | 'pl3' | 'pl5', modeId: string, bet: SingleBet, draw: DrawRecord, params: RuntimeParams): BetResult {
  const d = digitsOf(bet);
  const winning = draw.digits;
  const levelAmount = (level: string) => jsonGame(gameId).prizeTiers?.find((t) => t.level === level)?.amount ?? null;
  const win = (level: string, fallbackRank: number, override?: number) => ({
    detail: `${level}`,
    hit: digitTier(gameId, level, override ?? levelAmount(level) ?? 0, fallbackRank),
  });
  if (gameId === 'pl5') {
    return d.length === 5 && d.every((v, i) => v === winning[i]) ? win('一等奖', 0) : { detail: '未全部对位', hit: null };
  }
  if (modeId === 'danxuan' || modeId === 'zhixuan') {
    const level = modeId === 'danxuan' ? '单选' : '直选';
    return d.every((v, i) => v === winning[i]) ? win(level, 0, gameId === 'fc3d' ? params.fc3dOverrides.danxuan : undefined) : { detail: '未按位全对', hit: null };
  }
  if (modeId === 'zx3' || modeId === 'zx6') {
    const zx3 = modeId === 'zx3';
    const fits = zx3 ? isPair(winning) : new Set(winning).size === 3;
    if (!fits || !sameMultiset(d.filter((v): v is number => v !== null), winning)) return { detail: '号码不匹配', hit: null };
    const level = zx3 ? '组选3' : '组选6';
    const rank = zx3 ? 1 : 2;
    return win(level, rank, gameId === 'fc3d' ? (zx3 ? params.fc3dOverrides.zx3 : params.fc3dOverrides.zx6) : undefined);
  }
  // 1D / 2D (福彩3D)
  const specified = d.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
  const all = specified.length > 0 && specified.every((i) => d[i] === winning[i]);
  const level = specified.length === 1 ? '1D' : '2D';
  return all ? win(level, specified.length === 1 ? 3 : 4) : { detail: '所选位置未全对', hit: null };
}
