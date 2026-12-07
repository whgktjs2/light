import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Stage } from './Stage';
import { createRoom, useConnection, type Role } from './connection';
import { lights, output } from '../shared/state';
import { Controller } from './Controller';
import { fixtureName } from '../shared/layout';
import './style.css';

function App() {
  const params = new URLSearchParams(location.hash.slice(1));
  const [role, setRole] = useState<Role>(params.get('view') === 'controller' ? 'controller' : 'stage');
  const [code, setCode] = useState(/^\d{4}$/.test(params.get('room') || '') ? params.get('room')! : '');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { state, send, status, canControl } = useConnection(code, role);
  const labels: Record<string, string> = { local: '미연결', connecting: '연결 중', connected: '연결됨', reconnecting: '재연결 중', error: '연결 실패', expired: '코드 만료', replaced: '다른 탭에서 연결됨' };
  const change = (nextRole: Role, nextCode = code) => {
    setRole(nextRole); setCode(nextCode); setError('');
    location.hash = new URLSearchParams({ view: nextRole, ...(nextCode ? { room: nextCode } : {}) }).toString();
  };
  const create = async () => {
    setBusy(true); setError('');
    try { change('stage', await createRoom()); }
    catch (err) { setError(err instanceof Error ? err.message : '연결 실패'); }
    finally { setBusy(false); }
  };
  return <main className={role === 'controller' ? 'console-view' : 'stage-view'}>
    <header className="toolbar">
      <nav aria-label="화면 선택"><button aria-pressed={role === 'stage'} onClick={() => change('stage')}>무대</button><button aria-pressed={role === 'controller'} onClick={() => change('controller')}>조작</button></nav>
      {code ? <div className="session"><strong className="room-code" aria-label="연결 코드">{code}</strong><button onClick={() => change(role, '')}>연결 해제</button></div> : <div className="session"><button className="create-room" disabled={busy} onClick={create}>{busy ? '생성 중' : '코드 만들기'}</button><form onSubmit={e => { e.preventDefault(); if (!/^\d{4}$/.test(joinCode)) { setError('숫자 4자리를 입력하세요.'); return; } change('controller', joinCode); }}><input aria-label="연결 코드" placeholder="0000" inputMode="numeric" pattern="[0-9]{4}" autoComplete="off" maxLength={4} value={joinCode} onChange={e => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}/><button type="submit">연결</button></form></div>}
      <span className={`connection-pill ${status === 'connected' ? 'live' : ''}`} role="status">{labels[status]}</span>
    </header>
    {error && <div className="error" role="alert">{error}</div>}
    {code && ['error', 'expired', 'replaced'].includes(status) && <div className="error" role="alert">연결을 해제하고 코드를 다시 입력하세요.</div>}
    {role === 'stage' && <section className="stage-panel"><Stage state={state}/><div className="outputs">{lights.map((light, i) => <span key={light.number} title={fixtureName(i)} style={{ color: state.colors[i], opacity: i < 5 ? 1 : .4 }}>{light.number} <output data-testid={`output-${i}`} data-color={state.colors[i]}>{Math.round(output(state, i))}%</output></span>)}</div></section>}
    {(role === 'controller' || !code) && <Controller key={role} state={state} send={send} disabled={!canControl} tabletView={role === 'controller'}/>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
