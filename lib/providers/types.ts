import type { Match } from '../football/types';
export type ProviderState = 'ok' | 'no-key' | 'bad-key' | 'rate-limited' | 'down';
export interface FeedMeta {
  provider: 'football-data' | 'none';
  state: ProviderState;
  /** When the live provider last answered. */
  updatedAt: string | null;
  delayed: boolean;
  /** Matches the provider listed whose ground we could not place. */
  unplaced: number;
  fixturesCheckedOn: { openfootball: string; isl: string };
}
export interface Feed { matches: Match[]; meta: FeedMeta }
export class ProviderError extends Error {
  constructor(readonly state: Exclude<ProviderState, 'ok' | 'no-key'>, message: string) { super(message); }
}
