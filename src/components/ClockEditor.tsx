import { useState } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { clockElapsed } from '../state/reducer';
import { Modal } from './Modal';
import { Stepper } from './Controls';

export function ClockEditor({ onClose }: { onClose: () => void }) {
  const { config, clock } = useAppState();
  const dispatch = useDispatch();
  const elapsed = clockElapsed(clock);
  const shown = config.clock.mode === 'down' ? config.clock.durationSec * 1000 - elapsed : elapsed;
  const secs = Math.max(0, Math.ceil(shown / 1000));
  const [m, setM] = useState(Math.floor(secs / 60));
  const [s, setS] = useState(secs % 60);

  return (
    <Modal
      title="Set clock"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={() => { dispatch({ type: 'clockSet', ms: (m * 60 + s) * 1000 }); onClose(); }}>
            Set
          </button>
        </>
      }
    >
      <div className="clock-edit">
        <label>Minutes<Stepper label="Minutes" value={m} min={0} max={config.clock.mode === 'down' ? Math.floor(config.clock.durationSec / 60) : 999} onChange={setM} /></label>
        <label>Seconds<Stepper label="Seconds" value={s} min={0} max={59} onChange={setS} /></label>
      </div>
      <p className="muted small">The clock pauses when you set it. To change the full game length, use Game setup.</p>
    </Modal>
  );
}
