import { useState } from 'react';
import { gameById, type Zone } from '../rules/games';
import { kl8ModeName, modeById, modesFor } from '../rules/modes';
import { amountOf, betCount, limitWarning, validateSelection, type Selection } from '../engine/selection';
import { MAX_ATTEMPTS, filterZone, generateTickets, type Range } from '../engine/generate';
import { fmt, isEmptySelection, modeLabel, selectionText, ticketLine, validTickets } from '../engine/format';
import { listDraws } from '../storage/draws';
import { STRATEGIES, STRATEGY_GAMES, strategyWeights, type Strategy } from '../engine/strategies';
import { newPickSet, type PickSet } from '../storage/pickset';
import { DigitBoard, LottoBoard, type Marking } from '../components/Boards';
import { GameTabs, PageTitle, type Page } from '../components/Common';

interface PickerProps {
  pick: PickSet;
  setPick: (next: PickSet) => void;
  go: (page: Page) => void;
}

const MARKINGS: { id: Marking; label: string }[] = [
  { id: 'select', label: '选号' },
  { id: 'prefer', label: '标记偏好' },
  { id: 'exclude', label: '排除号码' },
];

/** Click cycle on a pool board: unselected → 拖码 → 胆码 (when allowed) → unselected. */
function cycleZone(sel: Selection, zoneKey: string, n: number): Selection {
  const rule = modeById(sel.gameId, sel.modeId, sel.kl8Pick).zones?.[zoneKey];
  const z = sel.zones[zoneKey] ?? { banks: [], drag: [] };
  let banks = z.banks.filter((x) => x !== n);
  let drag = z.drag.filter((x) => x !== n);
  if (z.banks.includes(n)) {
    // back to unselected
  } else if (z.drag.includes(n)) {
    if ((rule?.banks?.[1] ?? 0) > banks.length) banks = [...banks, n].sort((a, b) => a - b);
    else drag = [...drag, n].sort((a, b) => a - b);
  } else {
    drag = [...drag, n].sort((a, b) => a - b);
  }
  return { ...sel, zones: { ...sel.zones, [zoneKey]: { banks, drag } } };
}

function RangeField({ label, value, defaults, onChange }: { label: string; value: Range | null; defaults: Range; onChange: (next: Range | null) => void }) {
  const current = value ?? defaults;
  return (
    <label className="range-field">
      <input type="checkbox" checked={value !== null} onChange={(e) => onChange(e.target.checked ? defaults : null)} />
      <span>{label}</span>
      <input type="number" className="num" value={current[0]} min={0} onChange={(e) => onChange([Math.max(0, Number(e.target.value) || 0), current[1]])} disabled={value === null} aria-label={`${label}最小值`} />
      <span>至</span>
      <input type="number" className="num" value={current[1]} min={0} onChange={(e) => onChange([current[0], Math.max(0, Number(e.target.value) || 0)])} disabled={value === null} aria-label={`${label}最大值`} />
    </label>
  );
}

export function Picker({ pick, setPick, go }: PickerProps) {
  const [marking, setMarking] = useState<Marking>('select');
  const [count, setCount] = useState(5);
  const [showFilters, setShowFilters] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<Strategy>('uniform');
  const [lookback, setLookback] = useState(30);

  const game = gameById(pick.gameId);
  const modes = modesFor(game, pick.kl8Pick);
  const mode = modes.find((m) => m.id === pick.modeId) ?? modes[0];
  const manual = pick.tickets[0];
  const errors = isEmptySelection(manual) ? [] : validateSelection(manual);
  const valid = validTickets(pick.tickets);
  const bets = valid.reduce((s, t) => s + betCount(t), 0);
  const amount = valid.reduce((s, t) => s + amountOf(t), 0);
  const warnings = [...new Set(pick.tickets.flatMap((t) => (isEmptySelection(t) ? [] : [limitWarning(t)]).filter((w): w is string => w !== null)))];
  const history = STRATEGY_GAMES.includes(game.id) ? listDraws(game.id) : [];
  const latest = history.at(-1);
  const latestDraw = latest?.zones;

  const updateManual = (next: Selection) => setPick({ ...pick, tickets: [next, ...pick.tickets.slice(1)] });
  const syncSettings = (patch: Partial<PickSet>) => {
    const tickets = pick.tickets.map((t) => ({ ...t, multiplier: patch.multiplier ?? t.multiplier, append: patch.append ?? t.append }));
    setPick({ ...pick, ...patch, tickets });
  };

  const toggleNumber = (zone: Zone, n: number) => {
    if (marking === 'prefer') {
      const list = pick.preferred[zone.key] ?? [];
      const next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n];
      setPick({ ...pick, preferred: { ...pick.preferred, [zone.key]: next } });
    } else if (marking === 'exclude') {
      const list = pick.filters.excluded[zone.key] ?? [];
      const next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n];
      setPick({ ...pick, filters: { ...pick.filters, excluded: { ...pick.filters.excluded, [zone.key]: next } } });
    } else {
      updateManual(cycleZone(manual, zone.key, n));
    }
  };

  const generate = (weighted: boolean) => {
    const filters = { ...pick.filters };
    if (!latestDraw) filters.maxRepeat = null;
    const result = generateTickets({ ...manual, multiplier: pick.multiplier, append: pick.append }, count, {
      preferred: weighted ? pick.preferred : {},
      filters,
      latestDraw,
      fixedPositions: manual.fixedPositions,
      ...(strategy !== 'uniform' && history.length > 0 ? { weights: strategyWeights(game.id, { strategy, draws: history, lookback }) } : {}),
    });
    if (!result) {
      setNotice(`条件过严，未找到符合条件的号码，请放宽条件（已尝试 ${MAX_ATTEMPTS.toLocaleString('zh-CN')} 次）。`);
      return;
    }
    setNotice(`已生成 ${result.length} 注号码。`);
    setPick({ ...pick, filters, tickets: [...pick.tickets, ...result] });
  };

  const setMultiplier = (value: number) => {
    const max = game.multiplier?.max ?? 1;
    syncSettings({ multiplier: Math.max(1, Math.min(max, Math.floor(value) || 1)) });
  };

  const exportText = () => valid.map(ticketLine).join('\n');

  const copy = async () => {
    const text = exportText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('号码已复制到剪贴板。');
    } catch {
      setNotice('浏览器未允许访问剪贴板，请改用下载。');
    }
  };

  const download = () => {
    const text = exportText();
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `选号-${game.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const f = pick.filters;
  const hasFilters = game.family !== 'digits';
  // Digit games have no pool zone, so numeric filters do not apply to them.
  const filterZoneDef = hasFilters ? filterZone(game) : null;
  const pickCount = filterZoneDef?.pick ?? pick.kl8Pick;
  const digitMode = mode.digit;
  const canRepeat = !!latestDraw;

  return (
    <>
      <PageTitle title="选号">号码由本机随机生成或手动选择，仅用于整理号码，不构成任何建议。</PageTitle>
      <GameTabs
        value={game.id}
        onChange={(id) => {
          setNotice(null);
          setPick(newPickSet(id));
        }}
      />
      <div className="mode-bar">
        {game.id === 'kl8' && (
          <div className="chip-row" role="group" aria-label="快乐8玩法">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className={['chip', pick.kl8Pick === n && 'is-active'].filter(Boolean).join(' ')} onClick={() => setPick(newPickSet('kl8', 'single', n))} aria-pressed={pick.kl8Pick === n}>
                {kl8ModeName(n)}
              </button>
            ))}
          </div>
        )}
        <div className="chip-row" role="group" aria-label="选号方式">
          {modes.map((m) => (
            <button key={m.id} type="button" className={['chip', mode.id === m.id && 'is-active'].filter(Boolean).join(' ')} onClick={() => setPick(newPickSet(game.id, m.id, pick.kl8Pick))} aria-pressed={mode.id === m.id}>
              {m.label}
            </button>
          ))}
        </div>
        <p className="hint">{mode.hint}</p>
      </div>

      <div className="picker-layout">
        <div className="picker-main">
          {hasFilters && (
            <div className="segmented" role="group" aria-label="点击号码的操作">
              {MARKINGS.map((m) => (
                <button key={m.id} type="button" className={marking === m.id ? 'is-active' : ''} onClick={() => setMarking(m.id)} aria-pressed={marking === m.id}>
                  {m.label}
                </button>
              ))}
            </div>
          )}
          {marking === 'prefer' && <p className="hint">带圆点的号码为偏好号码。加权只改变生成概率，不影响中奖概率。</p>}
          {game.family === 'digits' ? (
            digitMode && <DigitBoard game={game} mode={mode} sel={manual} onChange={updateManual} />
          ) : (
            game.zones.map((zone) => <LottoBoard key={zone.key} zone={zone} sel={manual.zones[zone.key]} mode={mode} preferred={pick.preferred[zone.key] ?? []} excluded={pick.filters.excluded[zone.key] ?? []} marking={marking} onToggle={(n) => toggleNumber(zone, n)} />)
          )}
          {errors.length > 0 && (
            <div className="notice error" role="alert">
              {errors.join('；')}
            </div>
          )}

          <section className="panel">
            <h2>生成号码</h2>
            <div className="row">
              <label>
                生成
                <input type="number" className="num" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, Math.floor(Number(e.target.value) || 1))))} /> 注
              </label>
              <button type="button" className="btn primary" onClick={() => generate(false)}>
                机选
              </button>
              {STRATEGY_GAMES.includes(game.id) && (
                <label>
                  机选方式
                  <select value={strategy} onChange={(e) => setStrategy(e.target.value as Strategy)} disabled={history.length === 0}>
                    {STRATEGIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {STRATEGY_GAMES.includes(game.id) && strategy !== 'uniform' && (
                <label>
                  统计最近
                  <input type="number" className="num" min={1} max={Math.max(1, history.length)} value={Math.min(lookback, Math.max(1, history.length))} onChange={(e) => setLookback(Math.max(1, Number(e.target.value) || 1))} /> 期
                </label>
              )}
              {hasFilters && (
                <button type="button" className="btn" onClick={() => generate(true)}>
                  加权机选
                </button>
              )}
              {hasFilters && (
                <button type="button" className="btn" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
                  条件过滤
                </button>
              )}
            </div>
            {hasFilters && showFilters && (
              <div className="filters">
                <p className="muted">奇偶比、大小比、和值与连号针对所选号码区；大小以 {filterZoneDef?.label}范围的中点划分，{filterZoneDef ? isBigHint(filterZoneDef) : ''}。</p>
                <label className="range-field">
                  <span>号码区</span>
                  <select value={f.zone} onChange={(e) => setPick({ ...pick, filters: { ...f, zone: e.target.value } })}>
                    {game.zones.filter((z) => (z.pick ?? pick.kl8Pick) >= 2).map((z) => (
                      <option key={z.key} value={z.key}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </label>
                <RangeField label="奇偶比（奇数个数）" value={f.odd} defaults={[0, pickCount]} onChange={(odd) => setPick({ ...pick, filters: { ...f, odd } })} />
                <RangeField label="大小比（大号个数）" value={f.big} defaults={[0, pickCount]} onChange={(big) => setPick({ ...pick, filters: { ...f, big } })} />
                <RangeField label="和值区间" value={f.sum} defaults={[pickCount * (filterZoneDef?.min ?? 0), pickCount * (filterZoneDef?.max ?? 0)]} onChange={(sum) => setPick({ ...pick, filters: { ...f, sum } })} />
                <RangeField label="最长连号" value={f.maxRun === null ? null : [0, f.maxRun]} defaults={[0, pickCount]} onChange={(r) => setPick({ ...pick, filters: { ...f, maxRun: r ? r[1] : null } })} />
                <label className="range-field">
                  <input type="checkbox" checked={f.maxRepeat !== null} disabled={!canRepeat} onChange={(e) => setPick({ ...pick, filters: { ...f, maxRepeat: e.target.checked ? pickCount : null } })} />
                  <span>与上期重号不超过</span>
                  <input type="number" className="num" min={0} value={f.maxRepeat ?? pickCount} max={pickCount} disabled={f.maxRepeat === null || !canRepeat} onChange={(e) => setPick({ ...pick, filters: { ...f, maxRepeat: Math.max(0, Math.min(pickCount, Number(e.target.value) || 0)) } })} aria-label="与上期重号上限" />
                  <span>个</span>
                </label>
                {!canRepeat && <p className="hint">尚未记录{game.name}的开奖结果，“与上期重号”条件暂不可用。可先在“开奖记录”中录入。</p>}
                <p className="hint">排除号码：切换上方“排除号码”后点击号码板上的号码。</p>
              </div>
            )}
            {STRATEGY_GAMES.includes(game.id) && strategy !== 'uniform' && (
              <p className="hint">
                {STRATEGIES.find((s) => s.id === strategy)?.hint}统计来自已录入的 {history.length} 期开奖。开奖各期相互独立，机选方式只改变号码的入选概率，不改变中奖概率。可在“统计”页用历史回测比较各种方式。
              </p>
            )}
            {STRATEGY_GAMES.includes(game.id) && history.length === 0 && <p className="hint">录入或抓取{game.name}的开奖记录后，可以按历史统计偏好机选。</p>}
            {notice && (
              <p className="notice" role="status">
                {notice}
              </p>
            )}
          </section>

          <section className="panel">
            <h2>号码清单</h2>
            {pick.tickets.length === 1 && isEmptySelection(manual) ? (
              <p className="muted">在号码板上选择号码，或点击“机选”生成。</p>
            ) : (
              <ol className="ticket-list">
                {!isEmptySelection(manual) && (
                  <li>
                    <span className="ticket-source">手选</span>
                    <span className="ticket-text">
                      {modeLabel(manual)} {selectionText(manual)}
                    </span>
                    <span className="ticket-meta">{errors.length ? '未完成' : `${fmt(betCount(manual))} 注`}</span>
                    <button type="button" className="link-btn" onClick={() => setPick({ ...pick, tickets: [emptyLike(manual), ...pick.tickets.slice(1)] })}>
                      清空
                    </button>
                  </li>
                )}
                {pick.tickets.slice(1).map((t, i) => (
                  <li key={i}>
                    <span className="ticket-source">机选</span>
                    <span className="ticket-text">{selectionText(t)}</span>
                    <span className="ticket-meta">{fmt(betCount(t))} 注</span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setPick({ ...pick, tickets: pick.tickets.filter((_, idx) => idx !== i + 1) })}
                    >
                      移除
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="picker-side">
          <div className="panel sticky">
            <h2>注数与金额</h2>
            <dl className="totals">
              <div>
                <dt>彩种</dt>
                <dd>{game.name}</dd>
              </div>
              <div>
                <dt>选号方式</dt>
                <dd>{modeLabel(manual)}</dd>
              </div>
              <div>
                <dt>有效号码</dt>
                <dd>{valid.length} 组</dd>
              </div>
              <div>
                <dt>注数</dt>
                <dd className="big">{fmt(bets)}</dd>
              </div>
              <div>
                <dt>单注价格</dt>
                <dd>{fmt(game.pricePerBet + (pick.append ? (game.appendPerBet ?? 0) : 0))} 元</dd>
              </div>
              <div>
                <dt>倍数</dt>
                <dd>
                  {game.multiplier ? (
                    <input type="number" className="num" min={1} max={game.multiplier.max} value={pick.multiplier} onChange={(e) => setMultiplier(Number(e.target.value))} aria-label="倍数" />
                  ) : (
                    '不设倍数'
                  )}
                </dd>
              </div>
              {game.appendPerBet && (
                <div>
                  <dt>追加</dt>
                  <dd>
                    <label>
                      <input type="checkbox" checked={pick.append} onChange={(e) => syncSettings({ append: e.target.checked })} /> 每注加 {game.appendPerBet} 元
                    </label>
                  </dd>
                </div>
              )}
              <div>
                <dt>金额</dt>
                <dd className="big">
                  {fmt(amount)} 元
                </dd>
              </div>
            </dl>
            {warnings.map((w) => (
              <p key={w} className="notice warn" role="alert">
                {w}
              </p>
            ))}
            {game.multiplier && <p className="hint">倍数范围 {game.multiplier.min}–{game.multiplier.max}。倍数只改变中奖后的金额，不改变中奖概率。</p>}
            <div className="row">
              <button type="button" className="btn" onClick={copy} disabled={valid.length === 0}>
                复制号码
              </button>
              <button type="button" className="btn" onClick={download} disabled={valid.length === 0}>
                下载 .txt
              </button>
            </div>
            <button type="button" className="btn primary wide" onClick={() => go('simulate')} disabled={valid.length === 0}>
              去模拟对奖
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}

function emptyLike(sel: Selection): Selection {
  return { ...sel, zones: Object.fromEntries(Object.keys(sel.zones).map((k) => [k, { banks: [], drag: [] }])), positions: sel.positions.map(() => []), groupDigits: [], fixedPositions: [] };
}

function isBigHint(zone: Zone): string {
  const mid = (zone.min + zone.max) / 2;
  return `${Math.floor(mid) + 1} 及以上为大号`;
}
