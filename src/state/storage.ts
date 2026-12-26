import type { AppState } from '../types';
import { DEFAULT_CONFIG, BUILT_IN_PRESETS } from '../defaults';
import { freshGame } from './logic';

const KEY = 'coachs-scoreboard:v1';

export function initialState(): AppState {
  const config = structuredClone(DEFAULT_CONFIG);
  return {
    version: 1,
    config,
    game: freshGame(config),
    clock: { running: false, elapsedMs: 0, startedAt: null },
    history: [],
    presets: [],
    activePresetId: BUILT_IN_PRESETS[0].id,
    locked: false,
    remote: { enabled: false, room: '' },
  };
}

/** Load the saved game from this device. Falls back to a fresh start if nothing is saved. */
export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const saved = JSON.parse(raw) as Partial<AppState>;
    if (saved.version !== 1 || !saved.config || !saved.game) return initialState();
    const fresh = initialState();
    return {
      ...fresh,
      ...saved,
      // fill in any settings added in newer versions of the app
      config: {
        ...fresh.config,
        ...saved.config,
        scoring: { ...fresh.config.scoring, ...saved.config.scoring },
        possession: { ...fresh.config.possession, ...saved.config.possession },
        clock: { ...fresh.config.clock, ...saved.config.clock },
        periods: { ...fresh.config.periods, ...saved.config.periods },
        queens: { ...fresh.config.queens, ...saved.config.queens },
      },
      game: { ...freshGame(saved.config), ...saved.game },
      history: saved.history ?? [],
      presets: saved.presets ?? [],
      remote: saved.remote ?? fresh.remote,
    } as AppState;
  } catch {
    return initialState();
  }
}

/** Save everything immediately; called after every change so a refresh never loses the score. */
export function saveState(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (e.g. some private-browsing modes): trim undo history and retry once.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...state, history: state.history.slice(-20) }));
    } catch {
      /* nothing more we can do */
    }
  }
}
