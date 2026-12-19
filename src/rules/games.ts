import rulesJson from '../../lottery-rules.json';
import type { GameJson, RulesConfig, Zone } from './types';
export type { Zone } from './types';

/** The rule data source, loaded unchanged from the repository root. */
export const rulesConfig = rulesJson as unknown as RulesConfig;

export const GAME_IDS = ['ssq', 'dlt', 'qlc', 'kl8', 'fc3d', 'pl3', 'pl5', 'qxc'] as const;
export type GameId = (typeof GAME_IDS)[number];
export type GameFamily = 'lotto' | 'kl8' | 'digits';

export const ISSUER_URL: Record<string, string> = {
  福彩: 'https://www.cwl.gov.cn',
  体彩: 'https://www.lottery.gov.cn',
};

export interface PositionDef {
  label: string;
  min: number;
  max: number;
}

export interface GameDef {
  id: GameId;
  name: string;
  issuer: string;
  family: GameFamily;
  category: string;
  status: string;
  pricePerBet: number;
  appendPerBet?: number;
  zones: Zone[];
  positions: PositionDef[];
  drawDays: string[];
  drawTime?: string;
  salesCutoff?: string;
  multiplier?: { min: number; max: number };
  maxTicketAmount?: number;
  maxTicketAmountWithAppend?: number;
  maxBetsPerTicket?: number;
  totalCombinations: number;
  officialUrl: string;
}

const POSITION_LABELS: Record<string, PositionDef[]> = {
  fc3d: [
    { label: '百位', min: 0, max: 9 },
    { label: '十位', min: 0, max: 9 },
    { label: '个位', min: 0, max: 9 },
  ],
  pl3: [
    { label: '百位', min: 0, max: 9 },
    { label: '十位', min: 0, max: 9 },
    { label: '个位', min: 0, max: 9 },
  ],
  pl5: [
    { label: '万位', min: 0, max: 9 },
    { label: '千位', min: 0, max: 9 },
    { label: '百位', min: 0, max: 9 },
    { label: '十位', min: 0, max: 9 },
    { label: '个位', min: 0, max: 9 },
  ],
  qxc: [
    { label: '第1位', min: 0, max: 9 },
    { label: '第2位', min: 0, max: 9 },
    { label: '第3位', min: 0, max: 9 },
    { label: '第4位', min: 0, max: 9 },
    { label: '第5位', min: 0, max: 9 },
    { label: '第6位', min: 0, max: 9 },
    { label: '特别号', min: 0, max: 14 },
  ],
};

function totalCombinations(id: string): number {
  switch (id) {
    case 'ssq':
      return 17721088;
    case 'dlt':
      return 21425712;
    case 'qlc':
      return 2035800;
    case 'qxc':
      return 15000000;
    case 'pl5':
      return 100000;
    case 'pl3':
    case 'fc3d':
      return 1000;
    default:
      return 0; // 快乐8 depends on the play mode; see kl8Combinations()
  }
}

/** Total number of single bets for a 快乐8 play mode: C(80, pick). */
export function kl8Combinations(pick: number): bigint {
  let r = 1n;
  for (let i = 1; i <= pick; i++) r = (r * BigInt(80 - pick + i)) / BigInt(i);
  return r;
}

function toDef(g: GameJson): GameDef {
  const id = g.id as GameId;
  const family: GameFamily = id === 'kl8' ? 'kl8' : ['ssq', 'dlt', 'qlc'].includes(id) ? 'lotto' : 'digits';
  const limit = g.maxTicketAmount;
  const maxTicketAmount = typeof limit === 'number' ? limit : limit?.basic;
  const supplement: Partial<GameDef> = id === 'qlc' ? { multiplier: { min: 2, max: 99 }, maxTicketAmount: 20000 } : {};
  return {
    id,
    name: g.name,
    issuer: g.issuer,
    family,
    category: g.category,
    status: g.status ?? '现行',
    pricePerBet: g.pricePerBet ?? 2,
    appendPerBet: g.appendPerBet,
    zones: g.zones.filter((z) => z.positions === undefined),
    positions: POSITION_LABELS[id] ?? [],
    drawDays: g.drawDays ?? [],
    drawTime: g.drawTime,
    salesCutoff: g.salesCutoff,
    multiplier: g.multiplier ?? supplement.multiplier,
    maxTicketAmount: maxTicketAmount ?? supplement.maxTicketAmount,
    maxTicketAmountWithAppend: typeof limit === 'object' ? limit.basicPlusAppend : undefined,
    maxBetsPerTicket: g.maxBetsPerTicket,
    totalCombinations: g.totalCombinations ?? totalCombinations(id),
    officialUrl: ISSUER_URL[g.issuer] ?? 'https://www.gov.cn',
  };
}

export const GAMES: GameDef[] = rulesConfig.games
  .filter((g) => (GAME_IDS as readonly string[]).includes(g.id))
  .sort((a, b) => (GAME_IDS as readonly string[]).indexOf(a.id) - (GAME_IDS as readonly string[]).indexOf(b.id))
  .map(toDef);

export function gameById(id: string): GameDef {
  const g = GAMES.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown game: ${id}`);
  return g;
}

export function jsonGame(id: GameId): GameJson {
  const g = rulesConfig.games.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown game in rules config: ${id}`);
  return g;
}

/** Games covered by the Report that have no number-selection step. */
export const OUT_OF_SCOPE_GAMES: { name: string; issuer: string; reason: string; url: string }[] = [
  { name: '竞彩足球 / 竞彩篮球', issuer: '体彩', reason: '竞猜型，选择的是比赛结果选项，没有可选号码', url: ISSUER_URL.体彩 },
  { name: '传统足彩', issuer: '体彩', reason: '竞猜型，选择的是比赛结果选项，没有可选号码', url: ISSUER_URL.体彩 },
  { name: '刮刮乐（即开型福彩）', issuer: '福彩', reason: '即开即兑，没有选号环节', url: ISSUER_URL.福彩 },
  { name: '顶呱刮（即开型体彩）', issuer: '体彩', reason: '即开即兑，没有选号环节', url: ISSUER_URL.体彩 },
  { name: '东方6+1 等地方福彩', issuer: '福彩', reason: '地方玩法，规则各自成文，本应用未收录', url: ISSUER_URL.福彩 },
];

export const DATA_AS_OF = rulesConfig.meta.dataAsOf;
export const CLAIM_PERIOD_DAYS = rulesConfig.compliance.claimPeriodDays;
export const TAX_RULE = rulesConfig.compliance.taxRule;
