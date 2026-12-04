import { useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { Stage } from './Stage';
import { createRoom, useConnection, type Role } from './connection';
import { lights, output, type Command, type LightState } from '../shared/state';
import './style.css';

function Controls({ state, send, disabled }: { state: LightState; send: (command: Command) => void; disabled: boolean }) {
  return <div className="desk">
    <div className="desk-heading"><div><span className="eyebrow">LIGHTING CONSOLE</span><h2>빛을 조작하는 곳</h2></div><span className="desk-model">RGB · 3 CHANNELS</span></div>
    <div className="channel-bank">
      {lights.map((light, i) => <section className={`channel ${!state.enabled[i] ? 'muted' : ''}`} key={light.english} style={{ '--channel': light.color } as CSSProperties}>
        <div className="channel-title"><span className="channel-number">0{i + 1}</span><span>{light.english}</span></div>
        <button className="light-switch" aria-label={`${light.name} 조명 전원`} aria-pressed={state.enabled[i]} disabled={disabled} onClick={() => send({ type: 'toggle', index: i, value: !state.enabled[i] })}><span className="lamp-dot"/>{light.name}<span className="switch-state">{state.enabled[i] ? 'ON' : 'OFF'}</span></button>
        <div className="fader-area"><div className="ticks"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><input className="fader" type="range" min="0" max="100" step="1" aria-label={`${light.name} 밝기`} value={state.levels[i]} disabled={disabled} onChange={e => send({ type: 'level', index: i, value: Number(e.target.value) })}/><div className="fader-lines" aria-hidden="true"/></div>
        <div className="fader-value"><output data-testid={`level-${i}`}>{state.levels[i]}</output><span>%</span></div><span className="effective">출력 {Math.round(output(state, i))}%</span>
      </section>)}
      <section className="master-channel"><div className="channel-title"><span className="channel-number">M</span><span>MASTER</span></div><h3>전체 밝기</h3><div className="master-output">{state.master}<span>%</span></div><input type="range" min="0" max="100" aria-label="전체 밝기" value={state.master} disabled={disabled} onChange={e => send({ type: 'master', value: Number(e.target.value) })}/><p>세 조명의 밝기를<br/>함께 조절합니다.</p><button className={`blackout ${state.blackout ? 'active' : ''}`} disabled={disabled} aria-pressed={state.blackout} onClick={() => send({ type: 'blackout', value: !state.blackout })}>BLACKOUT<span>{state.blackout ? '조명 복원' : '전체 소등'}</span></button><button className="reset-button" disabled={disabled} onClick={() => send({ type: 'reset' })}>기본값으로 초기화</button></section>
    </div><div className="desk-footer"><span>슬라이더를 움직여 밝기를 조절하세요.</span><span>샘플 컨트롤러 · 실제 버튼 매핑 예정</span></div>
  </div>;
}

function App() {
  const params = new URLSearchParams(location.hash.slice(1));
  const [role, setRole] = useState<Role>(params.get('view') === 'controller' ? 'controller' : 'stage');
  const [code, setCode] = useState(/^[A-Z2-9]{8}$/.test(params.get('room') || '') ? params.get('room')! : '');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [joinOpen, setJoinOpen] = useState(false);
  const { state, send, status, peers, controller, canControl } = useConnection(code, role);
  const labels: Record<string, string> = { local: '로컬 미리보기', connecting: '연결 중', connected: '실시간 연결됨', reconnecting: '재연결 중 · 조작 일시 중지', error: '연결 실패 · 코드를 확인해 주세요', expired: '방이 만료되었습니다', replaced: '다른 탭에서 연결되었습니다' };
  const change = (nextRole: Role, nextCode = code) => {
    setRole(nextRole); setCode(nextCode); setError('');
    location.hash = new URLSearchParams({ view: nextRole, ...(nextCode ? { room: nextCode } : {}) }).toString();
  };
  const create = async () => {
    setBusy(true); setError('');
    try { const room = await createRoom(); change('stage', room); }
    catch (err) { setError(err instanceof Error ? err.message : '실시간 서버에 연결할 수 없습니다.'); }
    finally { setBusy(false); }
  };
  const copy = async () => {
    const url = new URL(location.href); url.hash = new URLSearchParams({ view: 'controller', room: code }).toString();
    try { await navigator.clipboard.writeText(url.href); setNotice('아이패드용 링크를 복사했습니다.'); }
    catch { setNotice(`아이패드에서 같은 웹 주소를 열고 코드 ${code}를 입력하세요.`); }
    setTimeout(() => setNotice(''), 6000);
  };
  const fullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else setNotice('이 브라우저에서는 전체 화면을 지원하지 않습니다.'); }
    catch { setNotice('브라우저 메뉴에서 전체 화면을 사용해 주세요.'); }
  };
  const alive = lights.filter((_, i) => output(state, i) > 0).length;
  return <main className={role === 'controller' ? 'console-view' : 'stage-view'}>
    <header className="topbar"><a className="brand" href={location.pathname} aria-label="LIGHT 처음 화면"><span className="brand-symbol">✳</span> LIGHT<span className="brand-sub">STAGE SIMULATOR</span></a><nav aria-label="화면 선택"><button className={role === 'stage' ? 'selected' : ''} onClick={() => change('stage')}>무대 화면</button><button className={role === 'controller' ? 'selected' : ''} onClick={() => change('controller')}>컨트롤러</button></nav><div className={`connection-pill ${status === 'connected' ? 'live' : ''}`} role="status"><i/>{labels[status]}</div></header>
    <section className="workspace-heading"><div><div className="eyebrow">AUDITORIUM / LIGHT LAB</div><h1>{role === 'stage' ? '무대에 빛을 더하다.' : '손끝에서 시작하는 빛.'}</h1><p>{role === 'stage' ? '세 가지 빛으로 무대의 분위기를 만들어 보세요.' : '빨강, 초록, 파랑. 각 조명의 밝기를 직접 조절하세요.'}</p></div><div className="heading-actions"><button className="subtle" onClick={() => setJoinOpen(v => !v)}>방 코드로 참여</button>{!code && <button className="primary" onClick={create} disabled={busy}>{busy ? '방 만드는 중…' : '아이패드 연결하기'}</button>}{code && <button className="primary" onClick={copy}>연결 링크 복사</button>}</div></section>
    {(joinOpen || code) && <section className="session-bar" aria-label="기기 연결"><div><span className="eyebrow">{code ? 'SESSION CODE' : 'CONNECT TO STAGE'}</span>{code ? <strong className="room-code">{code.slice(0, 4)} {code.slice(4)}</strong> : <span className="join-instruction">노트북에 표시된 8자리 코드를 입력하세요.</span>}</div>{code ? <><span>{status === 'connected' ? `${peers}대 연결 · ${controller ? '컨트롤러 참여 중' : '아이패드 연결 대기'}` : labels[status]}</span><button className="subtle" onClick={() => { change(role, ''); setJoinOpen(false); }}>연결 나가기</button></> : <form onSubmit={e => { e.preventDefault(); const value = joinCode.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z2-9]{8}$/.test(value)) { setError('8자리 영문·숫자 방 코드를 입력하세요.'); return; } change('controller', value); setJoinOpen(false); }}><input aria-label="방 코드" placeholder="예: ABCD2345" maxLength={9} autoCapitalize="characters" autoComplete="off" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())}/><button className="primary" type="submit">컨트롤러 연결</button></form>}</section>}
    {error && <div className="message error" role="alert">{error}</div>}{notice && <div className="message" role="status">{notice}</div>}
    {code && ['error', 'expired', 'replaced'].includes(status) && <div className="message error" role="alert">{labels[status]}. 방이 없거나 다른 컨트롤러가 사용 중일 수 있습니다. 연결을 나간 뒤 다시 참여해 주세요.</div>}
    {role === 'stage' ? <>
      <section className={`stage-panel ${state.blackout ? 'is-blackout' : ''}`}><div className="stage-toolbar"><span><i className="small-square"/>강당 메인 무대</span><div><span className="sample-tag">샘플 조명 배치</span><button className="icon-button" onClick={fullscreen} aria-label="전체 화면">⛶</button></div></div><Stage state={state}/><div className="stage-bottom"><span><b>{String(alive).padStart(2, '0')}</b> / 03 LIGHTS ON</span><span>{state.blackout ? 'BLACKOUT · 전체 소등' : 'FRONT VIEW · 정면 시점'}</span><span>12 × 5 m <em>제작용 크기</em></span></div></section>
      <div className="light-status-row">{lights.map((light, i) => <div className="light-status" key={light.english} style={{ '--channel': light.color } as CSSProperties}><span className="status-lamp" style={{ opacity: output(state, i) > 0 ? 1 : .2 }}/><div><span className="eyebrow">LIGHT 0{i + 1}</span><strong>{light.name} 조명</strong></div><span className="status-output" data-testid={`output-${i}`}>{Math.round(output(state, i))}<small>%</small></span><div className="meter"><i style={{ width: `${output(state, i)}%` }}/></div></div>)}</div>
      {!code ? <><div className="section-heading"><h2>빠른 조작</h2><span>연결 전에는 이 화면에서 조명을 시험할 수 있습니다.</span></div><Controls state={state} send={send} disabled={!canControl}/></> : <div className="stage-connected-note">아이패드의 컨트롤러에서 조명을 조작하세요. 이 화면에는 조작 결과가 표시됩니다.</div>}
    </> : <><Controls state={state} send={send} disabled={!canControl}/><div className="controller-summary" aria-live="polite">{code ? '노트북에서 같은 방의 무대 화면을 확인하세요.' : '로컬 미리보기입니다. 실제 노트북과 함께 사용하려면 방 코드로 참여하세요.'}<span>현재 출력: {lights.map((l, i) => `${l.name} ${Math.round(output(state, i))}%`).join(' · ')}</span></div></>}
    <footer className="page-footer"><span>LIGHT / 무대 조명 시뮬레이터</span><span>RGB PROTOTYPE <i/> 실제 장비 데이터 연결 예정</span></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
