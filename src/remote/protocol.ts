import type { Action } from '../state/reducer';
import type { AppState, ClockState, GameConfig, GameState } from '../types';

/**
 * How the board and a phone remote talk.
 * The board is the "source of truth": it keeps the real score and saves it.
 * The phone sends button presses; the board applies them and sends back the new state.
 * Our small server only passes messages between the two. It stores nothing.
 */

// Letters/numbers that can't be confused with each other (no 0/O, 1/I/L)
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_LENGTH = 6;

export function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_LENGTH));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_LENGTH);
}

export const isValidRoom = (code: string) => /^[A-Z0-9]{6}$/.test(code);

export function remoteUrl(room: string): string {
  return `${location.origin}${location.pathname}#/remote/${room}`;
}

export function socketUrl(room: string, role: 'host' | 'remote'): string {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/ws?room=${room}&role=${role}`;
}

/** What the board sends to remotes after every change. */
export interface RemoteSnapshot {
  type: 'state';
  config: GameConfig;
  game: GameState;
  clock: ClockState;
  locked: boolean;
  canUndo: boolean;
  hostNow: number; // the board's clock, so the phone can show the same game time
}

export function makeSnapshot(state: AppState): RemoteSnapshot {
  return {
    type: 'state',
    config: state.config,
    game: { ...state.game, results: state.game.results.slice(-30) },
    clock: state.clock,
    locked: state.locked,
    canUndo: state.history.length > 0,
    hostNow: Date.now(),
  };
}

/** Messages that travel over the connection. */
export type Message =
  | RemoteSnapshot
  | { type: 'action'; action: Action }
  | { type: 'hello' } // remote asks for the current state
  | { type: 'peers'; remotes: number } // from the server, to the board
  | { type: 'host'; online: boolean }; // from the server, to remotes

/** The only things a remote is allowed to do. (It can't change setup or presets.) */
const ALLOWED = new Set<Action['type']>([
  'score', 'quickAction', 'setPossession', 'cyclePossession', 'setPeriod', 'nextPeriod',
  'undo', 'dismissWin', 'nextGame', 'resetGame', 'clockToggle', 'clockReset',
  'renameTeam', 'toggleLock', 'rallyWin', 'shuffleCourt',
]);

/** Check a remote's request before the board applies it. Returns null if it isn't allowed. */
export function sanitizeRemoteAction(raw: unknown, now = Date.now()): Action | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (typeof a.type !== 'string' || !ALLOWED.has(a.type as Action['type'])) return null;
  const str = (v: unknown) => typeof v === 'string' && v.length <= 40;
  const num = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max;
  switch (a.type) {
    case 'score':
      return str(a.teamId) && num(a.delta, 100) ? { type: 'score', teamId: a.teamId as string, delta: a.delta as number } : null;
    case 'quickAction':
      return str(a.teamId) && str(a.actionId) ? { type: 'quickAction', teamId: a.teamId as string, actionId: a.actionId as string } : null;
    case 'setPossession':
      return a.teamId === null || str(a.teamId) ? { type: 'setPossession', teamId: (a.teamId as string) ?? null } : null;
    case 'setPeriod':
      return num(a.value, 99) ? { type: 'setPeriod', value: a.value as number } : null;
    case 'renameTeam':
      return str(a.teamId) && str(a.name) ? { type: 'renameTeam', teamId: a.teamId as string, name: a.name as string } : null;
    case 'rallyWin':
      return str(a.teamId) ? { type: 'rallyWin', teamId: a.teamId as string } : null;
    case 'clockToggle':
      return { type: 'clockToggle', now }; // always use the board's own clock
    default:
      return { type: a.type } as Action;
  }
}
