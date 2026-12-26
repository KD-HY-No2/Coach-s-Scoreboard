import { useState, type CSSProperties } from 'react';
import type { GameConfig, Preset } from '../types';
import { useAppState, useDispatch } from '../state/store';
import { BUILT_IN_PRESETS } from '../defaults';
import { startingScores } from '../state/logic';
import { Modal, ConfirmDialog } from './Modal';
import { IconCheck, IconTrash } from './Icons';

export function describe(c: GameConfig): string {
  const parts: string[] = [];
  if (c.mode === 'queens') parts.push(c.queens.rotation === 'queenSide' ? 'Queen’s side' : 'Loser swaps out');
  parts.push(`${c.teams.length} team${c.teams.length === 1 ? '' : 's'}`);
  if (c.scoring.target != null) parts.push(`to ${c.scoring.target}${c.scoring.winBy2 ? ', win by 2' : ''}`);
  if (c.clock.mode === 'down') parts.push(`${Math.round(c.clock.durationSec / 60)} min clock`);
  if (c.clock.mode === 'up') parts.push('stopwatch');
  if (c.possession.enabled && c.mode !== 'queens') parts.push(c.possession.autoToScorer ? `auto ${c.possession.label.toLowerCase()}` : c.possession.label.toLowerCase());
  if (c.quickActions.length) parts.push(c.quickActions.map((q) => q.label).join(' '));
  return parts.join(' · ');
}

export function PresetsPanel({ onClose }: { onClose: () => void }) {
  const { presets, activePresetId, config, game } = useAppState();
  const dispatch = useDispatch();
  const [name, setName] = useState('');
  const [pending, setPending] = useState<Preset | null>(null);
  const [saved, setSaved] = useState(false);
  const active = presets.find((p) => p.id === activePresetId);

  const start = startingScores(config);
  const inProgress = config.teams.some((t) => game.scores[t.id] !== start[t.id]);

  const load = (p: Preset) => {
    if (inProgress) setPending(p);
    else {
      dispatch({ type: 'loadPreset', preset: p });
      onClose();
    }
  };

  const card = (p: Preset) => (
    <div key={p.id} className={`preset-card ${p.id === activePresetId ? 'on' : ''}`}>
      <button className="preset-main" onClick={() => load(p)}>
        <span className="preset-colors">
          {p.config.teams.map((t) => (
            <i key={t.id} style={{ '--c': t.color } as CSSProperties} />
          ))}
        </span>
        <b>{p.name}</b>
        <small>{describe(p.config)}</small>
      </button>
      {!p.builtIn && (
        <button className="icon-btn sm" onClick={() => dispatch({ type: 'deletePreset', id: p.id })} aria-label={`Delete ${p.name}`}>
          <IconTrash />
        </button>
      )}
    </div>
  );

  return (
    <Modal title="Presets" onClose={onClose}>
      <h3 className="list-title">My presets</h3>
      {presets.length === 0 ? (
        <p className="muted small">Set up a game the way you like it in Game setup, then save it here.</p>
      ) : (
        <div className="preset-grid">{presets.map(card)}</div>
      )}

      <form
        className="save-preset"
        onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: 'savePreset', name: name || config.sport || 'My preset' });
          setName('');
          setSaved(true);
        }}
      >
        <input className="text-input" placeholder="Name this setup…" value={name} maxLength={32} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
        <button className="btn primary" type="submit">Save current setup</button>
      </form>
      {active && (
        <button className="btn ghost full" onClick={() => { dispatch({ type: 'updatePreset', id: active.id }); setSaved(true); }}>
          Update “{active.name}” with current setup
        </button>
      )}
      {saved && <p className="saved-note"><IconCheck /> Saved</p>}

      <h3 className="list-title">Starters</h3>
      <div className="preset-grid">{BUILT_IN_PRESETS.map(card)}</div>

      {pending && (
        <ConfirmDialog
          title={`Load “${pending.name}”?`}
          message="This starts a new game. The current score will be cleared."
          confirmLabel="Load preset"
          onClose={() => setPending(null)}
          onConfirm={() => {
            dispatch({ type: 'loadPreset', preset: pending });
            onClose();
          }}
        />
      )}
    </Modal>
  );
}
