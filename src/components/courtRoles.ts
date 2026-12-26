import type { Court, Rotation } from '../types';

export interface CourtRole {
  onCourt: boolean;
  side: 'a' | 'b' | null;
  linePosition: number | null; // 0 = next up
}

export function courtRole(court: Court | null, teamId: string): CourtRole {
  if (!court) return { onCourt: false, side: null, linePosition: null };
  if (court.a === teamId) return { onCourt: true, side: 'a', linePosition: null };
  if (court.b === teamId) return { onCourt: true, side: 'b', linePosition: null };
  const i = court.queue.indexOf(teamId);
  return { onCourt: false, side: null, linePosition: i >= 0 ? i : null };
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

export function roleLabel(role: CourtRole, rotation: Rotation): string {
  if (role.side === 'a') return rotation === 'queenSide' ? 'Queen' : 'On court';
  if (role.side === 'b') return rotation === 'queenSide' ? 'Challenger' : 'On court';
  if (role.linePosition === 0) return 'Next up';
  if (role.linePosition != null) return `${ordinal(role.linePosition + 1)} in line`;
  return '';
}
