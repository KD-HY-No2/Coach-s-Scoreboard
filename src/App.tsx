import { useEffect, useMemo, useState } from 'react';
import { useAppState, useDispatch } from './state/store';
import { startingScores } from './state/logic';
import { BUILT_IN_PRESETS } from './defaults';
import { TeamPanel } from './components/TeamPanel';
import { ClockStrip } from './components/ClockStrip';
import { WinOverlay } from './components/WinOverlay';
import { SettingsPanel } from './components/SettingsPanel';
import { PresetsPanel } from './components/PresetsPanel';
import { HelpPanel } from './components/HelpPanel';
import { ClockEditor } from './components/ClockEditor';
import { ConfirmDialog } from './components/Modal';
import { RemotePanel } from './components/RemotePanel';
import { ResultsPanel } from './components/ResultsPanel';
import {
  IconExpand, IconKeyboard, IconLock, IconNewGame, IconPhone, IconPresets, IconSettings, IconShrink, IconTrophy, IconUndo, IconUnlock,
} from './components/Icons';
import { useRemoteHost } from './remote/useRemoteHost';
import { useWakeLock } from './hooks/useWakeLock';
import { fullscreenSupported, toggleFullscreen, useIsFullscreen } from './hooks/useFullscreen';
import { hasFinePointer, useViewport } from './hooks/useViewport';
import { primeAudio, tick } from './lib/sound';

type Panel = 'settings' | 'presets' | 'help' | 'newGame' | 'clock' | 'remote' | 'results' | null;

export default function App() {
  const state = useAppState();
  const dispatch = useDispatch();
  const { config, game, locked, history } = state;
  const [panel, setPanel] = useState<Panel>(null);
  const { w, h } = useViewport();
  const isFs = useIsFullscreen();
  const fine = useMemo(hasFinePointer, []);
  useWakeLock();
  const link = useRemoteHost();

  const presetName =
    state.presets.find((p) => p.id === state.activePresetId)?.name ??
    BUILT_IN_PRESETS.find((p) => p.id === state.activePresetId)?.name ??
    'Custom';

  const start = startingScores(config);
  const inProgress = config.teams.some((t) => game.scores[t.id] !== start[t.id]);
  const askNewGame = () => (inProgress ? setPanel('newGame') : dispatch({ type: 'resetGame' }));

  // ---------- keyboard controls ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]')) return;
      if (panel || (game.ended && !game.winDismissed)) return; // dialogs handle their own keys
      if (e.altKey || e.metaKey) return;
      primeAudio();

      const teams = config.teams;
      const queens = config.mode === 'queens';
      const tap = queens ? 1 : config.scoring.tapAmount;
      const sign = e.shiftKey ? -1 : 1;
      // In Queen of the Court, a plain key press means "this team won the rally"; Shift fixes the score.
      const hit = (teamId: string) => {
        tick();
        if (queens && !e.shiftKey) dispatch({ type: 'rallyWin', teamId });
        else dispatch({ type: 'score', teamId, delta: sign * tap });
      };
      const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit && !e.ctrlKey) {
        const team = teams[Number(digit[2]) - 1];
        if (team && !locked) {
          e.preventDefault();
          hit(team.id);
        }
        return;
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && teams.length >= 2 && !locked) {
        e.preventDefault();
        // Queen of the Court: left = Queen's side (court side A), right = challenger (side B)
        const id = queens
          ? e.key === 'ArrowLeft' ? game.court?.a : game.court?.b
          : (e.key === 'ArrowLeft' ? teams[0] : teams[teams.length - 1]).id;
        if (id) hit(id);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); dispatch({ type: 'undo' }); return; }
      if (e.ctrlKey) return;
      switch (k) {
        case ' ':
          e.preventDefault();
          dispatch({ type: 'clockToggle', now: Date.now() });
          break;
        case 'p': dispatch({ type: 'cyclePossession' }); break;
        case '[': dispatch({ type: 'setPeriod', value: game.period - 1 }); break;
        case ']': dispatch({ type: 'setPeriod', value: game.period + 1 }); break;
        case 'n': askNewGame(); break;
        case 'r': setPanel('results'); break;
        case 'm': setPanel('remote'); break;
        case 'l': dispatch({ type: 'toggleLock' }); break;
        case 'f': toggleFullscreen(); break;
        case 's': setPanel('settings'); break;
        case '?': case 'h': setPanel('help'); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------- layout: how many columns fit best ----------
  const n = config.teams.length;
  const landscape = w >= h;
  const cols = landscape ? (n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4) : n <= 3 ? 1 : 2;

  return (
    <div className={`app theme-${config.theme} ${locked ? 'is-locked' : ''}`} onPointerDown={primeAudio}>
      <header className="toolbar">
        <div className="toolbar-group">
          <button className="pill-btn" onClick={() => setPanel('presets')} title="Presets">
            <IconPresets />
            <span className="pill-text">{presetName}</span>
          </button>
          <button className="icon-btn" onClick={() => setPanel('settings')} title="Game setup (S)" aria-label="Game setup">
            <IconSettings />
          </button>
        </div>
        <div className="toolbar-group">
          <button
            className={`icon-btn remote-btn ${link.status}`}
            onClick={() => setPanel('remote')}
            title={link.remotes > 0 ? `${link.remotes} phone remote${link.remotes === 1 ? '' : 's'} connected` : 'Phone remote (M)'}
            aria-label="Phone remote"
          >
            <IconPhone />
            {link.status !== 'off' && <span className={`status-dot ${link.remotes > 0 ? 'paired' : ''}`} />}
          </button>
          <button className="icon-btn" onClick={() => setPanel('results')} title="Results (R)" aria-label="Results">
            <IconTrophy />
          </button>
          <button className="icon-btn" onClick={() => dispatch({ type: 'undo' })} disabled={history.length === 0} title="Undo (Z)" aria-label="Undo">
            <IconUndo />
          </button>
          <button className="icon-btn" onClick={askNewGame} title="New game (N)" aria-label="New game">
            <IconNewGame />
          </button>
          <button
            className={`icon-btn ${locked ? 'active' : ''}`}
            onClick={() => dispatch({ type: 'toggleLock' })}
            title={locked ? 'Unlock scoring (L)' : 'Lock scoring (L)'}
            aria-label={locked ? 'Unlock scoring' : 'Lock scoring'}
          >
            {locked ? <IconLock /> : <IconUnlock />}
          </button>
          {fullscreenSupported() && (
            <button className="icon-btn" onClick={toggleFullscreen} title="Full screen (F)" aria-label="Full screen">
              {isFs ? <IconShrink /> : <IconExpand />}
            </button>
          )}
          {fine && (
            <button className="icon-btn" onClick={() => setPanel('help')} title="Help & keyboard shortcuts (?)" aria-label="Help">
              <IconKeyboard />
            </button>
          )}
        </div>
      </header>

      <ClockStrip onEditClock={() => setPanel('clock')} />

      <main className="board" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {config.teams.map((team, i) => (
          <TeamPanel key={team.id} team={team} index={i} showKeyHint={fine} />
        ))}
      </main>

      {locked && <div className="lock-banner"><IconLock /> Scoring locked</div>}

      <WinOverlay />
      {panel === 'settings' && <SettingsPanel onClose={() => setPanel(null)} />}
      {panel === 'presets' && <PresetsPanel onClose={() => setPanel(null)} />}
      {panel === 'help' && <HelpPanel onClose={() => setPanel(null)} />}
      {panel === 'clock' && <ClockEditor onClose={() => setPanel(null)} />}
      {panel === 'remote' && <RemotePanel onClose={() => setPanel(null)} status={link.status} remotes={link.remotes} />}
      {panel === 'results' && <ResultsPanel onClose={() => setPanel(null)} />}
      {panel === 'newGame' && (
        <ConfirmDialog
          title="Start a new game?"
          message="Scores go back to the start. Games won are kept. (You can still Undo this.)"
          confirmLabel="New game"
          onConfirm={() => dispatch({ type: 'resetGame' })}
          onClose={() => setPanel(null)}
        />
      )}
    </div>
  );
}
