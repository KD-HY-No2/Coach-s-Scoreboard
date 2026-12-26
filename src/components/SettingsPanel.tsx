import { useState, type CSSProperties, type ReactNode } from 'react';
import type { GameConfig, QuickAction, Rotation, TeamConfig, Theme } from '../types';
import { useAppState, useDispatch } from '../state/store';
import { MAX_TEAMS, PALETTE, makeTeam } from '../defaults';
import { uid, textOn } from '../lib/util';
import { Modal } from './Modal';
import { Field, Segmented, Stepper, Switch, TextInput } from './Controls';
import { IconCheck, IconCrown, IconPlus, IconShuffle, IconTrash } from './Icons';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { config, game } = useAppState();
  const dispatch = useDispatch();
  const queens = config.mode === 'queens';
  const update = (patch: (c: GameConfig) => GameConfig) => dispatch({ type: 'updateConfig', config: patch(structuredClone(config)) });

  return (
    <Modal title="Game setup" onClose={onClose} variant="sheet">
      <p className="muted small">Changes apply instantly. Save them as a preset from the Presets menu to reuse later.</p>

      <Section title="Game type">
        <div className="mode-picker">
          <button className={`mode-card ${!queens ? 'on' : ''}`} onClick={() => update((c) => ({ ...c, mode: 'standard' }))}>
            <b>Standard game</b>
            <small>Teams score against each other</small>
          </button>
          <button
            className={`mode-card ${queens ? 'on' : ''}`}
            onClick={() =>
              update((c) => {
                const teams = [...c.teams];
                while (teams.length < 3) {
                  let n = 0;
                  while (teams.some((x) => x.id === `t${n + 1}`)) n++;
                  const t = { ...makeTeam(n), name: `Team ${teams.length + 1}` };
                  t.color = PALETTE.find((p) => !teams.some((x) => x.color === p)) ?? t.color;
                  teams.push(t);
                }
                return { ...c, mode: 'queens', teams };
              })
            }
          >
            <b><IconCrown /> Queen of the Court</b>
            <small>Rally wins, teams rotate in from a line</small>
          </button>
        </div>
        {queens && (
          <>
            <div className="rotation-picker">
              {(
                [
                  { value: 'queenSide', title: 'Winner moves to the Queen’s side', desc: 'Challengers always come in on the other side.' },
                  { value: 'replaceLoser', title: 'Loser swaps out', desc: 'Winner stays where they are; next team takes the loser’s spot.' },
                ] as { value: Rotation; title: string; desc: string }[]
              ).map((o) => (
                <button
                  key={o.value}
                  className={`rotation-card ${config.queens.rotation === o.value ? 'on' : ''}`}
                  onClick={() => update((c) => ({ ...c, queens: { ...c.queens, rotation: o.value } }))}
                >
                  <span className="radio" />
                  <span>
                    <b>{o.title}</b>
                    <small>{o.desc}</small>
                  </span>
                </button>
              ))}
            </div>
            {config.queens.rotation === 'queenSide' && (
              <Field label="Points only on the Queen’s side" hint="A challenger who wins moves up but doesn’t score">
                <Switch
                  label="Points only on the Queen's side"
                  checked={config.queens.scoreOnlyOnQueenSide}
                  onChange={(v) => update((c) => ({ ...c, queens: { ...c.queens, scoreOnlyOnQueenSide: v } }))}
                />
              </Field>
            )}
            <p className="muted small">
              Each rally is worth 1 point to the team that wins it. Every team keeps its own running total. Use a
              winning score or the clock below to decide the overall winner.
            </p>
            {config.teams.every((t) => (game.scores[t.id] ?? 0) === t.handicap) && (
              <button className="btn ghost full" onClick={() => dispatch({ type: 'shuffleCourt' })}>
                <IconShuffle /> Shuffle starting order
              </button>
            )}
          </>
        )}
      </Section>

      <Section title="Teams">
        <div className="team-list">
          {config.teams.map((team, i) => (
            <TeamRow
              key={team.id}
              team={team}
              canRemove={config.teams.length > 1}
              onChange={(t) => update((c) => ({ ...c, teams: c.teams.map((x, j) => (j === i ? t : x)) }))}
              onRemove={() => update((c) => ({ ...c, teams: c.teams.filter((_, j) => j !== i) }))}
            />
          ))}
        </div>
        {config.teams.length < MAX_TEAMS && (
          <button
            className="btn ghost full"
            onClick={() =>
              update((c) => {
                const used = new Set(c.teams.map((t) => t.id));
                let n = 0;
                while (used.has(`t${n + 1}`)) n++;
                const team = makeTeam(n);
                const usedColors = new Set(c.teams.map((t) => t.color));
                team.color = PALETTE.find((p) => !usedColors.has(p)) ?? team.color;
                if (c.teams.some((t) => t.name === team.name)) team.name = `Team ${c.teams.length + 1}`;
                return { ...c, teams: [...c.teams, team] };
              })
            }
          >
            <IconPlus /> Add team
          </button>
        )}
      </Section>

      <Section title="Scoring">
{!queens && (
        <Field label="Points per tap" hint="How much a tap or click adds">
          <Stepper label="Points per tap" value={config.scoring.tapAmount} min={1} max={10}
            onChange={(v) => update((c) => ({ ...c, scoring: { ...c.scoring, tapAmount: v } }))} />
        </Field>
        )}
        <Field label="Winning score" hint="Game ends when a team reaches it">
          <Switch label="Use a winning score" checked={config.scoring.target != null}
            onChange={(on) => update((c) => ({ ...c, scoring: { ...c.scoring, target: on ? 25 : null } }))} />
        </Field>
        {config.scoring.target != null && (
          <>
            <Field label="Play to">
              <Stepper label="Winning score" value={config.scoring.target} min={1} max={999}
                onChange={(v) => update((c) => ({ ...c, scoring: { ...c.scoring, target: v } }))} />
            </Field>
            <Field label="Must win by 2">
              <Switch label="Win by 2" checked={config.scoring.winBy2}
                onChange={(v) => update((c) => ({ ...c, scoring: { ...c.scoring, winBy2: v } }))} />
            </Field>
            {config.scoring.winBy2 && (
              <Field label="Score cap" hint="First to this wins, even without a 2-point lead">
                <CapControl config={config} update={update} />
              </Field>
            )}
            <Field label="Game point glow" hint="Panel glows when one point from winning">
              <Switch label="Game point glow" checked={config.scoring.gamePointGlow}
                onChange={(v) => update((c) => ({ ...c, scoring: { ...c.scoring, gamePointGlow: v } }))} />
            </Field>
          </>
        )}
      </Section>

      <Section title="Quick buttons" subtitle="One-tap buttons under each score, like +3 or “Wipeout → 0”.">
        <QuickActionsEditor
          actions={config.quickActions}
          onChange={(qa) => update((c) => ({ ...c, quickActions: qa }))}
        />
      </Section>

{!queens && (
            <Section title="Possession">
        <Field label="Show possession" hint="Arrow/serve indicator on each team">
          <Switch label="Show possession" checked={config.possession.enabled}
            onChange={(v) => update((c) => ({ ...c, possession: { ...c.possession, enabled: v } }))} />
        </Field>
        {config.possession.enabled && (
          <>
            <Field label="Label">
              <Segmented
                value={(['Serve', 'Poss', 'Ball'].includes(config.possession.label) ? config.possession.label : 'Poss') as 'Serve' | 'Poss' | 'Ball'}
                options={[{ value: 'Serve', label: 'Serve' }, { value: 'Poss', label: 'Poss' }, { value: 'Ball', label: 'Ball' }]}
                onChange={(v) => update((c) => ({ ...c, possession: { ...c.possession, label: v } }))}
              />
            </Field>
            <Field label="Goes to the team that scores" hint="Volleyball-style: scoring wins the serve">
              <Switch label="Auto possession" checked={config.possession.autoToScorer}
                onChange={(v) => update((c) => ({ ...c, possession: { ...c.possession, autoToScorer: v } }))} />
            </Field>
          </>
        )}
      </Section>
      )}

      <Section title="Clock">
        <Field label="Clock">
          <Segmented
            value={config.clock.mode}
            options={[{ value: 'none', label: 'Off' }, { value: 'down', label: 'Count down' }, { value: 'up', label: 'Count up' }]}
            onChange={(v) => update((c) => ({ ...c, clock: { ...c.clock, mode: v } }))}
          />
        </Field>
        {config.clock.mode === 'down' && (
          <Field label="Minutes">
            <Stepper label="Minutes" value={Math.round(config.clock.durationSec / 60)} min={1} max={90}
              onChange={(v) => update((c) => ({ ...c, clock: { ...c.clock, durationSec: v * 60 } }))} />
          </Field>
        )}
        {config.clock.mode !== 'none' && (
          <>
            <Field label="Buzzer at zero">
              <Switch label="Buzzer" checked={config.clock.buzzer}
                onChange={(v) => update((c) => ({ ...c, clock: { ...c.clock, buzzer: v } }))} />
            </Field>
            <Field label="Stop clock when a team wins">
              <Switch label="Stop at win" checked={config.clock.stopAtWin}
                onChange={(v) => update((c) => ({ ...c, clock: { ...c.clock, stopAtWin: v } }))} />
            </Field>
          </>
        )}
      </Section>

      <Section title="Periods / sets">
        <Field label="Show period counter">
          <Switch label="Periods" checked={config.periods.enabled}
            onChange={(v) => update((c) => ({ ...c, periods: { ...c.periods, enabled: v } }))} />
        </Field>
        {config.periods.enabled && (
          <>
            <Field label="Call it">
              <Segmented
                value={(['Period', 'Set', 'Half', 'Qtr', 'Round'].includes(config.periods.label) ? config.periods.label : 'Period') as string}
                options={['Period', 'Set', 'Half', 'Qtr', 'Round'].map((v) => ({ value: v, label: v }))}
                onChange={(v) => update((c) => ({ ...c, periods: { ...c.periods, label: v } }))}
              />
            </Field>
            <Field label="How many">
              <Stepper label="Number of periods" value={config.periods.count} min={1} max={20}
                onChange={(v) => update((c) => ({ ...c, periods: { ...c.periods, count: v } }))} />
            </Field>
          </>
        )}
      </Section>

      <Section title="Look">
        <div className="theme-picker">
          {(
            [
              { value: 'modern', label: 'Modern', desc: 'Bold color panels' },
              { value: 'classic', label: 'Classic LED', desc: 'Gym scoreboard' },
              { value: 'minimal', label: 'Minimal', desc: 'Light and clean' },
            ] as { value: Theme; label: string; desc: string }[]
          ).map((t) => (
            <button
              key={t.value}
              className={`theme-card theme-${t.value} ${config.theme === t.value ? 'on' : ''}`}
              onClick={() => update((c) => ({ ...c, theme: t.value }))}
            >
              <span className="theme-preview">
                <i style={{ '--c': config.teams[0]?.color ?? PALETTE[0] } as CSSProperties}>7</i>
                <i style={{ '--c': config.teams[1]?.color ?? PALETTE[1] } as CSSProperties}>4</i>
              </span>
              <b>{t.label}</b>
              <small>{t.desc}</small>
            </button>
          ))}
        </div>
      </Section>
    </Modal>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="settings-section">
      <h3>{title}</h3>
      {subtitle && <p className="muted small">{subtitle}</p>}
      {children}
    </section>
  );
}

function CapControl({ config, update }: { config: GameConfig; update: (p: (c: GameConfig) => GameConfig) => void }) {
  const cap = config.scoring.cap;
  const target = config.scoring.target ?? 25;
  return (
    <div className="row gap">
      <Switch label="Use a score cap" checked={cap != null}
        onChange={(on) => update((c) => ({ ...c, scoring: { ...c.scoring, cap: on ? target + 5 : null } }))} />
      {cap != null && (
        <Stepper label="Score cap" value={cap} min={target + 1} max={999}
          onChange={(v) => update((c) => ({ ...c, scoring: { ...c.scoring, cap: v } }))} />
      )}
    </div>
  );
}

function TeamRow({
  team,
  canRemove,
  onChange,
  onRemove,
}: {
  team: TeamConfig;
  canRemove: boolean;
  onChange: (t: TeamConfig) => void;
  onRemove: () => void;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <div className="team-row">
      <div className="team-row-main">
        <button
          className="color-btn"
          style={{ background: team.color }}
          onClick={() => setPicking((p) => !p)}
          aria-label={`Change ${team.name} color`}
        />
        <TextInput label="Team name" value={team.name} onChange={(name) => onChange({ ...team, name: name.slice(0, 24) })} />
        {canRemove && (
          <button className="icon-btn" onClick={onRemove} aria-label={`Remove ${team.name}`} title="Remove team">
            <IconTrash />
          </button>
        )}
      </div>
      {picking && (
        <div className="swatches">
          {PALETTE.map((c) => (
            <button
              key={c}
              className={`swatch-btn ${c === team.color ? 'on' : ''}`}
              style={{ background: c, color: textOn(c) }}
              onClick={() => {
                onChange({ ...team, color: c });
                setPicking(false);
              }}
              aria-label={`Color ${c}`}
            >
              {c === team.color && <IconCheck />}
            </button>
          ))}
          <label className="swatch-btn custom" title="Any color">
            <input type="color" value={team.color} onChange={(e) => onChange({ ...team, color: e.target.value })} />
            <IconPlus />
          </label>
        </div>
      )}
      <Field label="Head start" hint="Starting points each game (handicap)">
        <Stepper label={`${team.name} head start`} value={team.handicap} min={-99} max={99}
          onChange={(v) => onChange({ ...team, handicap: v })} />
      </Field>
    </div>
  );
}

const SUGGESTIONS: Omit<QuickAction, 'id'>[] = [
  { label: '+2', kind: 'add', amount: 2 },
  { label: '+3', kind: 'add', amount: 3 },
  { label: '+5', kind: 'add', amount: 5 },
  { label: '−5', kind: 'add', amount: -5 },
  { label: 'Reset → 0', kind: 'set', amount: 0 },
];

function QuickActionsEditor({ actions, onChange }: { actions: QuickAction[]; onChange: (a: QuickAction[]) => void }) {
  const set = (i: number, patch: Partial<QuickAction>) =>
    onChange(actions.map((a, j) => (j === i ? autoLabel({ ...a, ...patch }, a) : a)));
  return (
    <div className="qa-editor">
      {actions.map((a, i) => (
        <div key={a.id} className="qa-row">
          <TextInput label="Button label" value={a.label} maxLength={14} onChange={(label) => set(i, { label })} />
          <Segmented
            value={a.kind}
            options={[{ value: 'add', label: 'Add' }, { value: 'set', label: 'Set to' }]}
            onChange={(kind) => set(i, { kind })}
          />
          <Stepper label="Amount" value={a.amount} min={-99} max={999} onChange={(amount) => set(i, { amount })} />
          <button className="icon-btn" onClick={() => onChange(actions.filter((_, j) => j !== i))} aria-label="Remove button">
            <IconTrash />
          </button>
        </div>
      ))}
      {actions.length < 6 && (
        <div className="qa-suggest">
          <span className="muted small">Add:</span>
          {SUGGESTIONS.filter((s) => !actions.some((a) => a.kind === s.kind && a.amount === s.amount)).map((s) => (
            <button key={s.label} className="chip-btn" onClick={() => onChange([...actions, { ...s, id: uid() }])}>
              {s.label}
            </button>
          ))}
          <button className="chip-btn" onClick={() => onChange([...actions, { id: uid(), label: '+1', kind: 'add', amount: 1 }])}>
            Custom…
          </button>
        </div>
      )}
    </div>
  );
}

/** Keep the button's label in sync with its action, unless the coach typed their own label. */
function autoLabel(next: QuickAction, prev: QuickAction): QuickAction {
  const describe = (q: QuickAction) =>
    q.kind === 'set' ? `Reset → ${q.amount}` : q.amount >= 0 ? `+${q.amount}` : `−${Math.abs(q.amount)}`;
  const wasAuto = prev.label === describe(prev) || /^[+−-]?\d+$/.test(prev.label);
  if (wasAuto && next.label === prev.label) return { ...next, label: describe(next) };
  return next;
}
