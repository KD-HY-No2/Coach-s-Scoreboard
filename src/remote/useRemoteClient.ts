import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action } from '../state/reducer';
import { socketUrl, type Message, type RemoteSnapshot } from './protocol';

export type ClientStatus = 'connecting' | 'online' | 'offline';

/** Runs on the phone: connects to the board's room, receives the game, sends button presses. */
export function useRemoteClient(room: string) {
  const [status, setStatus] = useState<ClientStatus>('connecting');
  const [hostOnline, setHostOnline] = useState(false);
  const [snap, setSnap] = useState<RemoteSnapshot | null>(null);
  const [clockOffset, setClockOffset] = useState(0); // board time minus phone time
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const connect = () => {
      if (stopped) return;
      setStatus('connecting');
      const ws = new WebSocket(socketUrl(room, 'remote'));
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        setStatus('online');
        ws.send(JSON.stringify({ type: 'hello' } satisfies Message));
      };
      ws.onmessage = (e) => {
        let msg: Message;
        try {
          msg = JSON.parse(String(e.data));
        } catch {
          return;
        }
        if (msg.type === 'host') setHostOnline(msg.online);
        else if (msg.type === 'state') {
          setHostOnline(true);
          setClockOffset(msg.hostNow - Date.now());
          setSnap(msg);
        }
      };
      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (stopped) return;
        setStatus('offline');
        timer = setTimeout(connect, Math.min(8000, 800 * 2 ** retry++));
      };
    };
    connect();
    // Phones pause pages in the background; reconnect quickly when it comes back
    const wake = () => {
      if (document.visibilityState === 'visible' && !wsRef.current) {
        clearTimeout(timer);
        retry = 0;
        connect();
      }
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      wsRef.current?.close();
    };
  }, [room]);

  const send = useCallback((action: Action) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'action', action } satisfies Message));
      navigator.vibrate?.(15);
      return true;
    }
    return false;
  }, []);

  return { status, hostOnline, snap, clockOffset, send };
}
