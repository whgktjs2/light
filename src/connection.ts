import { useCallback, useEffect, useRef, useState } from 'react';
import { initialState, reduce, type Command, type LightState } from '../shared/state';
export type Role = 'stage' | 'controller';
const api = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export async function createRoom(): Promise<string> {
  const response = await fetch(`${api}/api/rooms`, { method: 'POST' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '방을 만들 수 없습니다.');
  return data.code;
}
export function useConnection(code: string, role: Role) {
  const [state, setState] = useState<LightState>(initialState);
  const [status, setStatus] = useState('local');
  const [peers, setPeers] = useState(0);
  const [controller, setController] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const clientId = useRef(globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  useEffect(() => {
    if (!code) { setStatus('local'); setPeers(0); setController(false); return; }
    let disposed = false;
    let retry: ReturnType<typeof setTimeout>;
    let heartbeat: ReturnType<typeof setInterval>;
    let failures = 0;
    const connect = () => {
      if (disposed) return;
      if (!navigator.onLine) { setStatus('reconnecting'); return; }
      setStatus(failures ? 'reconnecting' : 'connecting');
      const url = new URL(`${api || location.origin}/api/rooms/${code}/ws`);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      url.searchParams.set('role', role); url.searchParams.set('client', clientId.current);
      const ws = new WebSocket(url); socket.current = ws;
      let lastSeen = Date.now();
      ws.onopen = () => {
        if (disposed) { ws.close(); return; }
        heartbeat = setInterval(() => {
          if (Date.now() - lastSeen > 35000) ws.close();
          else if (ws.readyState === WebSocket.OPEN) ws.send('ping');
        }, 10000);
      };
      ws.onmessage = event => {
        lastSeen = Date.now();
        if (event.data === 'pong') return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'state') {
            setState(data.state); setPeers(data.peers); setController(data.controller);
            setStatus('connected'); failures = 0;
          }
        } catch { /* ignore malformed transport messages */ }
      };
      ws.onclose = event => {
        if (socket.current !== ws) return;
        clearInterval(heartbeat);
        if (disposed) return;
        if (event.reason === 'room expired') { setStatus('expired'); return; }
        if (event.reason === 'replaced') { setStatus('replaced'); return; }
        failures++;
        setStatus(failures >= 5 ? 'error' : 'reconnecting');
        if (failures < 5) retry = setTimeout(connect, Math.min(1000 * failures, 5000));
      };
      ws.onerror = () => ws.close();
    };
    connect();
    const resume = () => {
      if (socket.current?.readyState === WebSocket.OPEN) socket.current.send('ping');
      else if (socket.current?.readyState !== WebSocket.CONNECTING) { clearTimeout(retry); failures = 0; connect(); }
    };
    const offline = () => { clearTimeout(retry); setStatus('reconnecting'); socket.current?.close(); };
    window.addEventListener('online', resume);
    window.addEventListener('offline', offline);
    return () => { disposed = true; clearTimeout(retry); clearInterval(heartbeat); socket.current?.close(); socket.current = null; window.removeEventListener('online', resume); window.removeEventListener('offline', offline); };
  }, [code, role]);
  const send = useCallback((command: Command) => {
    if (!code) setState(s => reduce(s, command));
    else if (role === 'controller' && status === 'connected' && socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(command));
  }, [code, role, status]);
  return { state, send, status, peers, controller, canControl: !code || (role === 'controller' && status === 'connected') };
}
