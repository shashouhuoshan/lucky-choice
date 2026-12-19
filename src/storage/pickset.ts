import { GAME_IDS, gameById, type GameId } from '../rules/games';
import { modesFor } from '../rules/modes';
import { emptyFilters, type Filters } from '../engine/generate';
import { emptySelection, type Selection } from '../engine/selection';

/** Everything the picker holds for one game: the manual ticket, generated tickets and their settings. */
export interface PickSet {
  gameId: GameId;
  modeId: string;
  kl8Pick: number;
  multiplier: number;
  append: boolean;
  /** tickets[0] is the ticket edited by hand on the number board. */
  tickets: Selection[];
  filters: Filters;
  /** Numbers marked as preferred for weighted quick pick, keyed by zone. */
  preferred: Record<string, number[]>;
}

const KEY = 'lucky-choice.pickset.v1';
export const ACK_KEY = 'lucky-choice.compliance-ack.v1';

export function newPickSet(gameId: GameId, modeId?: string, kl8Pick?: number): PickSet {
  const pick = kl8Pick ?? 1;
  const mode = modeId ?? modesFor(gameById(gameId), pick)[0].id;
  return {
    gameId,
    modeId: mode,
    kl8Pick: pick,
    multiplier: 1,
    append: false,
    tickets: [emptySelection(gameId, mode, pick)],
    filters: emptyFilters(gameById(gameId)),
    preferred: {},
  };
}

export function loadPickSet(): PickSet | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PickSet;
    if (!(GAME_IDS as readonly string[]).includes(p.gameId) || !Array.isArray(p.tickets)) return null;
    return { ...newPickSet(p.gameId, p.modeId, p.kl8Pick), ...p, filters: { ...emptyFilters(gameById(p.gameId)), ...p.filters }, preferred: p.preferred ?? {} };
  } catch {
    return null;
  }
}

export function savePickSet(set: PickSet): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(set));
  } catch {
    /* storage unavailable: the session keeps working without persistence */
  }
}

export function isAcknowledged(): boolean {
  try {
    return globalThis.localStorage?.getItem(ACK_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function acknowledge(): void {
  try {
    globalThis.localStorage?.setItem(ACK_KEY, 'yes');
  } catch {
    /* ignore */
  }
}
