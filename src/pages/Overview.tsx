import { GAMES, OUT_OF_SCOPE_GAMES, jsonGame, kl8Combinations, type GameDef, type GameId } from '../rules/games';
import { RULE_VERSIONS, RULE_CHANGE_LOG } from '../rules/versions';
import { firstPrizeCondition, firstPrizeOdds, overallWinRate, tierProbability } from '../rules/odds';
import { tiersFor } from '../rules/tiers';
import { fmt } from '../engine/format';
import { DataDate, OfficialLink, PageTitle, issuerName } from '../components/Common';
import { DATA_AS_OF } from '../rules/games';

function winRateText(game: GameDef): string {
  if (game.id === 'ssq') return '6.71%（福运奖启动时 11.66%）';
  if (game.id === 'kl8') return '随玩法不同，6.01%–25.89%';
  if (game.id === 'fc3d' || game.id === 'pl3') return '随玩法不同';
  return `${(overallWinRate(game.id) * 100).toFixed(2)}%`;
}

function oddsText(p: number): string {
  if (p <= 0) return '—';
  const n = 1 / p;
  return n >= 1000 ? `约 1 / ${fmt(Math.round(n))}` : `约 1 / ${n.toFixed(1)}`;
}

export function Overview({ openGame, infoGame, back }: { openGame: (id: GameId) => void; infoGame: GameId | null; back: () => void }) {
  if (infoGame) return <GameInfo gameId={infoGame} back={back} />;
  return (
    <>
      <PageTitle title="彩种与规则">本应用收录 8 个可选号码的全国彩种，按发行机构分组。规则数据时点 {DATA_AS_OF}。</PageTitle>
      <DataDate />
      {['福彩', '体彩'].map((issuer) => (
        <section key={issuer} className="section">
          <h2>{issuer === '福彩' ? '中国福利彩票' : '中国体育彩票'}</h2>
          <div className="game-list">
            {GAMES.filter((g) => g.issuer === issuer).map((g) => (
              <button key={g.id} type="button" className="game-row" onClick={() => openGame(g.id)}>
                <span className="game-row-main">
                  <span className="game-row-name">{g.name}</span>
                  <span className="game-row-sub">{structureText(g)}</span>
                </span>
                <span className="game-row-meta">
                  <span>{g.drawDays.length ? `开奖日 ${g.drawDays.join('、')}` : ''}</span>
                  <span>整体中奖率 {winRateText(g)}</span>
                  <span>现行规则：{RULE_VERSIONS.find((v) => v.gameId === g.id && v.versionId === 'current')?.label}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <section className="section">
        <h2>未收录的彩种</h2>
        <p className="muted">以下彩种没有可选的号码，本应用不提供选号功能。规则信息请以官方网站为准。</p>
        <ul className="plain-list">
          {OUT_OF_SCOPE_GAMES.map((g) => (
            <li key={g.name}>
              <strong>{g.name}</strong>：{g.reason}。{' '}
              <a href={g.url} target="_blank" rel="noreferrer noopener">
                官方网站
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function structureText(game: GameDef): string {
  if (game.family === 'digits') return game.positions.map((p) => p.label).join(' ') + `（${game.positions.map((p) => `${p.min}–${p.max}`).join(' / ')}）`;
  return game.zones.map((z) => `${z.label} ${z.min}–${z.max} 选 ${z.pick ?? '1–10'}`).join(' + ');
}

function tierAmount(amount: number | null, above: number | null, cap: number | null, capAppend: number | null, type: string): string {
  if (type === 'floating') return `浮动${cap ? `，单注封顶 ${fmt(cap)} 元${capAppend ? `（追加 ${fmt(capAppend)} 元）` : ''}` : ''}`;
  if (above !== null) return `${fmt(amount ?? 0)} 元 / ${fmt(above)} 元（奖池达到 8 亿元）`;
  return `${fmt(amount ?? 0)} 元`;
}

export function GameInfo({ gameId, back }: { gameId: GameId; back: () => void }) {
  const game = GAMES.find((g) => g.id === gameId)!;
  const json = jsonGame(gameId);
  const structured = ['ssq', 'dlt', 'qlc', 'qxc'].includes(gameId) ? tiersFor(gameId as 'ssq', 'current') : null;
  return (
    <>
      <button type="button" className="link-btn" onClick={back}>
        返回彩种列表
      </button>
      <PageTitle title={game.name}>
        {issuerName(game)} · {game.category}
      </PageTitle>
      <dl className="meta-grid">
        <div>
          <dt>号码结构</dt>
          <dd>{structureText(game)}</dd>
        </div>
        <div>
          <dt>单注价格</dt>
          <dd>
            {game.pricePerBet} 元{game.appendPerBet ? `，追加每注另加 ${game.appendPerBet} 元` : ''}
          </dd>
        </div>
        <div>
          <dt>开奖日</dt>
          <dd>{game.drawDays.join('、')}</dd>
        </div>
        <div>
          <dt>{game.salesCutoff ? '停售时间' : '开奖时间'}</dt>
          <dd>{game.salesCutoff ? `${game.salesCutoff}（开奖日）` : `${game.drawTime ?? '以官方公告为准'}，以官方公告为准`}</dd>
        </div>
        <div>
          <dt>倍数</dt>
          <dd>{game.multiplier ? `${game.multiplier.min}–${game.multiplier.max} 倍` : '不设倍数'}</dd>
        </div>
        <div>
          <dt>单票限额</dt>
          <dd>{ticketLimitText(game)}</dd>
        </div>
        <div>
          <dt>现行规则版本</dt>
          <dd>{RULE_VERSIONS.filter((v) => v.gameId === gameId && v.versionId === 'current').map((v) => `${v.label}（${v.effectiveFromText}）`).join('；')}</dd>
        </div>
        <div>
          <dt>总注数</dt>
          <dd>{gameId === 'kl8' ? `随玩法不同，选十为 ${kl8Combinations(10).toLocaleString('zh-CN')} 注` : `${fmt(game.totalCombinations)} 注`}</dd>
        </div>
        <div>
          <dt>头奖条件与概率</dt>
          <dd>
            {firstPrizeCondition(gameId)}，{oddsText(firstPrizeOdds(gameId))}
          </dd>
        </div>
        <div>
          <dt>整体中奖率</dt>
          <dd>{winRateText(game)}</dd>
        </div>
      </dl>
      <section className="section">
        <h2>奖级与奖金</h2>
        {gameId === 'kl8' ? (
          <Kl8Table />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>奖级</th>
                <th>中奖条件</th>
                <th>类型</th>
                <th className="num">单注奖金</th>
                {structured && <th className="num">中奖概率</th>}
              </tr>
            </thead>
            <tbody>
              {(json.prizeTiers ?? []).map((t, i) => {
                const s = structured?.[i];
                const p = s ? tierProbability(gameId, s.patterns) : 0;
                const odds = p > 0 ? oddsText(p) : t.odds ? oddsText(t.odds) : null;
                return (
                  <tr key={t.level}>
                    <td>{t.level}</td>
                    <td>{t.condition}</td>
                    <td>
                      {t.type === 'floating' ? '浮动' : '固定'}
                      {t.conditional ? '（条件启用）' : ''}
                    </td>
                    <td className="num">{tierAmount(s ? s.amount : (t.amount ?? null), s ? s.amountAbovePool : null, s ? s.capPerBet : null, t.capPerBetAppend ?? null, s ? s.type : (t.type ?? 'fixed'))}</td>
                    {structured && <td className="num">{odds ?? '—'}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {gameId === 'ssq' && <p className="muted">福运奖为条件奖级：奖池达到 15 亿元（含）时自动启动，某期开奖后奖池低于 3 亿元时停止。截至 {DATA_AS_OF} 未执行，模拟对奖中可手动切换。</p>}
        {gameId === 'fc3d' && <p className="muted">本应用支持单选、组选3、组选6、1D、2D 五种玩法的选号与模拟；其余玩法仅在此展示奖金。各省派奖期间可能临时上调奖金。</p>}
      </section>
      <section className="section">
        <h2>规则来源</h2>
        <ul className="plain-list">
          {RULE_VERSIONS.filter((v) => v.gameId === gameId).map((v) => (
            <li key={v.versionId}>
              <strong>{v.label}</strong>：{v.source}，{v.effectiveFromText}。
            </li>
          ))}
        </ul>
        <DataDate />
        <OfficialLink game={game} />
      </section>
      <section className="section">
        <h2>规则变更记录</h2>
        <ol className="timeline">
          {RULE_CHANGE_LOG.map((e) => (
            <li key={e.date}>
              <span className="timeline-date">{e.date}</span>
              <strong>{e.title}</strong>
              <span>{e.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function ticketLimitText(game: GameDef): string {
  if (game.maxBetsPerTicket) return `每张票最多 ${fmt(game.maxBetsPerTicket)} 注`;
  const basic = game.maxTicketAmount ? `${fmt(game.maxTicketAmount)} 元` : '未收录';
  return game.maxTicketAmountWithAppend ? `基本 ${basic}，含追加 ${fmt(game.maxTicketAmountWithAppend)} 元` : basic;
}

function Kl8Table() {
  const modes = jsonGame('kl8').playModes ?? [];
  const cell = (mode: (typeof modes)[number], match: number) => {
    const prize = mode.prizes.find((p) => p.match === match);
    if (!prize) return '—';
    return prize.amount === null ? `浮动，封顶 ${fmt((prize.cap ?? 0) / 10000)} 万` : fmt(prize.amount);
  };
  return (
    <table className="table">
      <thead>
        <tr>
          <th>命中数</th>
          {[...modes].reverse().map((m) => (
            <th key={m.mode} className="num">
              {m.mode}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 11 }, (_, i) => 10 - i).map((match) => (
          <tr key={match}>
            <td>{match === 10 ? '10' : match}</td>
            {[...modes].reverse().map((m) => (
              <td key={m.mode} className="num">
                {cell(m, match)}
              </td>
            ))}
          </tr>
        ))}
        <tr className="row-note">
          <td>中奖面</td>
          {[...modes].reverse().map((m) => (
            <td key={m.mode} className="num">
              {(overallWinRate('kl8', { kl8Pick: m.pick }) * 100).toFixed(2)}%
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

