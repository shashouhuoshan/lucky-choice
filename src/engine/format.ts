import { gameById, type GameDef } from '../rules/games';
import { modeById, modeAllowsBanks } from '../rules/modes';
import { kl8ModeName } from '../rules/modes';
import { drawText, type DrawRecord } from './draw';
import { validateSelection, type Selection } from './selection';

export const fmt = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Upper-case Chinese numerals used in 快乐8 mode names. */
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export const cn = (n: number) => CN[n] ?? String(n);

/** True when the user has not entered any number into the selection. */
export function isEmptySelection(sel: Selection): boolean {
  const zones = Object.values(sel.zones).every((z) => z.banks.length === 0 && z.drag.length === 0);
  return zones && sel.positions.every((p) => p.length === 0) && sel.groupDigits.length === 0;
}

export function modeLabel(sel: Selection): string {
  const mode = modeById(sel.gameId, sel.modeId, sel.kl8Pick);
  return sel.gameId === 'kl8' ? `${kl8ModeName(sel.kl8Pick)}·${mode.label}` : mode.label;
}

/** Numbers of one selection as plain text, e.g. "01 05 12 18 23 31 + 09". */
export function selectionText(sel: Selection): string {
  const def = gameById(sel.gameId);
  if (def.family === 'digits') {
    const d = modeById(sel.gameId, sel.modeId, sel.kl8Pick).digit;
    if (d?.kind === 'group3' || d?.kind === 'group6') return sel.groupDigits.join(' ');
    if (d?.kind === 'fixedPositions') return sel.fixedPositions.map((p) => `${def.positions[p].label} ${sel.positions[p][0] ?? '?'}`).join('，');
    return sel.positions.map((p) => p.join('/')).join(' ');
  }
  const sep = def.zones.length > 1 ? ' + ' : ' ';
  return def.zones.map((z) => [...sel.zones[z.key].banks, ...sel.zones[z.key].drag].sort((a, b) => a - b).map(pad2).join(' ')).join(sep);
}

/** One line of the plain-text export. */
export function ticketLine(sel: Selection): string {
  const def = gameById(sel.gameId);
  return `${def.name} ${modeLabel(sel)}：${selectionText(sel)}`;
}

export function ticketSummary(sel: Selection): string {
  return `${defName(sel)} ${modeLabel(sel)} · ${selectionText(sel)}`;
}

function defName(sel: Selection): string {
  return gameById(sel.gameId).name;
}

export const validTickets = (tickets: Selection[]) => tickets.filter((t) => !isEmptySelection(t) && validateSelection(t).length === 0);

export const drawLine = (d: DrawRecord) => `第 ${d.period} 期${d.date ? `（${d.date}）` : ''} ${drawText(d)}`;

export { modeAllowsBanks, type GameDef };
