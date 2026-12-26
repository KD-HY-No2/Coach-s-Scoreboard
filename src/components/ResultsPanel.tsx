import { useState, type CSSProperties } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { Modal, ConfirmDialog } from './Modal';
import { IconTrophy } from './Icons';

/** Today's practice: who won each game, and total wins per team. */
export function ResultsPanel({ onClose }: { onClose: () => void }) {
  const { config, game } = useAppState();
  const dispatch = useDispatch();
  const [confirmClear, setConfirmClear] = useState(false);
  const results = [...game.results].reverse();
  const color = (id: string | null) => config.teams.find((t) => t.id === id)?.color ?? '#6b7280';
  const standings = [...config.teams].sort((a, b) => (game.gamesWon[b.id] ?? 0) - (game.gamesWon[a.id] ?? 0));
  const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <Modal
      title="Results"
      onClose={onClose}
      footer={
        results.length > 0 ? (
          <button className="btn ghost" onClick={() => setConfirmClear(true)}>Clear results</button>
        ) : undefined
      }
    >
      {results.length === 0 ? (
        <div className="empty-state">
          <IconTrophy />
          <p>No finished games yet.</p>
          <p className="muted small">Each time a team wins, the game is added here, so you can see how practice went.</p>
        </div>
      ) : (
        <>
          <h3 className="list-title">Games won</h3>
          <div className="standings-grid">
            {standings.map((t) => (
              <div key={t.id} className="standing-card" style={{ '--c': t.color } as CSSProperties}>
                <span className="swatch" />
                <span className="n">{t.name}</span>
                <b>{game.gamesWon[t.id] ?? 0}</b>
              </div>
            ))}
          </div>

          <h3 className="list-title">Game by game</h3>
          <ol className="results-list">
            {results.map((r, i) => {
              const ids = Object.keys(r.scores).sort((a, b) => r.scores[b] - r.scores[a]);
              return (
                <li key={r.endedAt + '-' + i}>
                  <span className="result-num">#{results.length - i}</span>
                  <div className="result-main">
                    <div className="result-winner">
                      <span className="swatch" style={{ background: color(r.winnerId) }} />
                      {r.winnerId ? `${r.names[r.winnerId] ?? 'Team'} won` : 'Tie game'}
                    </div>
                    <div className="result-scores muted small">
                      {ids.map((id) => `${r.names[id] ?? 'Team'} ${r.scores[id]}`).join(' · ')}
                    </div>
                  </div>
                  <span className="result-time muted small">{time(r.endedAt)}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {confirmClear && (
        <ConfirmDialog
          title="Clear results?"
          message="This removes the game-by-game list and resets games won. The current game’s score isn’t touched."
          confirmLabel="Clear"
          danger
          onClose={() => setConfirmClear(false)}
          onConfirm={() => dispatch({ type: 'clearResults' })}
        />
      )}
    </Modal>
  );
}
