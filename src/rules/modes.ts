import { gameById, type GameDef, type GameId } from './games';

export interface ZoneRule {
  /** Allowed total of 胆码 + 拖码. */
  min: number;
  max: number;
  /** Allowed number of 胆码; absent means the zone has no 胆码. */
  banks?: [number, number];
}

export interface DigitRule {
  kind: 'positional' | 'group3' | 'group6' | 'fixedPositions';
  /** Number of positions the play uses. */
  positions: number;
  /** For fixedPositions: how many positions the user chooses. */
  chosen?: number;
}

export interface ModeDef {
  id: string;
  label: string;
  hint: string;
  zones?: Record<string, ZoneRule>;
  digit?: DigitRule;
}

const exact =
  (n: number): ZoneRule =>
  ({ min: n, max: n });
const atLeast =
  (n: number): ZoneRule =>
  ({ min: n, max: Number.POSITIVE_INFINITY });

export function modeAllowsBanks(mode: ModeDef): boolean {
  return !!mode.zones && Object.values(mode.zones).some((z) => z.banks !== undefined);
}

const KL8_MODE_NAMES = ['', '选一', '选二', '选三', '选四', '选五', '选六', '选七', '选八', '选九', '选十'];

/** 快乐8 modes depend on the play (number of picks). */
export function kl8ModeName(pick: number): string {
  return KL8_MODE_NAMES[pick] ?? '';
}

export function modesFor(game: GameDef, kl8Pick = 1): ModeDef[] {
  switch (game.id) {
    case 'ssq':
      return [
        { id: 'single', label: '单式', hint: '红球选 6 个，蓝球选 1 个', zones: { red: exact(6), blue: exact(1) } },
        { id: 'redComplex', label: '红球复式', hint: '红球选 7 个及以上，蓝球选 1 个', zones: { red: atLeast(7), blue: exact(1) } },
        { id: 'blueComplex', label: '蓝球复式', hint: '红球选 6 个，蓝球选 2 个及以上', zones: { red: exact(6), blue: atLeast(2) } },
        { id: 'fullComplex', label: '全复式', hint: '红球选 7 个及以上，蓝球选 2 个及以上', zones: { red: atLeast(7), blue: atLeast(2) } },
        {
          id: 'singleBankDrag',
          label: '单式胆拖',
          hint: '红球胆码 1–5 个，加拖码凑满 6 个；蓝球选 1 个',
          zones: { red: { min: 6, max: 6, banks: [1, 5] }, blue: exact(1) },
        },
        {
          id: 'complexBankDrag',
          label: '复式胆拖',
          hint: '红球胆码 1–5 个，拖码至少 2 个；蓝球可选多个',
          zones: { red: { min: 7, max: Number.POSITIVE_INFINITY, banks: [1, 5] }, blue: atLeast(1) },
        },
      ];
    case 'dlt':
      return [
        { id: 'single', label: '单式', hint: '前区选 5 个，后区选 2 个', zones: { front: exact(5), back: exact(2) } },
        { id: 'frontComplex', label: '前区复式', hint: '前区选 6 个及以上，后区选 2 个', zones: { front: atLeast(6), back: exact(2) } },
        { id: 'backComplex', label: '后区复式', hint: '前区选 5 个，后区选 3 个及以上', zones: { front: exact(5), back: atLeast(3) } },
        { id: 'fullComplex', label: '双区复式', hint: '前区选 6 个及以上，后区选 3 个及以上', zones: { front: atLeast(6), back: atLeast(3) } },
        {
          id: 'frontBankDrag',
          label: '前区胆拖',
          hint: '前区胆码 1–4 个，加拖码凑满 5 个；后区选 2 个',
          zones: { front: { min: 5, max: 5, banks: [1, 4] }, back: exact(2) },
        },
        {
          id: 'backBankDrag',
          label: '后区胆拖',
          hint: '前区选 5 个；后区胆码 1 个，加拖码凑满 2 个',
          zones: { front: exact(5), back: { min: 2, max: 2, banks: [1, 1] } },
        },
        {
          id: 'bothBankDrag',
          label: '双区胆拖',
          hint: '前区胆码 1–4 个、后区胆码 1 个，加拖码凑满应选个数',
          zones: { front: { min: 5, max: 5, banks: [1, 4] }, back: { min: 2, max: 2, banks: [1, 1] } },
        },
      ];
    case 'qlc':
      return [
        { id: 'single', label: '单式', hint: '选 7 个号码', zones: { main: exact(7) } },
        { id: 'complex', label: '复式', hint: '选 8–16 个号码', zones: { main: { min: 8, max: 16 } } },
        { id: 'bankDrag', label: '胆拖', hint: '胆码 1–6 个，加拖码凑满 7 个', zones: { main: { min: 7, max: 7, banks: [1, 6] } } },
      ];
    case 'kl8': {
      const n = kl8Pick;
      const list: ModeDef[] = [
        { id: 'single', label: '单式', hint: `从 1–80 中选 ${n} 个号码`, zones: { main: exact(n) } },
      ];
      if (n < 80) list.push({ id: 'complex', label: '复式', hint: `选 ${n + 1} 个及以上号码`, zones: { main: atLeast(n + 1) } });
      if (n >= 2)
        list.push({
          id: 'bankDrag',
          label: '胆拖',
          hint: `胆码 1–${n - 1} 个，加拖码凑满 ${n} 个`,
          zones: { main: { min: n, max: n, banks: [1, n - 1] } },
        });
      return list;
    }
    case 'fc3d':
      return [
        { id: 'danxuan', label: '单选', hint: '百、十、个位各选 1 个数字', digit: { kind: 'positional', positions: 3 } },
        { id: 'zx3', label: '组选3', hint: '选 1 个对子数字和 1 个不同数字', digit: { kind: 'group3', positions: 3 } },
        { id: 'zx6', label: '组选6', hint: '选 3 个互不相同的数字', digit: { kind: 'group6', positions: 3 } },
        { id: '1d', label: '1D', hint: '选定 1 个位置并选 1 个数字', digit: { kind: 'fixedPositions', positions: 3, chosen: 1 } },
        { id: '2d', label: '2D', hint: '选定 2 个位置并各选 1 个数字', digit: { kind: 'fixedPositions', positions: 3, chosen: 2 } },
      ];
    case 'pl3':
      return [
        { id: 'zhixuan', label: '直选', hint: '百、十、个位各选 1 个数字', digit: { kind: 'positional', positions: 3 } },
        { id: 'zx3', label: '组选3', hint: '选 1 个对子数字和 1 个不同数字', digit: { kind: 'group3', positions: 3 } },
        { id: 'zx6', label: '组选6', hint: '选 3 个互不相同的数字', digit: { kind: 'group6', positions: 3 } },
      ];
    case 'pl5':
      return [
        { id: 'single', label: '直选单式', hint: '五位各选 1 个数字', digit: { kind: 'positional', positions: 5 } },
        { id: 'positionalComplex', label: '直选定位复式', hint: '至少一位选择 2 个及以上数字', digit: { kind: 'positional', positions: 5 } },
      ];
    case 'qxc':
      return [
        { id: 'single', label: '单式', hint: '前六位各选 1 个数字，特别号选 1 个', digit: { kind: 'positional', positions: 7 } },
        { id: 'positionalComplex', label: '定位复式', hint: '至少一位选择 2 个及以上数字', digit: { kind: 'positional', positions: 7 } },
      ];
  }
}

export function modeById(gameId: GameId, modeId: string, kl8Pick = 1): ModeDef {
  const mode = modesFor(gameById(gameId), kl8Pick).find((m) => m.id === modeId);
  if (!mode) throw new Error(`Unknown mode ${modeId} for ${gameId}`);
  return mode;
}
