import { useEffect, useState } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { clockElapsed } from '../state/reducer';
import { formatClock } from '../lib/util';
import { buzz, primeAudio } from '../lib/sound';
import { IconMinus, IconNewGame, IconPause, IconPencil, IconPlay, IconPlus } from './Icons';

/** The clock and period display that sits above the team panels. */
export function ClockStrip({ onEditClock }: { onEditClock: () => void }) {
  const { config, clock, game, locked } = useAppState();
  const dispatch = useDispatch();
  const [now, setNow] = useState(Date.now());

  const mode = config.clock.mode;
  const durationMs = config.clock.durationSec * 1000;
  const elapsed = clockElapsed(clock, now);
  const display = mode === 'down' ? durationMs - elapsed : elapsed;
  const expired = mode === 'down' && display <= 0;

  // Redraw ~10x per second while running
  useEffect(() => {
    if (!clock.running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [clock.running]);

  // Countdown hit zero
  useEffect(() => {
    if (clock.running && expired) {
      if (config.clock.buzzer) buzz();
      dispatch({ type: 'clockExpire' });
    }
  }, [clock.running, expired, config.clock.buzzer, dispatch]);

  const showClock = mode !== 'none';
  const showPeriod = config.periods.enabled;
  if (!showClock && !showPeriod) return null;

  const canNextPeriod = showPeriod && expired && game.period < config.periods.count;

  return (
    <section className="center-strip">
      {showClock && (
        <div className={`clock ${clock.running ? 'running' : 'paused'} ${expired ? 'expired' : ''}`}>
          <button
            className="clock-face"
            onClick={() => {
              primeAudio();
              if (canNextPeriod) dispatch({ type: 'nextPeriod' });
              else dispatch({ type: 'clockToggle', now: Date.now() });
            }}
            title={clock.running ? 'Pause clock (Space)' : 'Start clock (Space)'}
          >
            <span className="time">{formatClock(display)}</span>
            <span className="clock-state">
              {canNextPeriod ? (
                <>Next {config.periods.label.toLowerCase()} ›</>
              ) : clock.running ? (
                <><IconPause /> Running</>
              ) : expired ? (
                'Time'
              ) : (
                <><IconPlay /> {elapsed === 0 ? 'Start' : 'Paused'}</>
              )}
            </span>
          </button>
          <div className="clock-tools">
            <button className="icon-btn sm" onClick={() => dispatch({ type: 'clockReset' })} title="Reset clock">
              <IconNewGame />
            </button>
            <button className="icon-btn sm" onClick={onEditClock} title="Set clock">
              <IconPencil />
            </button>
          </div>
        </div>
      )}
      {showPeriod && (
        <div className="period">
          <span className="period-label">{config.periods.label}</span>
          <div className="period-row">
            <button
              className="icon-btn sm"
              disabled={locked || game.period <= 1}
              onClick={() => dispatch({ type: 'setPeriod', value: game.period - 1 })}
              aria-label="Previous period"
            >
              <IconMinus />
            </button>
            <span className="period-num">{game.period}</span>
            <button
              className="icon-btn sm"
              disabled={locked}
              onClick={() => dispatch({ type: 'setPeriod', value: game.period + 1 })}
              aria-label="Next period"
            >
              <IconPlus />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
