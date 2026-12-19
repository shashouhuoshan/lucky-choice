import type { CSSProperties } from 'react';
import type { GameDef, Zone } from '../rules/games';
import { modeAllowsBanks, type ModeDef } from '../rules/modes';
import type { Selection, ZoneSel } from '../engine/selection';

export type Marking = 'select' | 'prefer' | 'exclude';

interface BallProps {
  number: number;
  color: string;
  state: 'none' | 'drag' | 'bank';
  preferred: boolean;
  excluded: boolean;
  onToggle: () => void;
}

function Ball({ number, color, state, preferred, excluded, onToggle }: BallProps) {
  const cls = ['ball', state !== 'none' && 'is-on', state === 'bank' && 'is-bank', preferred && 'is-preferred', excluded && 'is-excluded'].filter(Boolean).join(' ');
  const label = `${number}${state === 'bank' ? '，胆码' : state === 'drag' ? '，已选' : ''}${excluded ? '，已排除' : ''}`;
  return (
    <button type="button" className={cls} style={{ '--ball': color } as CSSProperties} onClick={onToggle} aria-pressed={state !== 'none'} aria-label={label}>
      {String(number).padStart(2, '0')}
      {state === 'bank' && <span className="ball-tag">胆</span>}
      {preferred && state === 'none' && <span className="ball-dot" aria-hidden="true" />}
    </button>
  );
}

interface LottoBoardProps {
  zone: Zone;
  sel: ZoneSel;
  mode: ModeDef;
  preferred: number[];
  excluded: number[];
  marking: Marking;
  onToggle: (n: number) => void;
}

/** The number board of one pool zone. */
export function LottoBoard({ zone, sel, mode, preferred, excluded, marking, onToggle }: LottoBoardProps) {
  const numbers: number[] = [];
  for (let n = zone.min; n <= zone.max; n++) numbers.push(n);
  const maxBanks = mode.zones?.[zone.key]?.banks?.[1] ?? 0;
  return (
    <div className="board" role="group" aria-label={zone.label}>
      <div className="board-grid">
        {numbers.map((n) => (
          <Ball
            key={n}
            number={n}
            color={zone.color ?? '#3B4754'}
            state={sel.banks.includes(n) ? 'bank' : sel.drag.includes(n) ? 'drag' : 'none'}
            preferred={preferred.includes(n)}
            excluded={excluded.includes(n)}
            onToggle={() => onToggle(n)}
          />
        ))}
      </div>
      {marking === 'select' && modeAllowsBanks(mode) && <p className="hint">点击号码：未选 → 拖码 → 胆码 → 未选。{zone.label}最多 {maxBanks} 个胆码。</p>}
    </div>
  );
}

interface PadItem {
  value: number;
  label: string;
}

interface DigitPadProps {
  label: string;
  items: PadItem[];
  selected: number[];
  onPick: (value: number) => void;
  /** Several items can be selected at once. */
  multi: boolean;
  /** Most items that can be selected in multi mode. */
  max?: number;
}

function DigitPad({ label, items, selected, onPick, multi, max }: DigitPadProps) {
  return (
    <div className="digit-row" role="group" aria-label={label}>
      <span className="digit-label">{label}</span>
      {items.map((it) => {
        const on = selected.includes(it.value);
        const blocked = !on && (multi ? max !== undefined && selected.length >= max : false);
        return (
          <button key={it.value} type="button" className={['digit', on && 'is-on'].filter(Boolean).join(' ')} onClick={() => onPick(it.value)} aria-pressed={on} disabled={blocked}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

interface DigitBoardProps {
  game: GameDef;
  mode: ModeDef;
  sel: Selection;
  onChange: (next: Selection) => void;
}

const toggleIn = (list: number[], d: number) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d].sort((a, b) => a - b));
const digitItems = (min: number, max: number): PadItem[] => Array.from({ length: max - min + 1 }, (_, i) => ({ value: min + i, label: String(min + i) }));
const TEN = digitItems(0, 9);

/** The entry board of a digit game: positional pads, 组选 pads or 1D / 2D position picks. */
export function DigitBoard({ game, mode, sel, onChange }: DigitBoardProps) {
  const d = mode.digit;
  if (!d) return null;

  if (d.kind === 'positional') {
    const multi = mode.id !== 'single' && mode.id !== 'danxuan' && mode.id !== 'zhixuan';
    return (
      <div className="board">
        {game.positions.map((p, i) => (
          <DigitPad
            key={p.label}
            label={p.label}
            items={digitItems(p.min, p.max)}
            selected={sel.positions[i]}
            multi={multi}
            onPick={(v) => {
              const positions = sel.positions.map((x) => [...x]);
              positions[i] = multi ? toggleIn(positions[i], v) : [v];
              onChange({ ...sel, positions });
            }}
          />
        ))}
        <p className="hint">{multi ? '每位可选择多个数字，注数是各位所选数字个数的乘积。' : '每位选择 1 个数字。'}</p>
      </div>
    );
  }

  if (d.kind === 'group3') {
    const pair = sel.groupDigits[0];
    const single = sel.groupDigits[2];
    return (
      <div className="board">
        <DigitPad label="对子数字" items={TEN} selected={pair === undefined ? [] : [pair]} multi={false} onPick={(v) => onChange({ ...sel, groupDigits: [v, v, single === undefined || single === v ? (v === 0 ? 1 : 0) : single] })} />
        <DigitPad label="单数字" items={TEN.filter((it) => it.value !== pair)} selected={single === undefined ? [] : [single]} multi={false} onPick={(v) => onChange({ ...sel, groupDigits: [pair ?? 0, pair ?? 0, v] })} />
        <p className="hint">开奖号为对子，且三个数字与所选数字相同即中奖，顺序不限。</p>
      </div>
    );
  }

  if (d.kind === 'group6') {
    return (
      <div className="board">
        <DigitPad label="选 3 个数字" items={TEN} selected={sel.groupDigits} multi max={3} onPick={(v) => onChange({ ...sel, groupDigits: toggleIn(sel.groupDigits, v) })} />
        <p className="hint">开奖号三位数字互不相同，且与所选三个数字相同即中奖，顺序不限。</p>
      </div>
    );
  }

  // 1D / 2D: choose positions first, then one digit per chosen position.
  const chosen = d.chosen ?? 1;
  const positionItems: PadItem[] = game.positions.map((p, i) => ({ value: i, label: p.label }));
  return (
    <div className="board">
      <DigitPad
        label="选定位置"
        items={positionItems}
        selected={sel.fixedPositions}
        multi
        max={chosen}
        onPick={(v) => {
          const fixed = toggleIn(sel.fixedPositions, v);
          onChange({ ...sel, fixedPositions: fixed, positions: sel.positions.map((x, i) => (fixed.includes(i) ? x : [])) });
        }}
      />
      {sel.fixedPositions.map((i) => (
        <DigitPad key={i} label={`${game.positions[i].label}数字`} items={TEN} selected={sel.positions[i]} multi={false} onPick={(v) => onChange({ ...sel, positions: sel.positions.map((x, idx) => (idx === i ? [v] : x)) })} />
      ))}
      <p className="hint">先选定 {chosen} 个位置，再为每个位置选择 1 个数字。</p>
    </div>
  );
}
