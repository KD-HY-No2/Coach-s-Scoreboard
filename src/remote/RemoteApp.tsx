import { useEffect, useState, type CSSProperties } from 'react';
import type { GameConfig, GameState, TeamConfig } from '../types';
import type { Action } from '../state/reducer';
import { clockElapsed } from '../state/reducer';
import { isGamePoint } from '../state/logic';
import { formatClock, shade, textOn } from '../lib/util';
import { useRemoteClient } from './useRemoteClient';
import { isValidRoom, normalizeRoomCode } from './protocol';
import {
  IconCrown, IconLock, IconMinus, IconNewGame, IconPause, IconPlay, IconPlus, IconShuffle, IconUndo, IconUnlock,
} from '../components/Icons';
import { courtRole, roleLabel } from '../components/courtRoles';

/** The phone remote: big, thumb-friendly buttons that control the scoreboard. */
export function RemoteApp({ room }: { room: string }) {
  const { status, hostOnline, snap, clockOffset, send } = useRemoteClient(room);
  const exit = () => {
    history.replaceState(null, '', location.pathname);
    location.reload();
  };

  const connected = status === 'online' && hostOnline;
  const statusLabel = status !== 'online' ? 'Reconnecting…' : hostOnline ? 'Connected' : 'Scoreboard offline';

  return (
    <div className="remote-app">
      <header className="remote-head">
        <div>
          <div className="remote-title">Remote</div>
          <div className={`link-status ${connected ? 'online' : status === 'online' ? 'connecting' : 'offline'}`}>
            <span className="dot" />
            {statusLabel} · {room.slice(0, 3)} {room.slice(3)}
          </div>
        </div>
        <div className="remote-head-actions">
          <button className="btn ghost" disabled={!snap?.canUndo || !connected} onClick={() => send({ type: 'undo' })}>
            <IconUndo /> Undo
          </button>
          <button className="btn ghost" onClick={exit}>Exit</button>
        </div>
      </header>

      {!snap ? (
        <div className="remote-waiting">
          <div className="spinner" />
          <p><b>Waiting for the scoreboard…</b></p>
          <p className="muted small">
            Make sure the scoreboard is open with the phone remote turned on, and that both devices are online.
          </p>
        </div>
      ) : (
        <RemoteControls
          config={snap.config}
          game={snap.game}
          clock={snap.clock}
          locked={snap.locked}
          clockOffset={clockOffset}
          disabled={!connected}
          send={send}
        />
      )}
    </div>
  );
}

interface ControlsProps {
  config: GameConfig;
  game: GameState;
  clock: import('../types').ClockState;
  locked: boolean;
  clockOffset: number;
  disabled: boolean;
  send: (a: Action) => boolean;
}

function RemoteControls({ config, game, clock, locked, clockOffset, disabled, send }: ControlsProps) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!clock.running) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [clock.running]);

  const ended = game.ended && !game.winDismissed ? game.ended : null;
  const winner = config.teams.find((t) => t.id === ended?.winnerId);
  const elapsed = clockElapsed(clock, now + clockOffset);
  const shown = config.clock.mode === 'down' ? config.clock.durationSec * 1000 - elapsed : elapsed;
  const queens = config.mode === 'queens';

  return (
    <div className={`remote-body ${disabled ? 'is-disabled' : ''}`}>
      {ended && (
        <div className="remote-win" style={teamVars(winner?.color ?? '#6b7280')}>
          <div className="remote-win-title">{winner ? `${winner.name} wins!` : "It's a tie!"}</div>
          <div className="row gap">
            <button className="btn big" onClick={() => send({ type: 'nextGame' })}>Next game</button>
            <button className="btn ghost" onClick={() => send({ type: 'dismissWin' })}>Keep playing</button>
          </div>
        </div>
      )}

      {(config.clock.mode !== 'none' || config.periods.enabled) && (
        <div className="remote-clock">
          {config.clock.mode !== 'none' && (
            <>
              <div className="remote-time">{formatClock(shown)}</div>
              <button className={`btn big ${clock.running ? '' : 'primary'}`} onClick={() => send({ type: 'clockToggle', now: Date.now() })}>
                {clock.running ? <><IconPause /> Pause</> : <><IconPlay /> Start</>}
              </button>
              <button className="icon-btn" onClick={() => send({ type: 'clockReset' })} aria-label="Reset clock">
                <IconNewGame />
              </button>
            </>
          )}
          {config.periods.enabled && (
            <div className="remote-period">
              <button className="icon-btn sm" onClick={() => send({ type: 'setPeriod', value: game.period - 1 })} aria-label="Previous period"><IconMinus /></button>
              <span><small>{config.periods.label}</small>{game.period}</span>
              <button className="icon-btn sm" onClick={() => send({ type: 'setPeriod', value: game.period + 1 })} aria-label="Next period"><IconPlus /></button>
            </div>
          )}
        </div>
      )}

      {queens ? <QueensControls config={config} game={game} send={send} /> : <StandardControls config={config} game={game} send={send} />}

      <div className="remote-foot">
        <button className={`btn ghost ${locked ? 'warn' : ''}`} onClick={() => send({ type: 'toggleLock' })}>
          {locked ? <><IconLock /> Board locked</> : <><IconUnlock /> Lock board</>}
        </button>
        <button
          className="btn ghost"
          onClick={() => confirm('Start a new game? Scores go back to the start.') && send({ type: 'resetGame' })}
        >
          <IconNewGame /> New game
        </button>
      </div>
    </div>
  );
}

function StandardControls({ config, game, send }: { config: GameConfig; game: GameState; send: (a: Action) => boolean }) {
  const tap = config.scoring.tapAmount;
  return (
    <div className="remote-teams">
      {config.teams.map((team) => {
        const hasBall = config.possession.enabled && game.possession === team.id;
        return (
          <div key={team.id} className={`remote-team ${isGamePoint(config, game, team.id) ? 'game-point' : ''}`} style={teamVars(team.color)}>
            <div className="remote-team-top">
              <TeamName team={team} send={send} />
              {config.possession.enabled && (
                <button
                  className={`possession ${hasBall ? 'on' : ''}`}
                  onClick={() => send({ type: 'setPossession', teamId: hasBall ? null : team.id })}
                >
                  <span className="dot" />
                  {config.possession.label}
                </button>
              )}
              <div className="remote-score">{game.scores[team.id] ?? 0}</div>
            </div>
            <div className="remote-buttons">
              <button className="remote-minus" onClick={() => send({ type: 'score', teamId: team.id, delta: -tap })} aria-label={`Remove ${tap} from ${team.name}`}>
                <IconMinus />
              </button>
              <button className="remote-plus" onClick={() => send({ type: 'score', teamId: team.id, delta: tap })}>
                +{tap}
              </button>
            </div>
            {config.quickActions.length > 0 && (
              <div className="remote-chips">
                {config.quickActions.map((qa) => (
                  <button key={qa.id} className="chip" onClick={() => send({ type: 'quickAction', teamId: team.id, actionId: qa.id })}>
                    {qa.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function QueensControls({ config, game, send }: { config: GameConfig; game: GameState; send: (a: Action) => boolean }) {
  const court = game.court;
  const byId = Object.fromEntries(config.teams.map((t) => [t.id, t]));
  const fresh = config.teams.every((t) => (game.scores[t.id] ?? 0) === t.handicap);
  const sideA = court?.a ? byId[court.a] : null;
  const sideB = court?.b ? byId[court.b] : null;
  const queenMode = config.queens.rotation === 'queenSide';

  return (
    <>
      <div className="remote-court">
        <div className="muted small remote-court-label">Who won the rally?</div>
        <div className="remote-court-buttons">
          {[sideA, sideB].map((team, i) =>
            team ? (
              <button key={team.id} className="rally-btn" style={teamVars(team.color)} onClick={() => send({ type: 'rallyWin', teamId: team.id })}>
                <span className="rally-role">
                  {queenMode && i === 0 ? <><IconCrown /> Queen</> : queenMode ? 'Challenger' : 'On court'}
                </span>
                <span className="rally-name">{team.name}</span>
                <span className="rally-score">{game.scores[team.id] ?? 0}</span>
              </button>
            ) : (
              <div key={i} className="rally-btn empty">Empty</div>
            ),
          )}
        </div>
        {court && court.queue.length > 0 && (
          <div className="remote-next">
            Next up: <b>{court.queue.map((id) => byId[id]?.name).join(' → ')}</b>
          </div>
        )}
        {fresh && (
          <button className="btn ghost full" onClick={() => send({ type: 'shuffleCourt' })}>
            <IconShuffle /> Shuffle starting order
          </button>
        )}
      </div>

      <div className="remote-standings">
        {config.teams.map((team) => {
          const role = courtRole(game.court, team.id);
          return (
            <div key={team.id} className={`standing ${role.onCourt ? 'on-court' : ''}`} style={teamVars(team.color)}>
              <span className="swatch" />
              <div className="standing-name">
                <TeamName team={team} send={send} small />
                <small>{roleLabel(role, config.queens.rotation)}</small>
              </div>
              <span className="standing-score">{game.scores[team.id] ?? 0}</span>
              <button className="icon-btn sm" onClick={() => send({ type: 'score', teamId: team.id, delta: -1 })} aria-label={`Remove a point from ${team.name}`}>
                <IconMinus />
              </button>
              <button className="icon-btn sm" onClick={() => send({ type: 'score', teamId: team.id, delta: 1 })} aria-label={`Add a point to ${team.name}`}>
                <IconPlus />
              </button>
            </div>
          );
        })}
        <p className="muted small">Use + / − here only to fix a score. They don’t change who’s on court.</p>
      </div>
    </>
  );
}

function TeamName({ team, send, small }: { team: TeamConfig; send: (a: Action) => boolean; small?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(team.name);
  if (editing)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) send({ type: 'renameTeam', teamId: team.id, name: value });
          setEditing(false);
        }}
      >
        <input
          className={`text-input ${small ? '' : 'remote-name-input'}`}
          autoFocus
          value={value}
          maxLength={24}
          enterKeyHint="done"
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => {
            if (value.trim() && value !== team.name) send({ type: 'renameTeam', teamId: team.id, name: value });
            setEditing(false);
          }}
        />
      </form>
    );
  return (
    <button
      className={small ? 'standing-name-btn' : 'remote-name'}
      onClick={() => {
        setValue(team.name);
        setEditing(true);
      }}
    >
      {team.name}
    </button>
  );
}

function teamVars(color: string): CSSProperties {
  return {
    '--team': color,
    '--team-hi': shade(color, 0.14),
    '--team-lo': shade(color, -0.38),
    '--on': textOn(color),
  } as CSSProperties;
}

/** Screen for typing in a code when the phone wasn't opened from the QR link. */
export function JoinScreen() {
  const [code, setCode] = useState('');
  const valid = isValidRoom(code);
  return (
    <div className="remote-app">
      <div className="remote-waiting">
        <p><b>Join a scoreboard</b></p>
        <form
          className="join-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) location.hash = `#/remote/${code}`;
          }}
        >
          <input className="text-input code-input" autoFocus placeholder="6-letter code" value={code} onChange={(e) => setCode(normalizeRoomCode(e.target.value))} />
          <button className="btn primary" disabled={!valid}>Join</button>
        </form>
      </div>
    </div>
  );
}
