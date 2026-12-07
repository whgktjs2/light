import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent, type KeyboardEvent } from 'react';
import { BANK_COUNT, FIXTURES_PER_BANK, fixtureFile, parseFixtureFile } from '../shared/fixtures';
import { fixtureName } from '../shared/layout';
import { lights, output, type Command, type LightState } from '../shared/state';
import { ConsoleViewport } from './ConsoleViewport';

type Props = { state: LightState; send: (command: Command) => void; disabled: boolean; tabletView?: boolean };
const pending = '실제 장비 기능 자료 확인 후 연결 예정';
function DummyKey({ children, tone = '' }: { children?: React.ReactNode; tone?: string }) {
  return <button className={`hardware-key ${tone}`} disabled title={pending}>{children || <span aria-hidden="true">&nbsp;</span>}</button>;
}
function DummyFader({ index }: { index: number }) {
  return <div className={`dummy-fader fader-${index}`} aria-hidden="true"><span className="track-number">{index}</span><div className="fader-ruler"><i className="fixed-cap"/></div></div>;
}
export function Controller({ state, send, disabled, tabletView = false }: Props) {
  const sendRef = useRef(send); sendRef.current = send;
  const held = useRef(new Map<string, number>());
  const press = (key: string, index: number) => {
    if (disabled || held.current.has(key)) return;
    const alreadyHeld = [...held.current.values()].includes(index);
    held.current.set(key, index); setSelected(index);
    if (!alreadyHeld) sendRef.current({ type: 'flash', index, value: true });
  };
  const release = (key: string) => {
    const index = held.current.get(key);
    if (index === undefined) return;
    held.current.delete(key);
    if (![...held.current.values()].includes(index)) sendRef.current({ type: 'flash', index, value: false });
  };
  const releaseAll = () => {
    if (!held.current.size) return;
    held.current.clear(); sendRef.current({ type: 'releaseFlashes' });
  };
  useEffect(() => {
    const clear = () => { if (held.current.size) { held.current.clear(); sendRef.current({ type: 'releaseFlashes' }); } };
    const hide = () => { if (document.hidden) clear(); };
    const renew = setInterval(() => {
      for (const index of new Set(held.current.values())) sendRef.current({ type: 'flash', index, value: true });
    }, 500);
    window.addEventListener('blur', clear); window.addEventListener('offline', clear); document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(renew); clear(); window.removeEventListener('blur', clear); window.removeEventListener('offline', clear); document.removeEventListener('visibilitychange', hide); };
  }, []);
  useEffect(() => { if (disabled) releaseAll(); }, [disabled]);
  const pointerDown = (event: PointerEvent<HTMLButtonElement>, index: number) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    press(`pointer-${event.pointerId}`, index);
  };
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault(); if (!event.repeat) press(`key-${index}-${event.key}`, index);
  };
  const [bank, setBank] = useState(() => {
    try { const saved = Number(sessionStorage.getItem('light-fixture-bank')); return Number.isInteger(saved) && saved >= 0 && saved < BANK_COUNT ? saved : 0; } catch { return 0; }
  });
  const [selected, setSelected] = useState(bank * FIXTURES_PER_BANK);
  useEffect(() => { try { sessionStorage.setItem('light-fixture-bank', String(bank)); } catch { /* storage may be unavailable */ } }, [bank]);
  const changeBank = (next: number) => { releaseAll(); setBank(next); setSelected(next * FIXTURES_PER_BANK); };
  const first = bank * FIXTURES_PER_BANK;
  const [fileError, setFileError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const importColors = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 20000) throw new Error('20KB 이하의 색상 JSON 파일을 선택하세요.');
      const colors = parseFixtureFile(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
      send({ type: 'colors', colors }); setFileError('');
    } catch (error) { setFileError(error instanceof SyntaxError ? 'JSON 파일 형식을 확인하세요.' : error instanceof Error ? error.message : '색상 파일을 불러오지 못했습니다.'); }
    event.target.value = '';
  };
  const saveColors = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(fixtureFile(state.colors), null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'fixture-colors.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const tools = <div className="config-tools"><button disabled={disabled} onClick={() => input.current?.click()}>색상 불러오기</button><input ref={input} type="file" accept=".json,application/json" aria-label="색상 JSON 파일" className="file-input" onChange={importColors} disabled={disabled}/><button onClick={saveColors}>JSON 저장</button><a href={`${import.meta.env.BASE_URL}fixture-color-editor.html`} download="조명색상설정.html">색상 설정파일</a></div>;
  return <section className="controller-area" aria-label="조명 조작">
    {fileError && <div className="error" role="alert">{fileError}</div>}
    <ConsoleViewport active={tabletView} tools={tools} onResize={releaseAll}>
    <div className="desk console-chassis">
      <div className="chassis-top"><span className="socket"/><span className="socket small"/><span className="hardware-caption">INTELLIGENT MOVING LIGHT CONTROLLER</span><strong>NTD</strong></div>
      <div className="top-bank"><div className="top-faders">{Array.from({ length: 24 }, (_, i) => <DummyFader key={i} index={i + 1}/>)}</div><div className="grand-master"><label htmlFor="master">MASTER</label><input id="master" className="vertical-fader master-fader" type="range" min="0" max="100" aria-label="전체 밝기" value={state.master} disabled={disabled} onChange={e => send({ type: 'master', value: Number(e.target.value) })}/><output>{state.master}%</output></div><DummyFader index={0}/></div>
      <div className="fixture-section"><div className="fixture-bank" aria-label={`${first + 1}번부터 ${first + FIXTURES_PER_BANK}번 조명`}>
        {lights.slice(first, first + FIXTURES_PER_BANK).map(light => { const i = light.number - 1; return <div className={`fixture-strip ${selected === i ? 'selected-fixture' : ''}`} key={light.number} style={{ '--channel': state.colors[i] } as CSSProperties} title={fixtureName(i)}>
          <span className="fixture-led" style={{ opacity: output(state, i) > 0 ? 1 : .18 }}/>
          <label className="fixture-number" htmlFor={`fixture-${i}`}>{light.number}</label>
          <div className="fixture-track"><input id={`fixture-${i}`} className="vertical-fader fader" type="range" min="0" max="100" aria-label={`${light.number}번 밝기`} value={state.levels[i]} disabled={disabled} onFocus={() => setSelected(i)} onChange={e => { setSelected(i); send({ type: 'level', index: i, value: Number(e.target.value) }); }}/></div>
          <button className="fixture-button" aria-label={`${light.number}번 순간 점등`} aria-pressed={state.flash[i]} disabled={disabled} onPointerDown={e => pointerDown(e, i)} onPointerUp={e => release(`pointer-${e.pointerId}`)} onPointerCancel={e => release(`pointer-${e.pointerId}`)} onLostPointerCapture={e => release(`pointer-${e.pointerId}`)} onKeyDown={e => keyDown(e, i)} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(`key-${i}-${e.key}`); } }} onBlur={() => { for (const key of [...held.current.keys()]) if (key.startsWith(`key-${i}-`)) release(key); }} onContextMenu={e => e.preventDefault()}>{light.number}</button>
          <output className="fixture-value" data-testid={`level-${i}`}>{state.levels[i]}%</output>
        </div>; })}
      </div><div className="bank-switch" role="group" aria-label="조명 탭 전환"><button className="hardware-key ivory" aria-label="이전 조명 탭" disabled={bank === 0} onClick={() => changeBank(bank - 1)}>▲</button><button className="hardware-key ivory" aria-label="다음 조명 탭" disabled={bank === BANK_COUNT - 1} onClick={() => changeBank(bank + 1)}>▼</button><output data-testid="bank-page">{bank + 1}/{BANK_COUNT}</output></div></div>
      <div className="display-bank"><div className="preset-keys">{Array.from({ length: 16 }, (_, i) => <DummyKey key={i} tone={i > 11 ? 'ivory' : ''}/>)}</div><div className="model-name">GT 1024S</div><div className="lcd-wrap"><div className="lcd" aria-live="polite"><span>TAB {bank + 1} · FIXTURE {String(selected + 1).padStart(2, '0')}</span><strong data-testid="selected-dimmer">{state.flash[selected] ? 'FLASH 100%' : `DIMMER ${state.levels[selected]}%`}</strong><span className="lcd-color"><i style={{ background: state.colors[selected] }}/><output data-testid="selected-color">{state.colors[selected].toUpperCase()}</output></span><span data-testid="selected-name">{state.blackout ? 'BLACKOUT' : fixtureName(selected)}</span></div><div className="lcd-side">{Array.from({ length: 5 }, (_, i) => <DummyKey key={i} tone="ivory"/>)}</div></div></div>
      <div className="key-bank"><div className="bank-tabs">{Array.from({ length: 10 }, (_, i) => <DummyKey key={i} tone={i > 6 && i < 9 ? 'red' : 'ivory'}/>)}</div><div className="bottom-key-grid">{Array.from({ length: 20 }, (_, i) => <div key={i}><span>{i + 1}</span><DummyKey/></div>)}</div></div>
      <div className="wheel-bank">{[1, 2].map(number => <div className="wheel-holder" key={number}><div className="encoder-wheel" role="img" aria-label={`휠 ${number}, 기능 확인 예정`} title={pending}><i/><i/><i/></div><span>WHEEL {number}</span></div>)}</div>
      <div className="command-bank"><div className="function-grid"><DummyKey tone="ivory">ESC</DummyKey><DummyKey tone="blue">MODE</DummyKey><DummyKey tone="blue">SETUP</DummyKey><DummyKey tone="yellow">EDIT</DummyKey><DummyKey>COPY</DummyKey><DummyKey>DELETE</DummyKey><DummyKey>MOVE</DummyKey><DummyKey>AUTO</DummyKey><DummyKey>MUSIC</DummyKey></div><button className="hardware-key blackout" aria-label="BLACKOUT" aria-pressed={state.blackout} disabled={disabled} onClick={() => send({ type: 'blackout', value: !state.blackout })}>BLACKOUT</button><button className="hardware-key reset-key" disabled={disabled} onClick={() => { releaseAll(); send({ type: 'reset' }); }}>초기화</button><div className="arrow-keys"><DummyKey tone="ivory">▲</DummyKey><DummyKey tone="ivory">◀</DummyKey><DummyKey tone="ivory">▼</DummyKey><DummyKey tone="ivory">▶</DummyKey></div></div>
      <span className="case-screw screw-a"/><span className="case-screw screw-b"/><span className="case-screw screw-c"/><span className="case-screw screw-d"/>
    </div>
    </ConsoleViewport>
  </section>;
}
