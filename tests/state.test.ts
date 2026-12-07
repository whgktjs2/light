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
});
