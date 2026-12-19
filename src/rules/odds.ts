import { combBig } from '../engine/combinatorics';
import { gameById, jsonGame, kl8Combinations, type GameId } from './games';
import { tiersFor } from './tiers';

const hyper = (n: number, k: number) => Number(combBig(n, k));

/** P(exactly r of the player's `pick` numbers being among `drawn` drawn from `pool`). */
export function hypergeometric(pool: number, drawn: number, pick: number, r: number): number {
  return (hyper(pick, r) * hyper(pool - pick, drawn - r)) / hyper(pool, drawn);
}

/** Probability that a single bet matches any hit pattern of a tier (双色球 / 大乐透 / 七乐彩 / 7星彩). */
export function tierProbability(gameId: GameId, patterns: number[][]): number {
  return patterns.reduce((sum, p) => {
    if (gameId === 'ssq') return sum + hypergeometric(33, 6, 6, p[0]) * (p[1] ? 1 / 16 : 15 / 16);
    if (gameId === 'dlt') return sum + hypergeometric(35, 5, 5, p[0]) * hypergeometric(12, 2, 2, p[1]);
    if (gameId === 'qlc') return sum + qlcProbability(p[0], p[1] === 1);
    if (gameId === 'qxc') return sum + binomial6(p[0]) * (p[1] ? 1 / 15 : 14 / 15);
    return sum;
  }, 0);
}

/**
 * Probability of a single bet winning any prize, computed from combinations.
 * `fuyunActive` only matters for 双色球.
 */
export function overallWinRate(gameId: GameId, opts: { fuyunActive?: boolean; kl8Pick?: number } = {}): number {
  switch (gameId) {
    case 'ssq': {
      const pBlue = 1 / 16;
      return tiersFor('ssq', 'current')
        .filter((t) => !t.conditional || opts.fuyunActive)
        .reduce(
          (sum, t) =>
            sum +
            t.patterns.reduce((s, [r, b]) => s + hypergeometric(33, 6, 6, r) * (b ? pBlue : 1 - pBlue), 0),
          0,
        );
    }
    case 'dlt':
      return tiersFor('dlt', 'current').reduce(
        (sum, t) =>
          sum +
          t.patterns.reduce((s, [f, b]) => s + hypergeometric(35, 5, 5, f) * hypergeometric(12, 2, 2, b), 0),
        0,
      );
    case 'qlc':
      return tiersFor('qlc', 'current').reduce((sum, t) => sum + t.patterns.reduce((s, [k, sp]) => s + qlcProbability(k, sp === 1), 0), 0);
    case 'qxc': {
      const q = 1 / 15;
      return tiersFor('qxc', 'current').reduce(
        (sum, t) => sum + t.patterns.reduce((s, [h, sp]) => s + binomial6(h) * (sp ? q : 1 - q), 0),
        0,
      );
    }
    case 'kl8': {
      const pick = opts.kl8Pick ?? 10;
      const mode = (jsonGame('kl8').playModes ?? []).find((m) => m.pick === pick);
      return mode ? mode.prizes.reduce((s, pz) => s + hypergeometric(80, 20, pick, pz.match), 0) : 0;
    }
    case 'fc3d':
    case 'pl3':
    case 'pl5':
      return gameId === 'pl5' ? 1 / 100000 : 1 / 1000;
    default:
      return 0;
  }
}

/** P(exactly h of six independent positions match), each with probability 1/10. */
function binomial6(h: number): number {
  let c = 1;
  for (let i = 0; i < h; i++) c = (c * (6 - i)) / (i + 1);
  return c * Math.pow(0.1, h) * Math.pow(0.9, 6 - h);
}

/** 七乐彩: 7 basic + 1 special are drawn from 30. */
function qlcProbability(k: number, special: boolean): number {
  const total = hyper(30, 7);
  // The player's 7 numbers: k basic numbers, optionally the special number, the rest from the 22 undrawn numbers.
  const withSpecial = special ? hyper(22, 6 - k) * hyper(1, 1) : 0;
  const without = special ? 0 : hyper(22, 7 - k);
  return (hyper(7, k) * (withSpecial + without)) / total;
}

export function firstPrizeOdds(gameId: GameId, kl8Pick = 10): number {
  const g = gameById(gameId);
  if (gameId === 'kl8') return 1 / Number(kl8Combinations(kl8Pick));
  return 1 / g.totalCombinations;
}

export function firstPrizeCondition(gameId: GameId, kl8Pick = 10): string {
  switch (gameId) {
    case 'ssq':
      return '6 红 + 1 蓝';
    case 'dlt':
      return '前区 5 + 后区 2';
    case 'qlc':
      return '7 个基本号全中';
    case 'qxc':
      return '6 位 + 特别号全部对位';
    case 'kl8':
      return `选${['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][kl8Pick]}中${kl8Pick}`;
    case 'fc3d':
    case 'pl3':
      return '三位数字与顺序全对';
    default:
      return '五位数字与顺序全对';
  }
}
