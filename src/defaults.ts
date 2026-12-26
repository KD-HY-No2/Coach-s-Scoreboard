import type { GameConfig, Preset, TeamConfig } from './types';

/** Team colors chosen to look good together and stay readable. */
export const PALETTE = [
  '#2f6bff', // blue
  '#ff3b5c', // red
  '#18c37e', // green
  '#ffb020', // gold
  '#8b5cf6', // purple
  '#ff7a1a', // orange
  '#14b8d4', // teal
  '#ec4899', // pink
  '#f5f5f5', // white
  '#3a3f4b', // charcoal
];

export const DEFAULT_TEAM_NAMES = ['Home', 'Guest'];
export const MAX_TEAMS = 8;

export function makeTeam(index: number): TeamConfig {
  return {
    id: `t${index + 1}`,
    name: DEFAULT_TEAM_NAMES[index] ?? `Team ${index + 1}`,
    color: PALETTE[index % PALETTE.length],
    handicap: 0,
  };
}

const base = (overrides: Partial<GameConfig>): GameConfig => ({
  sport: 'Custom',
  mode: 'standard',
  queens: { rotation: 'queenSide', scoreOnlyOnQueenSide: false },
  teams: [makeTeam(0), makeTeam(1)],
  scoring: { tapAmount: 1, target: null, winBy2: false, cap: null, gamePointGlow: true },
  possession: { enabled: false, label: 'Poss', autoToScorer: false },
  clock: { mode: 'none', durationSec: 600, buzzer: true, stopAtWin: true },
  periods: { enabled: false, label: 'Period', count: 4 },
  quickActions: [],
  theme: 'modern',
  ...overrides,
});

export const BUILT_IN_PRESETS: Preset[] = [
  {
    id: 'builtin-volleyball',
    name: 'Volleyball',
    builtIn: true,
    config: base({
      sport: 'Volleyball',
      scoring: { tapAmount: 1, target: 25, winBy2: true, cap: null, gamePointGlow: true },
      possession: { enabled: true, label: 'Serve', autoToScorer: true },
      periods: { enabled: true, label: 'Set', count: 5 },
    }),
  },
  {
    id: 'builtin-basketball',
    name: 'Basketball',
    builtIn: true,
    config: base({
      sport: 'Basketball',
      scoring: { tapAmount: 2, target: null, winBy2: false, cap: null, gamePointGlow: true },
      possession: { enabled: true, label: 'Poss', autoToScorer: false },
      clock: { mode: 'down', durationSec: 8 * 60, buzzer: true, stopAtWin: true },
      periods: { enabled: true, label: 'Qtr', count: 4 },
      quickActions: [
        { id: 'q1', label: '+1', kind: 'add', amount: 1 },
        { id: 'q3', label: '+3', kind: 'add', amount: 3 },
      ],
    }),
  },
  {
    id: 'builtin-wipeout',
    name: 'Wipeout',
    builtIn: true,
    config: base({
      sport: 'Wipeout game',
      scoring: { tapAmount: 1, target: 21, winBy2: false, cap: null, gamePointGlow: true },
      quickActions: [
        { id: 'wipe', label: 'Wipeout → 0', kind: 'set', amount: 0 },
        { id: 'pen', label: '−5', kind: 'add', amount: -5 },
      ],
    }),
  },
  {
    id: 'builtin-first-to-11',
    name: 'First to 11',
    builtIn: true,
    config: base({
      sport: 'Quick game',
      scoring: { tapAmount: 1, target: 11, winBy2: true, cap: 15, gamePointGlow: true },
    }),
  },
  {
    id: 'builtin-queens',
    name: 'Queen of the Court',
    builtIn: true,
    config: base({
      sport: 'Volleyball',
      mode: 'queens',
      teams: [0, 1, 2, 3].map((i) => ({ ...makeTeam(i), name: `Team ${i + 1}` })),
      clock: { mode: 'down', durationSec: 10 * 60, buzzer: true, stopAtWin: true },
    }),
  },
  {
    id: 'builtin-timed',
    name: 'Timed scrimmage',
    builtIn: true,
    config: base({
      sport: 'Any sport',
      clock: { mode: 'down', durationSec: 5 * 60, buzzer: true, stopAtWin: true },
    }),
  },
];

export const DEFAULT_CONFIG: GameConfig = structuredClone(BUILT_IN_PRESETS[0].config);
