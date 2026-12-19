import { GAMES, OUT_OF_SCOPE_GAMES } from '../rules/games';
import { RULE_CHANGE_LOG, RULE_VERSIONS } from '../rules/versions';
import { DISCLAIMER, STATEMENTS, TAX_TEXT } from '../compliance/text';
import { DATA_AS_OF, RULE_SOURCES } from '../rules/sources';
import { PageTitle } from '../components/Common';

export function Rules() {
  return (
    <>
      <PageTitle title="合规声明">本应用的定位是号码生成、组合计算与信息展示工具。以下声明在应用内长期有效。</PageTitle>
      <section className="section">
        <h2>使用声明</h2>
        <ol className="statements">
          {STATEMENTS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="disclaimer">
          {DISCLAIMER.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>兑奖期限与税务口径</h2>
        <p>{TAX_TEXT}</p>
      </section>
      <section className="section">
        <h2>规则数据来源</h2>
        <p>
          规则数据时点 {DATA_AS_OF}，来源为报告《中国福利彩票 · 体育彩票体系深度研究报告》及其配套规则配置，底层依据下列官方文件：
        </p>
        <ul className="plain-list">
          {RULE_SOURCES.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="muted">开奖数据仅来自官方公开接口（中国福彩网、中国体彩网），由本机运行的抓取脚本生成数据文件并在启动时自动加载；抓取不可用时仍可手动录入，录入结果请以官方网站核对。</p>
        <p className="notice warn">规则可能随时调整。本应用的规则数据不会自动更新，使用前请以中国福彩网、中国体彩网及财政部最新公告为准。</p>
        <div className="row">
          <a className="btn" href="https://www.cwl.gov.cn" target="_blank" rel="noreferrer noopener">
            中国福彩网
          </a>
          <a className="btn" href="https://www.lottery.gov.cn" target="_blank" rel="noreferrer noopener">
            中国体彩网
          </a>
          <a className="btn" href="https://www.gov.cn" target="_blank" rel="noreferrer noopener">
            中国政府网
          </a>
        </div>
      </section>
      <section className="section">
        <h2>各彩种规则版本</h2>
        <table className="table">
          <thead>
            <tr>
              <th>彩种</th>
              <th>规则版本</th>
              <th>适用范围</th>
              <th>依据</th>
            </tr>
          </thead>
          <tbody>
            {RULE_VERSIONS.map((v) => (
              <tr key={`${v.gameId}-${v.versionId}`}>
                <td>{GAMES.find((g) => g.id === v.gameId)?.name}</td>
                <td>{v.label}</td>
                <td>{v.effectiveFromText}</td>
                <td>{v.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">模拟对奖按开奖期号选择规则版本。早于已收录版本的开奖不会用现行规则回算。</p>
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
      <section className="section">
        <h2>未收录的彩种</h2>
        <ul className="plain-list">
          {OUT_OF_SCOPE_GAMES.map((g) => (
            <li key={g.name}>
              <strong>{g.name}</strong>：{g.reason}。
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
