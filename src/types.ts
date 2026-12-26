// ---------- Setup (what the coach configures) ----------

export interface TeamConfig {
  id: string;
  name: string;
  color: string; // hex, e.g. #2f6bff
  handicap: number; // starting score for each new game
}

/** A one-tap button shown under every team's score. */
export interface QuickAction {
  id: string;
  label: string;
  kind: 'add' | 'set'; // add (can be negative) or set the score to an exact value
  amount: number;
}

export type ClockMode = 'none' | 'down' | 'up';
export type GameMode = 'standard' | 'queens';
/** queenSide: the rally winner moves to the Queen's side; challengers always come in on the other side.
 *  replaceLoser: the loser steps off and the next team takes their spot; the winner stays put. */
export type Rotation = 'queenSide' | 'replaceLoser';
export type Theme = 'modern' | 'classic' | 'minimal';

export interface GameConfig {
  sport: string; // free text shown in presets, e.g. "Volleyball"
  mode: GameMode;
  queens: {
    rotation: Rotation;
    scoreOnlyOnQueenSide: boolean; // classic rule: challengers who win just move up, no point
  };
  teams: TeamConfig[];
  scoring: {
    tapAmount: number; // points added by a tap/click
    target: number | null; // winning score, null = no target
    winBy2: boolean;
    cap: number | null; // hard cap that wins even without a 2-point lead
    gamePointGlow: boolean;
  };
  possession: {
    enabled: boolean;
    label: string; // "Serve", "Ball", "Poss"
    autoToScorer: boolean; // volleyball rule: the team that scores gets it
  };
  clock: {
    mode: ClockMode;
    durationSec: number; // starting time for countdown
    buzzer: boolean;
    stopAtWin: boolean;
  };
  periods: {
    enabled: boolean;
    label: string; // "Period", "Set", "Half", "Round"
    count: number;
  };
  quickActions: QuickAction[];
  theme: Theme;
}

export interface Preset {
  id: string;
  name: string;
  builtIn?: boolean;
  config: GameConfig;
}

// ---------- Live game (what changes while playing) ----------

export interface ClockState {
  running: boolean;
  elapsedMs: number; // time elapsed before the current run started
  startedAt: number | null; // epoch ms the current run started
}

export interface GameResult {
  endedAt: number;
  winnerId: string | null;
  scores: Record<string, number>;
  names: Record<string, string>;
}

export interface GameState {
  scores: Record<string, number>;
  possession: string | null;
  period: number;
  /** Set when the game ends: by reaching the winning score, or when time runs out. */
  ended: { winnerId: string | null; reason: 'score' | 'time' } | null;
  winDismissed: boolean; // coach chose "keep playing"
  gamesWon: Record<string, number>;
  results: GameResult[];
  lastScorer: string | null;
  scoreBump: Record<string, number>; // increments on each change, drives the animation
  /** Queen of the Court: who is on court and who is waiting. a = Queen's side (or court side A). */
  court: Court | null;
}

export interface Court {
  a: string | null;
  b: string | null;
  queue: string[];
}

export interface AppState {
  version: 1;
  config: GameConfig;
  game: GameState;
  clock: ClockState;
  history: GameState[]; // undo stack
  presets: Preset[]; // the coach's own presets (built-ins live in code)
  activePresetId: string | null;
  locked: boolean;
  remote: { enabled: boolean; room: string };
}
