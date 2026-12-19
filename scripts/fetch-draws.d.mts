import type { DrawRecord } from '../src/engine/draw';

export interface OfficialRecord {
  id: string;
  gameId: string;
  period: string;
  date?: string;
  zones: Record<string, number[]>;
  digits: number[];
}

export interface ParseResult {
  records: OfficialRecord[];
  problems: string[];
}

export declare function parseCwl(gameId: string, payload: unknown): ParseResult;
export declare function parseSporttery(gameId: string, payload: unknown): ParseResult;
export declare function fetchGame(gameId: string, count: number): Promise<ParseResult>;
