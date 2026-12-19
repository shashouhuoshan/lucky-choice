import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { GAMES, type GameId } from '../rules/games';
import { modesFor } from '../rules/modes';
import { newPickSet } from '../storage/pickset';
import { emptySelection } from '../engine/selection';
import { Picker } from '../pages/Picker';
import { Simulate } from '../pages/Simulate';
import { Draws } from '../pages/Draws';
import { Statistics } from '../pages/Statistics';
import { Overview } from '../pages/Overview';
import { Rules } from '../pages/Rules';
import App from '../App';
import { BarChart } from '../components/BarChart';

const noop = () => {};

/** Renders every page for every game and mode so render-time errors surface without a browser. */
describe('pages render without throwing (A4, A10, A18, A22)', () => {
  it('renders the picker for every game and mode, empty and partly filled', () => {
    for (const game of GAMES) {
      for (const pickN of game.id === 'kl8' ? [1, 5, 10] : [1]) {
        for (const mode of modesFor(game, pickN)) {
          const empty = newPickSet(game.id, mode.id, pickN);
          expect(() => renderToString(<Picker pick={empty} setPick={noop} go={noop} />), `${game.id}/${mode.id}`).not.toThrow();
          const filled: typeof empty = { ...empty, tickets: [{ ...emptySelection(game.id, mode.id, pickN), multiplier: 2 }] };
          // a number in every zone and position, plus a generated ticket, exercises the totals and ticket list
          filled.tickets[0].zones = Object.fromEntries(game.zones.map((z) => [z.key, { banks: [], drag: Array.from({ length: z.pick ?? pickN }, (_, i) => z.min + i) }]));
          filled.tickets[0].positions = game.positions.map((p) => [p.min]);
          if (mode.digit?.kind === 'group3' || mode.digit?.kind === 'group6') filled.tickets[0].groupDigits = [1, 1, 2];
          if (mode.digit?.kind === 'fixedPositions') {
            filled.tickets[0].fixedPositions = [0];
            filled.tickets[0].positions = game.positions.map((p, i) => (i === 0 ? [p.min] : []));
          }
          filled.tickets.push({ ...filled.tickets[0] });
          const html = renderToString(<Picker pick={filled} setPick={noop} go={noop} />);
          expect(html, `${game.id}/${mode.id}`).toContain('注数与金额');
        }
      }
    }
  });

  it('renders the picker with the filter panel open for pool games', () => {
    const ssq = newPickSet('ssq', 'fullComplex');
    ssq.tickets[0].zones = { red: { banks: [], drag: [1, 2, 3, 4, 5, 6, 7] }, blue: { banks: [], drag: [1] } };
    expect(() => renderToString(<Picker pick={ssq} setPick={noop} go={noop} />)).not.toThrow();
    const dlt = newPickSet('dlt', 'frontBankDrag');
    dlt.tickets[0].zones = { front: { banks: [1, 2], drag: [3, 4, 5] }, back: { banks: [], drag: [1, 2] } };
    expect(renderToString(<Picker pick={dlt} setPick={noop} go={noop} />)).toContain('胆拖');
  });

  it('renders simulate, draws, statistics, games, rules and the app shell for every game', () => {
    for (const game of GAMES) {
      const id = game.id as GameId;
      expect(() => renderToString(<Simulate pick={newPickSet(id)} go={noop} drawsTick={0} />), id).not.toThrow();
      expect(() => renderToString(<Draws gameId={id} setGameId={noop} onChanged={noop} />), id).not.toThrow();
      expect(() => renderToString(<Statistics gameId={id} setGameId={noop} drawsTick={0} />), id).not.toThrow();
      expect(() => renderToString(<Overview infoGame={id} openGame={noop} back={noop} />), id).not.toThrow();
    }
    expect(renderToString(<Overview infoGame={null} openGame={noop} back={noop} />)).toContain('未收录的彩种');
    expect(renderToString(<Rules />)).toContain('规则变更记录');
    const app = renderToString(<App />);
    expect(app).toContain('https://www.cwl.gov.cn');
    expect(app).toContain('https://www.lottery.gov.cn');
    expect(app).toContain('合规声明');
  });

  it('renders charts with and without data', () => {
    expect(renderToString(<BarChart title="t" data={[]} valueName="v" />)).toContain('暂无数据');
    expect(renderToString(<BarChart title="t" data={[{ label: '1', value: 3 }]} valueName="v" />)).toContain('<svg');
  });
});
