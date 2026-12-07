import { describe, expect, it } from 'vitest';
import { defaultColors, fixtureFile, parseFixtureFile } from '../shared/fixtures';
import { initialState, isCommand, normalizeState, output, reduce } from '../shared/state';

describe('12개 조명과 색상 설정', () => {
  it('번호 순서와 관계없이 번호별 색상을 정확히 매핑한다', () => {
    const file = fixtureFile([...defaultColors]); file.fixtures.reverse();
    file.fixtures[0].color = '#ABCDEF';
    expect(parseFixtureFile(file)[11]).toBe('#abcdef');
    expect(parseFixtureFile(file)[0]).toBe(defaultColors[0]);
  });
  it.each(['duplicate', 'missing', 'out-of-range', 'bad-color'])('잘못된 파일을 거절한다: %s', mode => {
    const file = fixtureFile([...defaultColors]);
    if (mode === 'duplicate') file.fixtures[11].number = 1;
    if (mode === 'missing') file.fixtures.pop();
    if (mode === 'out-of-range') file.fixtures[11].number = 13;
    if (mode === 'bad-color') file.fixtures[11].color = 'red';
    expect(() => parseFixtureFile(file)).toThrow();
  });
  it('기존 3개 조명 방의 상태를 보존하면서 12개로 확장한다', () => {
    const state = normalizeState({ levels: [40, 50, 60], enabled: [true, false, true], master: 80, blackout: true, revision: 9 });
    expect(state.levels).toEqual([40, 50, 60, ...Array(9).fill(0)]);
    expect(state.enabled[1]).toBe(false);
    expect(state.master).toBe(80); expect(state.blackout).toBe(true); expect(state.revision).toBe(9);
    expect(state.colors).toHaveLength(12);
  });
  it('12번 조명이 독립적으로 동작하고 초기화해도 설정 색상은 유지한다', () => {
    const colors = Array(12).fill('#123456');
    expect(isCommand({ type: 'colors', colors })).toBe(true);
    expect(isCommand({ type: 'colors', colors: ['#123456'] })).toBe(false);
    let state = reduce(initialState(), { type: 'colors', colors });
    state = reduce(state, { type: 'level', index: 11, value: 60 });
    state = reduce(state, { type: 'master', value: 50 });
    expect(output(state, 11)).toBe(30);
    expect(state.levels[0]).toBe(75);
    state = reduce(state, { type: 'reset' });
    expect(output(state, 11)).toBe(0); expect(state.colors).toEqual(colors);
  });
});
