import { jsonGame, type GameId } from './games';

/** Hit counts that match a tier, in the game's analysis dimensions (see each game's pattern table). */
export type Pattern = number[];

export interface StructuredTier {
  level: string;
  /** Any of these hit patterns wins the tier. */
  patterns: Pattern[];
  type: 'fixed' | 'floating';
  /** Fixed amount with the pool below the pool threshold. */
  amount: number | null;
  /** Fixed amount when the pool is at or above the threshold (大乐透). */
  amountAbovePool: number | null;
  capPerBet: number | null;
  periodTotalCap: number | null;
  conditional: boolean;
  /** Guarantee floor: twice the amount of the next lower tier. */
  floor: number;
}

const SSQ_PATTERNS: number[][] = [[6, 1], [6, 0], [5, 1], [5, 0], [4, 1], [4, 0], [3, 1], [0, 1], [1, 1], [2, 1], [3, 0]];
const SSQ_GROUPS = [[0], [1], [2], [3, 4], [5, 6], [7, 8, 9], [10]];
const DLT_PATTERNS: number[][] = [[5, 2], [5, 1], [5, 0], [4, 2], [4, 1], [4, 0], [3, 2], [3, 1], [2, 2], [3, 0], [2, 1], [1, 2], [0, 2]];
const DLT_GROUPS = [[0], [1], [2, 3], [4], [5, 6], [7, 8], [9, 10, 11, 12]];
const QLC_PATTERNS: number[][] = [[7, 0], [6, 1], [6, 0], [5, 1], [5, 0], [4, 1], [4, 0]];
const QXC_PATTERNS: number[][] = [[6, 1], [6, 0], [5, 1], [5, 0], [4, 1], [4, 0], [3, 1], [3, 0], [2, 1], [1, 1], [0, 1]];
const QXC_GROUPS = [[0], [1], [2], [3, 4], [5, 6], [7, 8, 9, 10]];

/** 大乐透 before period 26014: nine tiers, from the Report's old/new comparison. */
const DLT_OLD: { level: string; patterns: number[][]; type: 'fixed' | 'floating'; amount: number | null }[] = [
  { level: '一等奖', patterns: [[5, 2]], type: 'floating', amount: null },
  { level: '二等奖', patterns: [[5, 1]], type: 'floating', amount: null },
  { level: '三等奖', patterns: [[4, 2]], type: 'fixed', amount: 10000 },
  { level: '四等奖', patterns: [[5, 0]], type: 'fixed', amount: 3000 },
  { level: '五等奖', patterns: [[4, 1]], type: 'fixed', amount: 300 },
  { level: '六等奖', patterns: [[3, 2]], type: 'fixed', amount: 200 },
  { level: '七等奖', patterns: [[4, 0]], type: 'fixed', amount: 100 },
  { level: '八等奖', patterns: [[3, 1], [2, 2]], type: 'fixed', amount: 15 },
  { level: '九等奖', patterns: [[3, 0], [2, 1], [1, 2], [0, 2]], type: 'fixed', amount: 5 },
];

const group = (patterns: number[][], groups: number[][]): Pattern[][] => groups.map((g) => g.map((i) => patterns[i]));

function withFloors(tiers: Omit<StructuredTier, 'floor'>[]): StructuredTier[] {
  const base = (t: Omit<StructuredTier, 'floor'>) => t.amount;
  const floors: number[] = tiers.map(() => 0);
  // Bottom-up: a floating tier's amount is itself unknown, so its floor stands in.
  for (let i = tiers.length - 2; i >= 0; i--) {
    const next = base(tiers[i + 1]) ?? floors[i + 1];
    floors[i] = 2 * next;
  }
  return tiers.map((t, i) => ({ ...t, floor: floors[i] }));
}

export function tiersFor(gameId: GameId, versionId: 'current' | 'pre-2026'): StructuredTier[] {
  if (gameId === 'dlt' && versionId === 'pre-2026') {
    return withFloors(
      DLT_OLD.map((t) => ({
        level: t.level,
        patterns: t.patterns,
        type: t.type,
        amount: t.amount,
        amountAbovePool: null,
        capPerBet: t.type === 'floating' ? (t.level === '一等奖' ? 10000000 : 5000000) : null,
        periodTotalCap: null,
        conditional: false,
      })),
    );
  }
  if (gameId === 'kl8' || gameId === 'fc3d' || gameId === 'pl3' || gameId === 'pl5') return [];
  const json = jsonGame(gameId);
  const all = json.prizeTiers ?? [];
  const keep = (i: number) => !(versionId === 'pre-2026' && all[i].conditional);
  const tiers = all.filter((_, i) => keep(i));
  const patterns: Pattern[][] =
    gameId === 'ssq' ? group(SSQ_PATTERNS, SSQ_GROUPS) : gameId === 'dlt' ? group(DLT_PATTERNS, DLT_GROUPS) : gameId === 'qlc' ? QLC_PATTERNS.map((p): Pattern[] => [[...p]]) : group(QXC_PATTERNS, QXC_GROUPS);
  const kept = patterns.filter((_, i) => keep(i));
  if (kept.length !== tiers.length || all.length !== patterns.length) throw new Error(`Tier table for ${gameId} does not match the rule config`);
  return withFloors(
    tiers.map((t, i) => ({
      level: t.level,
      patterns: kept[i],
      type: t.type === 'floating' ? 'floating' : 'fixed',
      amount: t.type === 'fixed' ? (t.amountBelow8Yi ?? t.amount ?? 0) : null,
      amountAbovePool: t.type === 'fixed' ? (t.amountAbove8Yi ?? null) : null,
      capPerBet: versionId === 'pre-2026' ? (t.level === '一等奖' ? 5000000 : (t.capPerBet ?? null)) : (t.capPerBet ?? null),
      periodTotalCap: versionId === 'pre-2026' ? null : (t.periodTotalCap ?? null),
      conditional: !!t.conditional,
    })),
  );
}
