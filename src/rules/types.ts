export interface Zone {
  key: string;
  label: string;
  min: number;
  max: number;
  pick?: number;
  pickMin?: number;
  pickMax?: number;
  positions?: number;
  color?: string;
}

export interface PrizeTier {
  level: string;
  condition: string;
  type?: 'fixed' | 'floating';
  amount?: number | null;
  amountBelow8Yi?: number;
  amountAbove8Yi?: number;
  capPerBet?: number;
  capPerBetBasic?: number;
  capPerBetAppend?: number;
  periodTotalCap?: number;
  conditional?: boolean;
  share?: number;
  odds?: number;
}

export interface Kl8Prize {
  match: number;
  amount: number | null;
  type?: string;
  cap?: number;
}

export interface PlayMode {
  mode: string;
  pick: number;
  prizes: Kl8Prize[];
}

export interface GameJson {
  id: string;
  name: string;
  issuer: string;
  category: string;
  status?: string;
  pricePerBet: number | null;
  appendPerBet?: number;
  zones: Zone[];
  drawDays?: string[];
  drawTime?: string;
  salesCutoff?: string;
  multiplier?: { min: number; max: number };
  maxTicketAmount?: number | Record<string, number>;
  maxBetsPerTicket?: number;
  totalCombinations?: number;
  overallWinRate?: number;
  overallWinRateWithFuYun?: number;
  winRatesByMode?: Record<string, number>;
  prizeTiers?: PrizeTier[];
  playModes?: PlayMode[];
  specialRules?: Record<string, unknown>;
  note?: string;
}

export interface TaxRule {
  effectiveFrom: string;
  rate: number;
  threshold: number;
  realNameRegistrationThreshold: number;
}

export interface RulesConfig {
  meta: { dataAsOf: string; version: string; sources: string[]; disclaimer: string };
  compliance: {
    claimPeriodDays: number;
    requiredDisclosures: string[];
    taxRule: TaxRule;
  };
  games: GameJson[];
}
