import type { GameConfig, GameState } from '../types';

/**
 * Decide whether someone has won, given the rules and the current scores.
 * Returns the winning team's id, or null if the game is still going.
 */
export function findWinner(config: GameConfig, scores: Record<string, number>): string | null {
  const { target, winBy2, cap } = config.scoring;
  if (target == null) return null;
  const ranked = config.teams
    .map((t) => ({ id: t.id, score: scores[t.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);
  if (ranked.length === 0) return null;
  const leader = ranked[0];
  const second = ranked[1]?.score ?? -Infinity;
  const lead = leader.score - second;
  if (lead <= 0) return null;
  if (cap != null && leader.score >= cap) return leader.id;
  if (leader.score >= target && (!winBy2 || lead >= 2)) return leader.id;
  return null;
}

/** True when one more tap would win the game for this team. */
export function isGamePoint(config: GameConfig, game: GameState, teamId: string): boolean {
  if (!config.scoring.gamePointGlow || game.ended) return false;
  if (config.scoring.target == null) return false;
  const next = { ...game.scores, [teamId]: (game.scores[teamId] ?? 0) + config.scoring.tapAmount };
  return findWinner(config, next) === teamId;
}

/** The team with the highest score, or null on a tie. */
export function leaderOf(config: GameConfig, scores: Record<string, number>): string | null {
  const ranked = config.teams
    .map((t) => ({ id: t.id, score: scores[t.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);
  if (ranked.length === 0) return null;
  if (ranked.length > 1 && ranked[0].score === ranked[1].score) return null;
  return ranked[0].id;
}

export function startingScores(config: GameConfig): Record<string, number> {
  return Object.fromEntries(config.teams.map((t) => [t.id, t.handicap]));
}

export function freshGame(config: GameConfig, keep?: Pick<GameState, 'gamesWon' | 'results'>): GameState {
  return {
    scores: startingScores(config),
    possession: null,
    period: 1,
    ended: null,
    winDismissed: false,
    gamesWon: keep?.gamesWon ?? Object.fromEntries(config.teams.map((t) => [t.id, 0])),
    results: keep?.results ?? [],
    lastScorer: null,
    scoreBump: {},
  };
}
