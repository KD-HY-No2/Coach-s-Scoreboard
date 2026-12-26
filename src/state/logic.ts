import type { Court, GameConfig, GameState } from '../types';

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

/** True when one more tap (or rally win) would win the game for this team. */
export function isGamePoint(config: GameConfig, game: GameState, teamId: string): boolean {
  if (!config.scoring.gamePointGlow || game.ended) return false;
  if (config.scoring.target == null) return false;
  let gain = config.scoring.tapAmount;
  if (config.mode === 'queens') {
    if (!rallyEarnsPoint(config, game.court, teamId)) return false;
    gain = 1;
  }
  const next = { ...game.scores, [teamId]: (game.scores[teamId] ?? 0) + gain };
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

// ---------- Queen of the Court ----------

/** Starting line-up: first two teams on court, the rest wait in order. */
export function initialCourt(teamIds: string[]): Court {
  return { a: teamIds[0] ?? null, b: teamIds[1] ?? null, queue: teamIds.slice(2) };
}

/** Does winning a rally earn this team a point? (Only matters with the Queen's-side-only rule.) */
export function rallyEarnsPoint(config: GameConfig, court: Court | null, teamId: string): boolean {
  if (!court || (court.a !== teamId && court.b !== teamId)) return false;
  if (config.queens.rotation === 'queenSide' && config.queens.scoreOnlyOnQueenSide) return court.a === teamId;
  return true;
}

/** Who goes where after a team wins a rally. */
export function rotateCourt(config: GameConfig, court: Court, winnerId: string): Court {
  const { a, b, queue } = court;
  if (winnerId !== a && winnerId !== b) return court;
  const loser = winnerId === a ? b : a;
  const line = [...queue];
  if (loser) line.push(loser); // loser goes to the back of the line
  const incoming = line.shift() ?? null;
  if (config.queens.rotation === 'queenSide') return { a: winnerId, b: incoming, queue: line };
  return winnerId === a ? { a: winnerId, b: incoming, queue: line } : { a: incoming, b: winnerId, queue: line };
}

/** Keep the line-up valid when teams are added or removed. */
export function syncCourt(court: Court | null, teamIds: string[]): Court {
  if (!court) return initialCourt(teamIds);
  const valid = new Set(teamIds);
  let a = court.a && valid.has(court.a) ? court.a : null;
  let b = court.b && valid.has(court.b) ? court.b : null;
  const queue = court.queue.filter((id) => valid.has(id) && id !== a && id !== b);
  for (const id of teamIds) if (id !== a && id !== b && !queue.includes(id)) queue.push(id); // new teams join the line
  if (!a) a = queue.shift() ?? null;
  if (!b) b = queue.shift() ?? null;
  return { a, b, queue };
}

export function shuffled<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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
    court: config.mode === 'queens' ? initialCourt(config.teams.map((t) => t.id)) : null,
  };
}
