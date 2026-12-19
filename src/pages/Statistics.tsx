import { useState } from 'react';
import { gameById, type GameId } from '../rules/games';
import { listDraws } from '../storage/draws';
import { distributionStats, hotCold, oddEvenStats, omissionStats, statsShape, sumStats } from '../stats/stats';
import { BarChart } from '../components/BarChart';
import { backtest, type BacktestResult } from '../engine/backtest';
import { STRATEGIES } from '../engine/strategies';
import { fmt } from '../engine/format';
import { SIMULATED_LABEL } from '../compliance/text';
import { GameTabs, PageTitle, StatsBadge } from '../components/Common';

interface StatisticsProps {
  gameId: GameId;
  setGameId: (id: GameId) => void;
  drawsTick: number;
}

export function Statistics({ gameId, setGameId, drawsTick }: StatisticsProps) {
  const [n, setN] = useState(30);
  const [perDraw, setPerDraw] = useState(50);
  const [bt, setBt] = useState<BacktestResult | null>(null);
  void drawsTick;
  const game = gameById(gameId);
  const draws = listDraws(gameId);
  const shape = statsShape(gameId);
  const scope = shape.zone ? `${shape.zone.label}（${shape.zone.min}–${shape.zone.max}）` : game.positions.filter((_, i) => i < shape.positions.length).map((p) => p.label).join('、');

  return (
    <>
      <PageTitle title="统计">
        <StatsBadge /> 统计只描述已录入的历史开奖结果，不能用来判断未来的开奖号码。
      </PageTitle>
      <GameTabs value={gameId} onChange={setGameId} />
      {draws.length === 0 ? (
        <div className="panel empty-state">
          <p>还没有{game.name}的开奖记录，暂时无法统计。</p>
          <p className="muted">先在“开奖记录”中录入或导入开奖结果。</p>
        </div>
      ) : (
        <>
          <p className="muted">
            共 {draws.length} 期，统计范围：{scope}。
            <label className="inline">
              最近
              <input type="number" className="num" min={1} max={draws.length} value={Math.min(n, draws.length)} onChange={(e) => setN(Math.max(1, Number(e.target.value) || 1))} /> 期用于冷热统计
            </label>
          </p>
          <div className="stat-grid">
            <BarChart title="冷热：各号码出现次数" data={hotCold(shape, draws, Math.min(n, draws.length)).map((r) => ({ label: String(r.number), value: r.count }))} valueName="出现次数" />
            <BarChart title="遗漏：各号码当前遗漏期数" data={omissionStats(shape, draws).map((r) => ({ label: String(r.number), value: r.current }))} valueName="遗漏期数" />
            <BarChart title="奇偶分布：每期奇数个数" data={oddEvenStats(shape, draws).map((r) => ({ label: r.label, value: r.draws }))} valueName="期数" />
            <BarChart title="和值分布：每期号码之和" data={sumStats(shape, draws).map((r) => ({ label: r.label, value: r.draws }))} valueName="期数" />
          </div>
          <section className="panel">
            <h2>遗漏明细</h2>
            <table className="table compact">
              <thead>
                <tr>
                  <th>号码</th>
                  <th className="num">当前遗漏（期）</th>
                  <th className="num">最大遗漏（期）</th>
                </tr>
              </thead>
              <tbody>
                {omissionStats(shape, draws).map((r) => (
                  <tr key={r.number}>
                    <td>{r.number}</td>
                    <td className="num">{r.current}</td>
                    <td className="num">{r.max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="panel">
            <h2>分布明细</h2>
            <div className="table-scroll">
              <table className="table compact">
                <thead>
                  <tr>
                    <th>号码</th>
                    {distributionStats(shape, draws).map((d) => (
                      <th key={d.position} className="num">
                        {d.position}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {distributionStats(shape, draws)[0].counts.map((c, i) => (
                    <tr key={i}>
                      <td>{c.number}</td>
                      {distributionStats(shape, draws).map((d) => (
                        <td key={d.position} className="num">
                          {d.counts[i].count}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {(gameId === 'ssq' || gameId === 'dlt') && (
            <section className="panel">
              <h2>
                选号方式回测 <StatsBadge />
              </h2>
              <p className="muted">
                对已录入的每一期开奖，各种机选方式只用该期之前的开奖统计来选号，再与该期结果比对。回测只描述过去；各期开奖相互独立，回测结果不代表未来，也不表示某种方式更容易中奖。
              </p>
              <div className="row">
                <label>
                  每期模拟
                  <input type="number" className="num" min={1} max={200} value={perDraw} onChange={(e) => setPerDraw(Math.max(1, Math.min(200, Math.floor(Number(e.target.value) || 1))))} /> 注单式
                </label>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => setBt(backtest(gameId, draws, STRATEGIES.map((s) => s.id), perDraw, Math.min(n, draws.length)))}
                >
                  开始回测
                </button>
              </div>
              {bt && (
                <>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>机选方式</th>
                        <th className="num">模拟注数</th>
                        <th className="num">中奖注数</th>
                        <th className="num">中奖比例</th>
                        <th>各奖级注数</th>
                        <th className="num">固定奖合计（{SIMULATED_LABEL}）</th>
                      </tr>
                    </thead>
                      <tbody>
                        {bt.rows.map((r) => (
                          <tr key={r.strategy}>
                            <td>{r.label}</td>
                            <td className="num">{fmt(r.tickets)}</td>
                            <td className="num">{fmt(r.winning)}</td>
                            <td className="num">{r.tickets ? ((r.winning / r.tickets) * 100).toFixed(2) : '0.00'}%</td>
                            <td>{r.tiers.length ? r.tiers.map((t) => `${t.level} ${t.count}`).join('，') : '—'}</td>
                            <td className="num">{fmt(r.fixedPrize)} 元{r.floatingWins ? `（另有浮动奖 ${r.floatingWins} 注）` : ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  <p className="muted small">
                    共回测 {bt.draws} 期（另有 {bt.warmup} 期仅用于统计）。号码为随机生成，每次回测的数字会有小幅差异。
                  </p>
                </>
              )}
            </section>
          )}
          <p className="muted small">以上均为历史统计，不代表未来。</p>
        </>
      )}
    </>
  );
}
