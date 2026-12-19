import { useEffect, useState } from 'react';
import type { GameId } from './rules/games';
import { loadAllBundledDraws } from './storage/bundled';
import { acknowledge, isAcknowledged, loadPickSet, newPickSet, savePickSet, type PickSet } from './storage/pickset';
import { ComplianceDialog, StatementFooter } from './components/Compliance';
import { NAV, type Page } from './components/Common';
import { Overview } from './pages/Overview';
import { Picker } from './pages/Picker';
import { Simulate } from './pages/Simulate';
import { Draws } from './pages/Draws';
import { Statistics } from './pages/Statistics';
import { Rules } from './pages/Rules';

export default function App() {
  const [page, setPage] = useState<Page>('picker');
  const [infoGame, setInfoGame] = useState<GameId | null>(null);
  const [acknowledged, setAcknowledged] = useState(isAcknowledged);
  const [pick, setPickState] = useState<PickSet>(() => loadPickSet() ?? newPickSet('ssq'));
  const [drawsGame, setDrawsGame] = useState<GameId>('ssq');
  const [statsGame, setStatsGame] = useState<GameId>('ssq');
  const [drawsTick, setDrawsTick] = useState(0);

  // Auto-load draw records fetched by `npm run fetch` (public/draws/*.json), if any.
  useEffect(() => {
    loadAllBundledDraws().then((merged) => merged > 0 && setDrawsTick((t) => t + 1));
  }, []);

  const setPick = (next: PickSet) => {
    setPickState(next);
    savePickSet(next);
  };

  const go = (target: Page) => {
    setPage(target);
    window.scrollTo({ top: 0 });
  };

  const drawsChanged = () => {
    setDrawsTick((t) => t + 1);
    setDrawsGame(pick.gameId);
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <header className="topbar">
        <button type="button" className="brand" onClick={() => go('games')}>
          幸运选号
        </button>
        <nav className="nav" aria-label="主导航">
          {NAV.map((n) => (
            <button key={n.id} type="button" className={['nav-item', page === n.id && 'is-active'].filter(Boolean).join(' ')} aria-current={page === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>
      <main id="main" className="content" inert={!acknowledged}>
        {page === 'games' && <Overview infoGame={infoGame} openGame={setInfoGame} back={() => setInfoGame(null)} />}
        {page === 'picker' && <Picker pick={pick} setPick={setPick} go={go} />}
        {page === 'simulate' && <Simulate pick={pick} go={go} drawsTick={drawsTick} />}
        {page === 'draws' && <Draws gameId={drawsGame} setGameId={setDrawsGame} onChanged={drawsChanged} />}
        {page === 'stats' && <Statistics gameId={statsGame} setGameId={setStatsGame} drawsTick={drawsTick} />}
        {page === 'rules' && <Rules />}
      </main>
      <StatementFooter />
      {!acknowledged && (
        <ComplianceDialog
          onAcknowledge={() => {
            acknowledge();
            setAcknowledged(true);
          }}
        />
      )}
    </div>
  );
}
