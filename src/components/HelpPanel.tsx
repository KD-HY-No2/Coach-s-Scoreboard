import { Modal } from './Modal';

const rows: [string, string][] = [
  ['1 – 6', 'Add a point to team 1–6'],
  ['Shift + 1 – 6', 'Take a point away'],
  ['← / →', 'Add a point to left / right team (2 teams)'],
  ['Shift + ← / →', 'Take a point away'],
  ['Space', 'Start / pause the clock'],
  ['Z  or  Ctrl+Z', 'Undo'],
  ['P', 'Pass possession to the next team'],
  ['[  /  ]', 'Previous / next period'],
  ['N', 'New game'],
  ['L', 'Lock / unlock scoring'],
  ['F', 'Full screen'],
  ['S', 'Game setup'],
  ['?', 'Show this help'],
];

export function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to use" onClose={onClose}>
      <h3 className="list-title">Touch or mouse</h3>
      <ul className="help-list">
        <li><b>Tap / click a team</b> to add a point.</li>
        <li><b>Tap −</b> under the score to fix a mistake (or <b>right-click</b> the team).</li>
        <li><b>Tap a team name</b> to rename it, any time.</li>
        <li><b>Tap the clock</b> to start or pause it.</li>
        <li><b>Undo</b> (top right) steps back one change at a time.</li>
        <li><b>Lock</b> stops accidental taps when the screen gets bumped.</li>
      </ul>
      <h3 className="list-title">Keyboard</h3>
      <table className="keys">
        <tbody>
          {rows.map(([k, d]) => (
            <tr key={k}>
              <td><kbd>{k}</kbd></td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">Your game saves automatically on this device. Refreshing or closing the page won’t lose the score.</p>
    </Modal>
  );
}
