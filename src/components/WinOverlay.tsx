import { useEffect, type CSSProperties } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { shade, textOn } from '../lib/util';
import { Confetti } from './Confetti';
import { IconTrophy, IconUndo } from './Icons';

export function WinOverlay() {
  const { config, game } = useAppState();
  const dispatch = useDispatch();
  const ended = game.ended;
  const visible = !!ended && !game.winDismissed;

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key.toLowerCase() === 'n') {
        e.preventDefault();
        dispatch({ type: 'nextGame' });
      } else if (e.key === 'Escape') dispatch({ type: 'dismissWin' });
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [visible, dispatch]);

  if (!visible || !ended) return null;
  const winner = config.teams.find((t) => t.id === ended.winnerId);
  const color = winner?.color ?? '#6b7280';
  const ranked = [...config.teams].sort((a, b) => (game.scores[b.id] ?? 0) - (game.scores[a.id] ?? 0));

  return (
    <div
      className="win-overlay"
      style={{ '--team': color, '--team-lo': shade(color, -0.55), '--on': textOn(color) } as CSSProperties}
    >
      {winner && <Confetti color={color} />}
      <div className="win-card">
        <div className="win-kicker">{ended.reason === 'time' ? "Time's up" : 'Game over'}</div>
        <div className="win-trophy"><IconTrophy /></div>
        <h1 className="win-title">{winner ? `${winner.name} wins!` : "It's a tie!"}</h1>
        <div className="win-scores">
          {ranked.map((t) => (
            <div key={t.id} className="win-score" style={{ '--c': t.color } as CSSProperties}>
              <span className="swatch" />
              <span className="n">{t.name}</span>
              <span className="s">{game.scores[t.id] ?? 0}</span>
              {(game.gamesWon[t.id] ?? 0) > 0 && <span className="w">{game.gamesWon[t.id]}W</span>}
            </div>
          ))}
        </div>
        <div className="win-actions">
          <button className="btn primary big" autoFocus onClick={() => dispatch({ type: 'nextGame' })}>
            Next game
          </button>
          <div className="win-secondary">
            <button className="btn ghost" onClick={() => dispatch({ type: 'undo' })}>
              <IconUndo /> Undo last point
            </button>
            <button className="btn ghost" onClick={() => dispatch({ type: 'dismissWin' })}>
              Keep playing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
