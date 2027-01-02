export const MATCH_STATUSES = [
  'date-only', 'scheduled', 'live', 'half-time', 'extra-time', 'penalties',
  'finished', 'postponed', 'suspended', 'cancelled', 'unknown',
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export type Source = 'football-data' | 'openfootball' | 'openligadb' | 'isl-file' | 'simulation';
export type Gender = 'men' | 'women';
export type Stage = 'league' | 'group' | 'knockout' | 'semi-final' | 'final';
export type Region = 'europe' | 'south-asia' | 'east-asia' | 'middle-east' | 'africa' | 'north-america' | 'south-america' | 'oceania';

export interface Team {
  id: string;
  name: string;
  /** Position in the league table, only when the provider supplied it. */
  position?: number;
}

export interface Venue {
  stadiumId: string | null;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
  capacity?: number;
  /** How we know the match is here. 'city' means the ground itself is not confirmed. */
  basis: 'provider' | 'override' | 'home' | 'city';
  neutral?: boolean;
}

export interface Score { home: number; away: number }

export interface Match {
  id: string;
  competition: { id: string; name: string; country: string; level: number; gender: Gender; teams?: number };
  round?: string;
  stage: Stage;
  home: Team;
  away: Team;
  /** UTC instant, or null when only the date is known. */
  kickoff: string | null;
  /** Calendar date at the ground. */
  date: string;
  status: MatchStatus;
  minute?: number;
  /** Score after normal or extra time. Never includes shoot-out kicks. */
  score?: Score;
  penalties?: Score;
  afterExtraTime?: boolean;
  /** When a goal was last seen arriving, as a UTC instant. */
  goalAt?: string;
  venue: Venue;
  source: Source;
  /** True when this source reports scores during play. */
  hasLiveData: boolean;
  /** When the source last confirmed this record. */
  updatedAt: string;
  rivalry?: string;
}
