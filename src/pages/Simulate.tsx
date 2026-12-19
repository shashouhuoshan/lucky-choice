import { useEffect, useState } from 'react';
import { gameById, jsonGame } from '../rules/games';
import { defaultParams, type RuntimeParams } from '../engine/judge';
import { moneyText, simulateSelections, type Money, type SimulationResult } from '../engine/prize';
import { fmt, modeLabel, selectionText, validTickets } from '../engine/format';
import { drawText, type DrawRecord } from '../engine/draw';
import { listDraws } from '../storage/draws';
import type { PickSet } from '../storage/pickset';
import { SIMULATED_LABEL, TAX_TEXT } from '../compliance/text';
import { PageTitle, SimulatedBadge, type Page } from '../components/Common';
import { kl8ModeName } from '../rules/modes';

interface SimulateProps {
  pick: PickSet;
  go: (page: Page) => void;
  /** Changes when the stored draws change. */
  drawsTick: number;
}

/** Floating tiers the user can enter period parameters for. */
function floatingTiers(gameId: string, kl8Pick: number): string[] {
  switch (gameId) {
    case 'ssq':
    case 'dlt':
      return ['一等奖', '二等奖'];
    case 'qlc':
      return ['一等奖', '二等奖', '三等奖'];
    case 'qxc':
      return ['一等奖', '二等奖'];
    case 'kl8':
      return (jsonGame('kl8').playModes ?? []).find((m) => m.pick === kl8Pick)?.prizes.filter((p) => p.amount === null).map((p) => `${kl8ModeName(kl8Pick)}中${p.match === 10 ? '十' : p.match}`) ?? [];
    default:
      return [];
  }
}

export function Simulate({ pick, go, drawsTick }: SimulateProps) {
  const game = gameById(pick.gameId);
  const tickets = validTickets(pick.tickets);
  const draws = listDraws(game.id).reverse();
  const [period, setPeriod] = useState<string>('');
  const [params, setParams] = useState<RuntimeParams>(() => defaultParams(game.id));
  const [result, setResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    setParams(defaultParams(game.id));
    setResult(null);
    // reset when the game changes
  }, [game.id]);
  void drawsTick;

  const current: DrawRecord | undefined = draws.find((d) => d.period === period) ?? draws[0];
  const floating = floatingTiers(game.id, pick.kl8Pick);

  const run = () => {
    if (!current || tickets.length === 0) return setResult(null);
    setResult(simulateSelections(tickets, current, params));
  };

  const setFloating = (level: string, field: 'pool' | 'bets', value: number) => {
    const prev = params.floating[`${game.id}:${level}`] ?? { pool: 0, bets: 0 };
    setParams({ ...params, floating: { ...params.floating, [`${game.id}:${level}`]: { ...prev, [field]: value } } });
    setResult(null);
  };

  return (
    <>
      <PageTitle title="模拟对奖">
        <SimulatedBadge /> 把号码与已录入的开奖结果比对。所有金额均为模拟试算，不是实际奖金，也不构成任何兑付依据。
      </PageTitle>
      <div className="simulate-layout">
        <section className="panel">
          <h2>号码</h2>
          {tickets.length === 0 ? (
            <p className="muted">
              还没有完整的号码。<button className="link-btn" onClick={() => go('picker')}>去选号</button>
            </p>
          ) : (
            <>
              <p>
                {game.name} · {modeLabel(tickets[0])} · {tickets.length} 组号码
              </p>
              <ol className="ticket-list compact">
                {tickets.slice(0, 8).map((t, i) => (
                  <li key={i}>
                    <span className="ticket-text">{selectionText(t)}</span>
                  </li>
                ))}
                {tickets.length > 8 && <li className="muted">另有 {tickets.length - 8} 组号码</li>}
              </ol>
            </>
          )}

          <h2>开奖结果</h2>
          {draws.length === 0 ? (
            <p className="muted">
              尚未记录{game.name}的开奖结果。<button className="link-btn" onClick={() => go('draws')}>去录入</button>
            </p>
          ) : (
            <label className="row">
              <span>选择期号</span>
              <select
                value={current?.period ?? ''}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  setResult(null);
                }}
              >
                {draws.map((d) => (
                  <option key={d.id} value={d.period}>
                    第 {d.period} 期{d.date ? `（${d.date}）` : ''}
                  </option>
                ))}
              </select>
              <span className="numbers">{current ? drawText(current) : ''}</span>
            </label>
          )}

          <h2>当期参数</h2>
          <p className="muted">以下开关和参数由你按当期官方公告填写，未填写的浮动奖显示为区间。</p>
          <div className="params">
            {game.id === 'ssq' && (
              <label className="switch">
                <input type="checkbox" checked={params.fuyunActive} onChange={(e) => change({ fuyunActive: e.target.checked })} />
                <span>福运奖已启动（奖池达到 15 亿元时自动启动，某期开奖后低于 3 亿元时停止；截至 2026-11-29 未执行）</span>
              </label>
            )}
            {game.id === 'dlt' && (
              <label className="switch">
                <input type="checkbox" checked={params.poolAbove8Yi} onChange={(e) => change({ poolAbove8Yi: e.target.checked })} />
                <span>开奖时奖池达到 8 亿元（三至七等奖按上浮后的金额计算）</span>
              </label>
            )}
            {game.id === 'fc3d' && (
              <div className="param-grid">
                <label>
                  单选奖金
                  <input type="number" className="num" min={1} placeholder="1,040" value={params.fc3dOverrides.danxuan ?? ''} onChange={(e) => change({ fc3dOverrides: { ...params.fc3dOverrides, danxuan: numberOrUndef(e.target.value) } })} />
                </label>
                <label>
                  组选3奖金
                  <input type="number" className="num" min={1} placeholder="346" value={params.fc3dOverrides.zx3 ?? ''} onChange={(e) => change({ fc3dOverrides: { ...params.fc3dOverrides, zx3: numberOrUndef(e.target.value) } })} />
                </label>
                <label>
                  组选6奖金
                  <input type="number" className="num" min={1} placeholder="173" value={params.fc3dOverrides.zx6 ?? ''} onChange={(e) => change({ fc3dOverrides: { ...params.fc3dOverrides, zx6: numberOrUndef(e.target.value) } })} />
                </label>
                <span className="hint">省级派奖期间可临时上调，留空则使用标准奖金。</span>
              </div>
            )}
            {floating.length > 0 && (
              <table className="table compact">
                <thead>
                  <tr>
                    <th>浮动奖级</th>
                    <th className="num">奖级奖金池（元）</th>
                    <th className="num">中奖注数</th>
                  </tr>
                </thead>
                <tbody>
                  {floating.map((level) => {
                    const p = params.floating[`${game.id}:${level}`] ?? { pool: 0, bets: 0 };
                    return (
                      <tr key={level}>
                        <td>{level}</td>
                        <td className="num">
                          <input type="number" className="num" min={0} value={p.pool || ''} placeholder="未填写" onChange={(e) => setFloating(level, 'pool', Number(e.target.value) || 0)} aria-label={`${level}奖级奖金池`} />
                        </td>
                        <td className="num">
                          <input type="number" className="num" min={0} value={p.bets || ''} placeholder="未填写" onChange={(e) => setFloating(level, 'bets', Number(e.target.value) || 0)} aria-label={`${level}中奖注数`} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <button type="button" className="btn primary" onClick={run} disabled={!current || tickets.length === 0}>
            开始模拟
          </button>
        </section>

        <section className="panel">
          <h2>
            模拟结果 <SimulatedBadge />
          </h2>
          {!result ? (
            <p className="muted">选择期号并点击“开始模拟”。</p>
          ) : result.blocked ? (
            <p className="notice warn" role="alert">
              {result.blocked}
            </p>
          ) : (
            <>
              <p className="muted">
                第 {current?.period} 期 · 适用规则：{result.version.label} · 共 {fmt(result.bets)} 注，中奖 {fmt(result.winningBets)} 注
              </p>
              {result.rows.length === 0 ? (
                <p className="notice">本次模拟未中奖。</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>奖级</th>
                      <th className="num">中奖注数</th>
                      <th className="num">单注金额</th>
                      <th className="num">小计</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => (
                      <tr key={r.level}>
                        <td>
                          {r.level}
                          {r.type === 'floating' && <span className="tag">浮动</span>}
                        </td>
                        <td className="num">{fmt(r.count)}</td>
                        <td className="num">{money(r.perBet)}</td>
                        <td className="num">{money(r.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <dl className="totals result">
                <div>
                  <dt>税前合计</dt>
                  <dd className="big">{money(result.preTax)} 元</dd>
                </div>
                <div>
                  <dt>个人所得税</dt>
                  <dd>{money(result.tax)} 元</dd>
                </div>
                <div>
                  <dt>税后金额</dt>
                  <dd className="big">{money(result.afterTax)} 元</dd>
                </div>
              </dl>
              {floating.length > 0 && <p className="hint">浮动奖未填写当期参数时，显示为“保底线至单注封顶”的区间，不是预计金额。</p>}
              <p className="muted small">{TAX_TEXT}</p>
            </>
          )}
          <p className="muted small">本结果为{SIMULATED_LABEL}，仅用于核对号码，不构成任何兑付依据。</p>
        </section>
      </div>
    </>
  );

  function change(patch: Partial<RuntimeParams>) {
    setParams((p) => ({ ...p, ...patch }));
    setResult(null);
  }
}

function numberOrUndef(s: string): number | undefined {
  return s === '' ? undefined : Number(s) || undefined;
}

function money(m: Money): string {
  return m.kind === 'value' ? fmt(m.value) : `${moneyText(m)}（区间）`;
}
