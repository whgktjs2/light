import { describe, it, expect } from 'vitest';
import { initialState, isCommand, reduce, output } from '../shared/state';
describe('조명 출력과 입력 검증', () => {
  it('개별 밝기와 마스터를 곱하고 소등 해제 후 기존 밝기를 복원한다', () => {
    let state = reduce(initialState(), { type: 'level', index: 0, value: 60 });
    state = reduce(state, { type: 'master', value: 50 });
    expect(output(state, 0)).toBe(30);
    state = reduce(state, { type: 'blackout', value: true });
    expect([0,1,2].map(i => output(state, i))).toEqual([0,0,0]);
    state = reduce(state, { type: 'blackout', value: false });
    expect(output(state, 0)).toBe(30);
    expect(state.levels[1]).toBe(75);
  });
  it.each([null, {}, {type:'level',index:20,value:50}, {type:'level',index:-1,value:1}, {type:'level',index:0,value:NaN}, {type:'level',index:0,value:101}, {type:'toggle',index:0,value:'false'}, {type:'master',value:-1}, {type:'blackout',value:0}])('잘못된 원격 명령을 거절한다: %j', command => expect(isCommand(command)).toBe(false));
  it('리셋해도 상태 버전은 증가한다', () => {
    const state = { ...initialState(), revision: 20, blackout: true };
    expect(reduce(state, { type: 'reset' })).toEqual({ ...initialState(), revision: 21 });
    expect(state.blackout).toBe(true);
  });
  it('순간 점등은 마스터와 기존 전원을 넘어 100%를 출력하고 해제 시 원래 출력으로 복원한다', () => {
    let state = reduce(initialState(), { type: 'level', index: 0, value: 60 });
    state = reduce(state, { type: 'master', value: 50 });
    state = reduce(state, { type: 'flash', index: 0, value: true });
    expect(output(state, 0)).toBe(100); expect(state.levels[0]).toBe(60);
    state = reduce(state, { type: 'flash', index: 0, value: false });
    expect(output(state, 0)).toBe(30);
    state = reduce(state, { type: 'toggle', index: 0, value: false });
    state = reduce(state, { type: 'flash', index: 0, value: true });
    expect(output(state, 0)).toBe(100);
    state = reduce(state, { type: 'releaseFlashes' });
    expect(output(state, 0)).toBe(0); expect(state.enabled[0]).toBe(false);
  });
  it('동시 점등은 독립적으로 해제되고 Blackout과 초기화가 적용된다', () => {
    let state = reduce(initialState(), { type: 'flash', index: 0, value: true });
    state = reduce(state, { type: 'flash', index: 19, value: true });
    state = reduce(state, { type: 'flash', index: 0, value: false });
    expect(output(state, 0)).toBe(75); expect(output(state, 19)).toBe(100);
    state = reduce(state, { type: 'blackout', value: true });
    expect(output(state, 19)).toBe(0);
    state = reduce(state, { type: 'reset' });
    expect(state.flash.every(value => !value)).toBe(true); expect(output(state, 19)).toBe(0);
    expect(isCommand({ type: 'flash', index: 20, value: true })).toBe(false);
    expect(isCommand({ type: 'flash', index: 1, value: 'true' })).toBe(false);
  });
});
