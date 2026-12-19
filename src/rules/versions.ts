import type { GameId } from './games';

export type VersionStatus = 'current' | 'superseded' | 'unshipped' | 'needs-date';

export interface VersionResolution {
  status: VersionStatus;
  /** Rule version id used for simulation (`current`, `pre-2026`), null when none applies. */
  versionId: 'current' | 'pre-2026' | null;
  label: string;
}

export interface RuleVersionInfo {
  gameId: GameId;
  versionId: 'current' | 'pre-2026';
  label: string;
  source: string;
  /** First period the version applies to; absent when it is the only shipped version. */
  effectiveFromPeriod?: number;
  effectiveFromText: string;
}

/** Shipped rule versions, per game. Periods are compared as plain integers (双色球 2026014, 大乐透 26014). */
export const RULE_VERSIONS: RuleVersionInfo[] = [
  { gameId: 'ssq', versionId: 'pre-2026', label: '2026-02-01 前规则', source: '报告 §3、§5 新旧规则对照', effectiveFromText: '第 2026014 期之前' },
  { gameId: 'ssq', versionId: 'current', label: '2026-01-29 版规则', source: '中国福彩网《双色球游戏规则》', effectiveFromPeriod: 2026014, effectiveFromText: '第 2026014 期起（2026-02-01）' },
  { gameId: 'dlt', versionId: 'pre-2026', label: '2026-02-02 前规则（9 个奖级）', source: '报告 §4、§5 新旧规则对照', effectiveFromText: '第 26014 期之前' },
  { gameId: 'dlt', versionId: 'current', label: '2026-02 版规则（7 个奖级）', source: '中国体彩网，财综〔2025〕51 号', effectiveFromPeriod: 26014, effectiveFromText: '第 26014 期起（2026-02-02）' },
  { gameId: 'kl8', versionId: 'current', label: '2025-12-29 版规则', source: '中国福彩网《快乐8游戏规则》', effectiveFromText: '2025-12-29 起' },
  { gameId: 'qlc', versionId: 'current', label: '2021-11 版（含 2024-09-01 修正）', source: '中国福彩网《30选7 游戏规则》', effectiveFromText: '现行' },
  { gameId: 'fc3d', versionId: 'current', label: '现行规则', source: '中国福彩网《3D 游戏规则》及奖金表', effectiveFromText: '现行' },
  { gameId: 'pl3', versionId: 'current', label: '现行规则', source: '中国体彩网《排列3 游戏规则》', effectiveFromText: '现行' },
  { gameId: 'pl5', versionId: 'current', label: '现行规则', source: '中国体彩网《排列5 游戏规则》', effectiveFromText: '现行' },
  { gameId: 'qxc', versionId: 'current', label: '2020-10-11 版规则', source: '中国体彩网《7星彩游戏规则》', effectiveFromText: '2020-10-11 起' },
];

export const RULE_CHANGE_LOG: { date: string; title: string; text: string }[] = [
  { date: '2024-09-01', title: '彩票兑奖与适用税法口径统一', text: '一次中奖收入按同一人、同一期、同一游戏全部奖金合并计算；不超过 1 万元免税，超过 1 万元按全额的 20% 计征；兑付超过 3,000 元须实名登记。' },
  { date: '2025-12', title: '快乐8 规则修订', text: '选九中九由固定 30 万元改为浮动、封顶 25 万元，与选十中十共用浮动奖池；单期浮动奖总奖金封顶 1 亿元；当期奖金计提 57.5% 调整为 57%。' },
  { date: '2026-01-16', title: '中福彩中心、国家体彩中心同步发布规则变更公告', text: '依据财政部审批意见（大乐透：财综〔2025〕51 号），双色球与大乐透新规同时落地。' },
  { date: '2026-02-01 / 02-02', title: '双色球、大乐透施行新规', text: '双色球自第 2026014 期、大乐透自第 26014 期起：返奖率调整为 51%；双色球增设福运奖并对一、二等奖设单期总额封顶；大乐透 9 个奖级合并为 7 个，奖池达到 8 亿元时三至七等奖上浮。' },
  { date: '2026-07-05', title: '福运奖暂停', text: '第 2026075 期开奖后奖池降至 2.83 亿元，低于 3 亿元的停止门槛，福运奖自第 2026076 期起暂停，直至奖池重新达到 15 亿元。' },
];

const KL8_DATE = '2025-12-29';
const QXC_DATE = '2020-10-11';

/**
 * Picks the rule version for a draw by its period (and date where the Report gives only a date).
 * A draw older than every shipped version is never simulated with current rules.
 */
export function resolveVersion(gameId: GameId, period: string, date?: string): VersionResolution {
  const n = Number.parseInt(period, 10);
  const year = Number.isNaN(n) ? NaN : Math.floor(n / 1000);
  const before = (d: string | undefined, limit: string) => !!d && d < limit;
  switch (gameId) {
    case 'ssq':
      return !Number.isNaN(n) && n < 2026014
        ? { status: 'superseded', versionId: 'pre-2026', label: '2026-02-01 前规则' }
        : { status: 'current', versionId: 'current', label: '2026-01-29 版规则' };
    case 'dlt':
      return !Number.isNaN(n) && n < 26014
        ? { status: 'superseded', versionId: 'pre-2026', label: '2026-02-02 前规则（9 个奖级）' }
        : { status: 'current', versionId: 'current', label: '2026-02 版规则（7 个奖级）' };
    case 'kl8':
    case 'qxc': {
      const limit = gameId === 'kl8' ? KL8_DATE : QXC_DATE;
      const label = gameId === 'kl8' ? '2025-12-29 版规则' : '2020-10-11 版规则';
      const boundaryYear = gameId === 'kl8' ? 2025 : 2020;
      if (before(date, limit)) return { status: 'unshipped', versionId: null, label };
      if (date) return { status: 'current', versionId: 'current', label };
      if (year < boundaryYear) return { status: 'unshipped', versionId: null, label };
      if (year === boundaryYear) return { status: 'needs-date', versionId: null, label };
      return { status: 'current', versionId: 'current', label };
    }
    default:
      return { status: 'current', versionId: 'current', label: RULE_VERSIONS.find((v) => v.gameId === gameId)?.label ?? '现行规则' };
  }
}

export const UNSHIPPED_MESSAGE = '该期适用的规则版本未收录，无法模拟。本应用不会用现行规则回算历史开奖。';
export const NEEDS_DATE_MESSAGE = (gameName: string, limit: string) =>
  `请补填开奖日期后再模拟：${gameName}在 ${limit} 前后的开奖适用不同规则，仅凭期号无法判断。`;
