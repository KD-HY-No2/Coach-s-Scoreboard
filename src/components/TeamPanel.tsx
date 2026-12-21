import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TeamConfig } from '../types';
import { useAppState, useDispatch } from '../state/store';
import { isGamePoint } from '../state/logic';
import { shade, textOn } from '../lib/util';
import { tick } from '../lib/sound';
import { IconMinus, IconPencil } from './Icons';

interface Props {
  team: TeamConfig;
  index: number;
  showKeyHint: boolean;
}

export function TeamPanel({ team, index, showKeyHint }: Props) {
  const { config, game, locked } = useAppState();
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);

  const score = game.scores[team.id] ?? 0;
  const tap = config.scoring.tapAmount;
  const gamePoint = isGamePoint(config, game, team.id);
  const hasBall = config.possession.enabled && game.possession === team.id;
  const won = game.ended?.winnerId === team.id;
  const wins = game.gamesWon[team.id] ?? 0;
  const digits = String(Math.abs(score)).length + (score < 0 ? 1 : 0);

  const on = textOn(team.color);
  const style = {
    '--team': team.color,
    '--team-hi': shade(team.color, 0.14),
    '--team-lo': shade(team.color, -0.38),
    '--on': on,
    // for light themes: a version of the team color that's readable on white
    '--ink': on === '#ffffff' ? team.color : shade(team.color, -0.45),
  } as CSSProperties;

  const add = (delta: number) => {
    if (locked) return;
    tick();
    dispatch({ type: 'score', teamId: team.id, delta });
  };

  return (
    <div
      className={[
        'panel',
        gamePoint && 'game-point',
        hasBall && 'has-ball',
        won && 'winner',
        locked && 'locked',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      role="button"
      tabIndex={-1}
      aria-label={`${team.name}: ${score}. Click to add ${tap}.`}
      onClick={() => add(tap)}
      onContextMenu={(e) => {
        // right-click removes a point (handy with a mouse)
        e.preventDefault();
        add(-tap);
      }}
    >
      <div className="panel-top" onClick={(e) => e.stopPropagation()}>
        {editing ? (
          <NameEditor
            initial={team.name}
            onDone={(name) => {
              if (name != null) dispatch({ type: 'renameTeam', teamId: team.id, name });
              setEditing(false);
            }}
          />
        ) : (
          <button className="team-name" onClick={() => setEditing(true)} title="Rename team">
            <span>{team.name}</span>
            <IconPencil />
          </button>
        )}
        {wins > 0 && (
          <span className="games-won" title={`${wins} game${wins === 1 ? '' : 's'} won`}>
            {wins <= 5 ? Array.from({ length: wins }, (_, i) => <i key={i} />) : <b>{wins}</b>}
          </span>
        )}
      </div>

      {config.possession.enabled && (
        <button
          className={`possession ${hasBall ? 'on' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            dispatch({ type: 'setPossession', teamId: hasBall ? null : team.id });
          }}
          title={hasBall ? `${team.name} has the ${config.possession.label.toLowerCase()}` : `Give ${config.possession.label.toLowerCase()} to ${team.name}`}
        >
          <span className="dot" />
          {config.possession.label}
        </button>
      )}

      <div className="score-wrap">
        <div key={game.scoreBump[team.id] ?? 0} className={`score digits-${Math.min(digits, 3)}`}>
          {score}
        </div>
        {gamePoint && <div className="gp-badge">Game point</div>}
      </div>

      <div className="panel-bottom" onClick={(e) => e.stopPropagation()}>
        <button className="minus" onClick={() => add(-tap)} aria-label={`Remove ${tap} from ${team.name}`} title="Correct (−)">
          <IconMinus />
        </button>
        {config.quickActions.map((qa) => (
          <button
            key={qa.id}
            className="chip"
            onClick={() => {
              if (locked) return;
              tick();
              dispatch({ type: 'quickAction', teamId: team.id, actionId: qa.id });
            }}
          >
            {qa.label}
          </button>
        ))}
      </div>

      {showKeyHint && index < 9 && <kbd className="key-hint">{index + 1}</kbd>}
      {!locked && <span className="tap-ghost">+{tap}</span>}
    </div>
  );
}

function NameEditor({ initial, onDone }: { initial: string; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (name: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(name);
  };
  return (
    <input
      ref={ref}
      className="name-input"
      value={value}
      maxLength={24}
      enterKeyHint="done"
      aria-label="Team name"
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(value);
        if (e.key === 'Escape') finish(null);
      }}
      onBlur={() => finish(value)}
    />
  );
}
