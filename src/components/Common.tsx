import type { ReactNode } from 'react';
import { GAMES, type GameDef, type GameId } from '../rules/games';
import { DATA_AS_OF } from '../rules/games';
import { SIMULATED_LABEL, STATS_LABEL } from '../compliance/text';

export type Page = 'games' | 'picker' | 'simulate' | 'draws' | 'stats' | 'rules';

export const NAV: { id: Page; label: string }[] = [
  { id: 'games', label: '彩种与规则' },
  { id: 'picker', label: '选号' },
  { id: 'simulate', label: '模拟对奖' },
  { id: 'draws', label: '开奖记录' },
  { id: 'stats', label: '统计' },
  { id: 'rules', label: '合规声明' },
];

/** The eight games as selector chips, grouped by issuer. */
export function GameTabs({ value, onChange }: { value: GameId; onChange: (id: GameId) => void }) {
  return (
    <div className="game-tabs">
      {GAMES.map((g) => (
        <button key={g.id} type="button" className={['game-tab', g.id === value && 'is-active'].filter(Boolean).join(' ')} onClick={() => onChange(g.id)} aria-pressed={g.id === value}>
          <span className={`issuer-dot ${g.issuer === '福彩' ? 'fc' : 'tc'}`} aria-hidden="true" />
          {g.name}
        </button>
      ))}
    </div>
  );
}

export function OfficialLink({ game, children }: { game: GameDef; children?: ReactNode }) {
  return (
    <a className="official-link" href={game.officialUrl} target="_blank" rel="noreferrer noopener">
      {children ?? `前往官方网站核实（${game.issuer === '福彩' ? '中国福彩网' : '中国体彩网'}）`}
    </a>
  );
}

export function SimulatedBadge() {
  return <span className="badge simulated">{SIMULATED_LABEL}</span>;
}

export function StatsBadge() {
  return <span className="badge stats">{STATS_LABEL}</span>;
}

export function DataDate() {
  return <p className="muted small">规则数据时点：{DATA_AS_OF}。规则可能调整，以官方最新公告为准。</p>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function issuerName(game: GameDef): string {
  return game.issuer === '福彩' ? '中国福利彩票' : '中国体育彩票';
}
