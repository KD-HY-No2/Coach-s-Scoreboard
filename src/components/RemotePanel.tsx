import { useEffect, useState } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { isValidRoom, newRoomCode, normalizeRoomCode, remoteUrl } from '../remote/protocol';
import type { LinkStatus } from '../remote/useRemoteHost';
import { Modal } from './Modal';
import { IconCheck, IconCopy } from './Icons';

export function RemotePanel({ onClose, status, remotes }: { onClose: () => void; status: LinkStatus; remotes: number }) {
  const { remote } = useAppState();
  const dispatch = useDispatch();
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const url = remote.room ? remoteUrl(remote.room) : '';

  useEffect(() => {
    if (!remote.enabled || !url) return;
    let live = true;
    // The QR code is made right here on the device (no outside service)
    import('qrcode').then((QR) =>
      QR.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b0d12', light: '#ffffff' } }).then(
        (svg) => live && setQr(svg),
      ),
    );
    return () => {
      live = false;
    };
  }, [remote.enabled, url]);

  const turnOn = (fresh = false) => dispatch({ type: 'remoteEnable', room: fresh || !remote.room ? newRoomCode() : remote.room });

  const statusText =
    status === 'online'
      ? remotes > 0
        ? `${remotes} phone${remotes === 1 ? '' : 's'} connected`
        : 'Ready. Scan the code with your phone.'
      : status === 'connecting'
        ? 'Connecting…'
        : status === 'offline'
          ? 'Can’t reach the server. Check the internet connection. Retrying…'
          : '';

  return (
    <Modal title="Phone remote" onClose={onClose}>
      {!remote.enabled ? (
        <div className="remote-intro">
          <p>Keep score from your phone while this screen shows the scoreboard.</p>
          <ol className="steps">
            <li>Turn on the remote below.</li>
            <li>Scan the QR code with your phone’s camera.</li>
            <li>Score from your phone. This screen updates instantly.</li>
          </ol>
          <button className="btn primary big full" onClick={() => turnOn()}>
            Turn on phone remote
          </button>
          <p className="muted small">Needs an internet connection on both devices. Scores are still saved only on this device.</p>

          <h3 className="list-title">Use this device as the remote</h3>
          <form
            className="join-form"
            onSubmit={(e) => {
              e.preventDefault();
              const code = normalizeRoomCode(joinCode);
              if (isValidRoom(code)) location.hash = `#/remote/${code}`;
            }}
          >
            <input
              className="text-input code-input"
              placeholder="Code from the scoreboard"
              value={joinCode}
              maxLength={7}
              autoCapitalize="characters"
              onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
            />
            <button className="btn" type="submit" disabled={!isValidRoom(normalizeRoomCode(joinCode))}>
              Join
            </button>
          </form>
        </div>
      ) : (
        <div className="remote-pair">
          <div className="qr" aria-label="QR code for the phone remote" dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="pair-info">
            <div className="muted small">Or open the app on your phone and enter this code:</div>
            <div className="room-code">
              {remote.room.slice(0, 3)}
              <span>{remote.room.slice(3)}</span>
            </div>
            <div className={`link-status ${status}`}>
              <span className="dot" />
              {statusText}
            </div>
            <button
              className="btn ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(url).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? <><IconCheck /> Copied</> : <><IconCopy /> Copy link</>}
            </button>
          </div>
        </div>
      )}
      {remote.enabled && (
        <div className="remote-actions">
          <button className="btn ghost" onClick={() => turnOn(true)} title="Phones using the old code will be disconnected">
            New code
          </button>
          <button className="btn ghost" onClick={() => dispatch({ type: 'remoteDisable' })}>
            Turn off remote
          </button>
        </div>
      )}
    </Modal>
  );
}
