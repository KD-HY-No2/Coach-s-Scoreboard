import { useEffect, useRef, useState } from 'react';
import { useAppState, useDispatch } from '../state/store';
import { makeSnapshot, sanitizeRemoteAction, socketUrl, type Message } from './protocol';

export type LinkStatus = 'off' | 'connecting' | 'online' | 'offline';

/**
 * Runs on the scoreboard. While the remote is turned on, it stays connected to the server,
 * sends the current game to any phones, and applies the buttons they press.
 * Reconnects by itself (e.g. after a refresh or a Wi-Fi blip).
 */
export function useRemoteHost() {
  const state = useAppState();
  const dispatch = useDispatch();
  const { enabled, room } = state.remote;
  const [status, setStatus] = useState<LinkStatus>('off');
  const [remotes, setRemotes] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const sendState = () => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(makeSnapshot(stateRef.current)));
  };

  useEffect(() => {
    if (!enabled || !room) {
      setStatus('off');
      setRemotes(0);
      return;
    }
    let stopped = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (stopped) return;
      setStatus('connecting');
      const ws = new WebSocket(socketUrl(room, 'host'));
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        setStatus('online');
        sendState();
      };
      ws.onmessage = (e) => {
        let msg: Message;
        try {
          msg = JSON.parse(String(e.data));
        } catch {
          return;
        }
        if (msg.type === 'peers') {
          setRemotes(msg.remotes);
          sendState();
        } else if (msg.type === 'hello') {
          sendState();
        } else if (msg.type === 'action') {
          const action = sanitizeRemoteAction(msg.action);
          if (action) dispatch(action);
        }
      };
      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        setRemotes(0);
        if (stopped) return;
        setStatus('offline');
        timer = setTimeout(connect, Math.min(10_000, 1000 * 2 ** retry++));
      };
    };
    connect();
    const onOnline = () => {
      if (!wsRef.current) {
        clearTimeout(timer);
        connect();
      }
    };
    window.addEventListener('online', onOnline);

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', onOnline);
      wsRef.current?.close();
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, room, dispatch]);

  // Push every change to the phones
  useEffect(() => {
    sendState();
  }, [state.config, state.game, state.clock, state.locked, state.history.length]);

  return { status, remotes };
}
