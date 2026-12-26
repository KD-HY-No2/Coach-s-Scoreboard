import type { AppState, ClockState, GameConfig, GameState, Preset } from '../types';
import { findWinner, freshGame, leaderOf, rallyEarnsPoint, rotateCourt, shuffled, syncCourt, initialCourt } from './logic';
import { uid } from '../lib/util';
import { DEFAULT_CONFIG } from '../defaults';

export type Action =
  | { type: 'score'; teamId: string; delta: number }
  | { type: 'setScore'; teamId: string; value: number }
  | { type: 'quickAction'; teamId: string; actionId: string }
  | { type: 'setPossession'; teamId: string | null }
  | { type: 'cyclePossession' }
  | { type: 'setPeriod'; value: number }
  | { type: 'undo' }
  | { type: 'dismissWin' }
  | { type: 'nextGame' }
  | { type: 'resetGame' }
  | { type: 'resetMatch' }
  | { type: 'clockToggle'; now: number }
  | { type: 'clockReset' }
  | { type: 'clockSet'; ms: number }
  | { type: 'clockExpire' }
  | { type: 'nextPeriod' }
  | { type: 'renameTeam'; teamId: string; name: string }
  | { type: 'updateConfig'; config: GameConfig }
  | { type: 'loadPreset'; preset: Preset }
  | { type: 'savePreset'; name: string }
  | { type: 'updatePreset'; id: string }
  | { type: 'deletePreset'; id: string }
  | { type: 'toggleLock' }
  | { type: 'rallyWin'; teamId: string }
  | { type: 'shuffleCourt' }
  | { type: 'clearResults' }
  | { type: 'remoteEnable'; room: string }
  | { type: 'remoteDisable' };

const HISTORY_LIMIT = 200;
const freshDefaults = (): GameConfig => structuredClone(DEFAULT_CONFIG);
const stoppedClock = (): ClockState => ({ running: false, elapsedMs: 0, startedAt: null });

export function clockElapsed(clock: ClockState, now = Date.now()): number {
  return clock.elapsedMs + (clock.running && clock.startedAt != null ? now - clock.startedAt : 0);
}

function pauseClock(clock: ClockState, now = Date.now()): ClockState {
  if (!clock.running) return clock;
  return { running: false, elapsedMs: clockElapsed(clock, now), startedAt: null };
}

/** Apply a change to the live game, saving the previous version for Undo. */
function withHistory(state: AppState, game: GameState): AppState {
  if (game === state.game) return state;
  return { ...state, game, history: [...state.history, state.game].slice(-HISTORY_LIMIT) };
}

/** Change a team's score and handle everything that follows (possession, win). */
function changeScore(state: AppState, teamId: string, next: number, patch?: Partial<GameState>): AppState {
  const { config, game } = state;
  const current = game.scores[teamId] ?? 0;
  if (next === current && !patch) return state;
  const scores = { ...game.scores, [teamId]: next };
  const gained = next > current;

  let possession = game.possession;
  if (gained && config.possession.enabled && config.possession.autoToScorer) possession = teamId;

  let updated: GameState = {
    ...game,
    scores,
    possession,
    lastScorer: gained ? teamId : game.lastScorer,
    scoreBump: next === current ? game.scoreBump : { ...game.scoreBump, [teamId]: (game.scoreBump[teamId] ?? 0) + 1 },
    ...patch,
  };

  let clock = state.clock;
  if (!game.ended) {
    const winnerId = findWinner(config, scores);
    if (winnerId) {
      updated = endGame(config, updated, winnerId, 'score');
      if (config.clock.stopAtWin) clock = pauseClock(clock);
    }
  }
  return { ...withHistory(state, updated), clock };
}

function endGame(config: GameConfig, game: GameState, winnerId: string | null, reason: 'score' | 'time'): GameState {
  const gamesWon = { ...game.gamesWon };
  if (winnerId) gamesWon[winnerId] = (gamesWon[winnerId] ?? 0) + 1;
  return {
    ...game,
    ended: { winnerId, reason },
    winDismissed: false,
    gamesWon,
    results: [
      ...game.results,
      {
        endedAt: Date.now(),
        winnerId,
        scores: { ...game.scores },
        names: Object.fromEntries(config.teams.map((t) => [t.id, t.name])),
      },
    ].slice(-100),
  };
}

/** When teams are added/removed in settings, keep the live game in step. */
function syncGameToConfig(prev: GameConfig, config: GameConfig, game: GameState): GameState {
  const prevById = Object.fromEntries(prev.teams.map((t) => [t.id, t]));
  // If nobody has scored yet, a changed handicap should show up immediately.
  const untouched = prev.teams.every((t) => (game.scores[t.id] ?? 0) === t.handicap);
  const scores: Record<string, number> = {};
  const gamesWon: Record<string, number> = {};
  for (const t of config.teams) {
    const existed = t.id in prevById;
    scores[t.id] = existed && !untouched ? (game.scores[t.id] ?? 0) : t.handicap;
    gamesWon[t.id] = game.gamesWon[t.id] ?? 0;
  }
  const possession =
    config.possession.enabled && game.possession && scores[game.possession] !== undefined ? game.possession : null;
  const court = config.mode === 'queens' ? syncCourt(game.court, config.teams.map((t) => t.id)) : null;
  return { ...game, scores, gamesWon, possession, court };
}

export function reducer(state: AppState, action: Action): AppState {
  // Note: "lock" only blocks taps on the board itself (handled in the screen code),
  // so a phone remote can still keep score while the board is locked.
  const { config, game } = state;

  switch (action.type) {
    case 'score': {
            const next = (game.scores[action.teamId] ?? 0) + action.delta;
      return changeScore(state, action.teamId, next);
    }
    case 'setScore':
            return changeScore(state, action.teamId, action.value);

    case 'quickAction': {
            const qa = config.quickActions.find((q) => q.id === action.actionId);
      if (!qa) return state;
      const cur = game.scores[action.teamId] ?? 0;
      return changeScore(state, action.teamId, qa.kind === 'set' ? qa.amount : cur + qa.amount);
    }

    case 'setPossession':
      if (!config.possession.enabled) return state;
      return withHistory(state, { ...game, possession: action.teamId });

    case 'cyclePossession': {
      if (!config.possession.enabled || config.teams.length === 0) return state;
      const ids = config.teams.map((t) => t.id);
      const i = game.possession ? ids.indexOf(game.possession) : -1;
      return withHistory(state, { ...game, possession: ids[(i + 1) % ids.length] });
    }

    case 'setPeriod': {
            const value = Math.max(1, Math.min(99, action.value));
      if (value === game.period) return state;
      return withHistory(state, { ...game, period: value });
    }

    case 'nextPeriod': {
            return {
        ...withHistory(state, { ...game, period: Math.min(99, game.period + 1) }),
        clock: stoppedClock(),
      };
    }

    case 'undo': {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return { ...state, game: prev, history: state.history.slice(0, -1) };
    }

    case 'dismissWin':
      return { ...state, game: { ...game, winDismissed: true } };

    case 'nextGame':
    case 'resetGame': {
      const next = freshGame(config, { gamesWon: game.gamesWon, results: game.results });
      // With no clock, the period counter counts games (e.g. volleyball sets), so move it on.
      if (action.type === 'nextGame' && config.periods.enabled && config.clock.mode === 'none')
        next.period = Math.min(99, game.period + 1);
      return { ...withHistory(state, next), clock: stoppedClock() };
    }

    case 'resetMatch':
      return { ...withHistory(state, freshGame(config)), clock: stoppedClock() };

    // ----- clock -----
    case 'clockToggle': {
      if (config.clock.mode === 'none') return state;
      if (state.clock.running) return { ...state, clock: pauseClock(state.clock, action.now) };
      // Don't start a countdown that's already at zero
      if (config.clock.mode === 'down' && state.clock.elapsedMs >= config.clock.durationSec * 1000) return state;
      return { ...state, clock: { ...state.clock, running: true, startedAt: action.now } };
    }
    case 'clockReset':
      return { ...state, clock: stoppedClock() };
    case 'clockSet': {
      // ms is the time the clock should DISPLAY
      const elapsed =
        config.clock.mode === 'down' ? Math.max(0, config.clock.durationSec * 1000 - action.ms) : Math.max(0, action.ms);
      return { ...state, clock: { running: false, elapsedMs: elapsed, startedAt: null } };
    }
    case 'clockExpire': {
      const clock: ClockState = { running: false, elapsedMs: config.clock.durationSec * 1000, startedAt: null };
      const finalPeriod = !config.periods.enabled || game.period >= config.periods.count;
      // Timed game with no winning score: time running out ends the game.
      if (finalPeriod && config.scoring.target == null && !game.ended) {
        return { ...withHistory(state, endGame(config, game, leaderOf(config, game.scores), 'time')), clock };
      }
      return { ...state, clock };
    }

    // ----- setup -----
    case 'renameTeam': {
      const name = action.name.trim().slice(0, 24);
      if (!name) return state;
      return {
        ...state,
        config: { ...config, teams: config.teams.map((t) => (t.id === action.teamId ? { ...t, name } : t)) },
      };
    }
    case 'updateConfig': {
      let clock = state.clock;
      if (action.config.clock.mode !== config.clock.mode || action.config.clock.durationSec !== config.clock.durationSec)
        clock = stoppedClock();
      // Switching between standard and Queen of the Court starts a fresh game.
      const modeChanged = action.config.mode !== config.mode;
      return {
        ...state,
        config: action.config,
        game: modeChanged
          ? freshGame(action.config, { gamesWon: syncGameToConfig(config, action.config, game).gamesWon, results: game.results })
          : syncGameToConfig(config, action.config, game),
        clock: modeChanged ? stoppedClock() : clock,
        history: modeChanged ? [] : state.history,
      };
    }
    case 'loadPreset': {
      const defaults = freshDefaults();
      const cfg: GameConfig = { ...defaults, ...structuredClone(action.preset.config) };
      cfg.queens = { ...defaults.queens, ...cfg.queens };
      return {
        ...state,
        config: cfg,
        game: freshGame(cfg),
        clock: stoppedClock(),
        history: [],
        activePresetId: action.preset.id,
        locked: false,
      };
    }
    case 'savePreset': {
      const preset: Preset = { id: uid(), name: action.name.trim() || 'My preset', config: structuredClone(config) };
      return { ...state, presets: [...state.presets, preset], activePresetId: preset.id };
    }
    case 'updatePreset':
      return {
        ...state,
        presets: state.presets.map((p) => (p.id === action.id ? { ...p, config: structuredClone(config) } : p)),
      };
    case 'deletePreset':
      return {
        ...state,
        presets: state.presets.filter((p) => p.id !== action.id),
        activePresetId: state.activePresetId === action.id ? null : state.activePresetId,
      };

    case 'toggleLock':
      return { ...state, locked: !state.locked };

    // ----- Queen of the Court -----
    case 'rallyWin': {
      if (config.mode !== 'queens' || !game.court) return state;
      const { court } = game;
      if (action.teamId !== court.a && action.teamId !== court.b) return state;
      const nextCourt = rotateCourt(config, court, action.teamId);
      const cur = game.scores[action.teamId] ?? 0;
      const earns = rallyEarnsPoint(config, court, action.teamId);
      return changeScore(state, action.teamId, earns ? cur + 1 : cur, { court: nextCourt });
    }
    case 'shuffleCourt': {
      if (config.mode !== 'queens') return state;
      return withHistory(state, { ...game, court: initialCourt(shuffled(config.teams.map((t) => t.id))) });
    }

    case 'clearResults':
      return {
        ...state,
        game: { ...game, results: [], gamesWon: Object.fromEntries(config.teams.map((t) => [t.id, 0])) },
      };

    // ----- phone remote -----
    case 'remoteEnable':
      return { ...state, remote: { enabled: true, room: action.room } };
    case 'remoteDisable':
      return { ...state, remote: { ...state.remote, enabled: false } };
  }
}
