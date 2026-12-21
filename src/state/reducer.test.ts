import { describe, expect, it } from 'vitest';
import { reducer, type Action } from './reducer';
import { initialState } from './storage';
import { BUILT_IN_PRESETS } from '../defaults';
import { findWinner, isGamePoint } from './logic';
import type { AppState } from '../types';

const run = (s: AppState, ...actions: Action[]) => actions.reduce(reducer, s);
const load = (name: string) => {
  const preset = BUILT_IN_PRESETS.find((p) => p.name === name)!;
  return reducer(initialState(), { type: 'loadPreset', preset });
};
const points = (teamId: string, n: number): Action[] => Array.from({ length: n }, () => ({ type: 'score', teamId, delta: 1 }));

describe('scoring', () => {
  it('adds and removes points', () => {
    const s = run(load('Volleyball'), { type: 'score', teamId: 't1', delta: 1 }, { type: 'score', teamId: 't1', delta: 1 }, { type: 'score', teamId: 't1', delta: -1 });
    expect(s.game.scores.t1).toBe(1);
  });

  it('undo steps back one change at a time', () => {
    let s = run(load('Volleyball'), ...points('t1', 3));
    s = reducer(s, { type: 'undo' });
    expect(s.game.scores.t1).toBe(2);
  });

  it('volleyball: the scoring team gets the serve', () => {
    const s = run(load('Volleyball'), { type: 'score', teamId: 't2', delta: 1 });
    expect(s.game.possession).toBe('t2');
  });

  it('volleyball: must win by 2', () => {
    let s = run(load('Volleyball'), ...points('t1', 24), ...points('t2', 24), ...points('t1', 1));
    expect(s.game.ended).toBeNull();
    expect(isGamePoint(s.config, s.game, 't1')).toBe(true);
    s = run(s, ...points('t1', 1));
    expect(s.game.ended?.winnerId).toBe('t1');
    expect(s.game.gamesWon.t1).toBe(1);
  });

  it('score cap wins without a 2-point lead', () => {
    const s = run(load('First to 11'), ...points('t1', 14), ...points('t2', 14), ...points('t1', 1));
    expect(s.game.ended?.winnerId).toBe('t1');
  });

  it('wipeout quick button sets score to 0', () => {
    let s = run(load('Wipeout'), ...points('t1', 12));
    s = reducer(s, { type: 'quickAction', teamId: 't1', actionId: 'wipe' });
    expect(s.game.scores.t1).toBe(0);
  });

  it('handicap: new games start at the head-start score', () => {
    let s = load('First to 11');
    s = reducer(s, { type: 'updateConfig', config: { ...s.config, teams: s.config.teams.map((t) => (t.id === 't2' ? { ...t, handicap: 4 } : t)) } });
    expect(s.game.scores.t2).toBe(4);
    s = run(s, ...points('t1', 11), { type: 'nextGame' });
    expect(s.game.scores).toEqual({ t1: 0, t2: 4 });
    expect(s.game.gamesWon.t1).toBe(1);
  });

  it('locked board ignores taps', () => {
    const s = run(load('Volleyball'), { type: 'toggleLock' }, ...points('t1', 3));
    expect(s.game.scores.t1).toBe(0);
  });

  it('renaming a team keeps the score', () => {
    const s = run(load('Volleyball'), ...points('t1', 5), { type: 'renameTeam', teamId: 't1', name: 'Sharks' });
    expect(s.config.teams[0].name).toBe('Sharks');
    expect(s.game.scores.t1).toBe(5);
  });

  it('timed game: time running out ends it with the leader winning', () => {
    const s = run(load('Timed scrimmage'), ...points('t2', 3), { type: 'clockExpire' });
    expect(s.game.ended).toEqual({ winnerId: 't2', reason: 'time' });
  });

  it('three teams: winner needs to beat the second place team', () => {
    const cfg = { ...load('First to 11').config };
    cfg.teams = [...cfg.teams, { id: 't3', name: 'C', color: '#000', handicap: 0 }];
    expect(findWinner(cfg, { t1: 11, t2: 10, t3: 3 })).toBeNull();
    expect(findWinner(cfg, { t1: 12, t2: 10, t3: 3 })).toBe('t1');
  });
});
