import { describe, expect, it } from 'vitest';
import { defaultColors, fixtureFile, parseFixtureFile } from '../shared/fixtures';
import { initialState, isCommand, normalizeState, output, reduce } from '../shared/state';

describe('20개 조명과 색상 설정', () => {
  it('번호 순서와 관계없이 번호별 색상을 정확히 매핑한다', () => {
    const file = fixtureFile([...defaultColors]); file.fixtures.reverse();
    file.fixtures[0].color = '#ABCDEF';
    expect(parseFixtureFile(file)[19]).toBe('#abcdef');
    expect(parseFixtureFile(file)[0]).toBe(defaultColors[0]);
  });
  it.each(['duplicate', 'missing', 'out-of-range', 'bad-color'])('잘못된 파일을 거절한다: %s', mode => {
    const file = fixtureFile([...defaultColors]);
    if (mode === 'duplicate') file.fixtures[11].number = 1;
    if (mode === 'missing') file.fixtures.pop();
    if (mode === 'out-of-range') file.fixtures[11].number = 21;
    if (mode === 'bad-color') file.fixtures[11].color = 'red';
    expect(() => parseFixtureFile(file)).toThrow();
  });
  it('기존 3개 조명 방의 상태를 보존하면서 20개로 확장한다', () => {
    const state = normalizeState({ levels: [40, 50, 60], enabled: [true, false, true], master: 80, blackout: true, revision: 9 });
    expect(state.levels).toEqual([40, 50, 60, ...Array(17).fill(0)]);
    expect(state.enabled[1]).toBe(false);
    expect(state.master).toBe(80); expect(state.blackout).toBe(true); expect(state.revision).toBe(9);
    expect(state.colors).toHaveLength(20);
  });
  it('20번이 독립적으로 동작하고 초기화해도 설정 색상은 유지한다', () => {
    const colors = Array(20).fill('#123456');
    expect(isCommand({ type: 'colors', colors })).toBe(true);
    expect(isCommand({ type: 'colors', colors: ['#123456'] })).toBe(false);
    let state = reduce(initialState(), { type: 'colors', colors });
    state = reduce(state, { type: 'level', index: 19, value: 60 });
    state = reduce(state, { type: 'master', value: 50 });
    expect(output(state, 19)).toBe(30);
    expect(state.levels[0]).toBe(75);
    state = reduce(state, { type: 'reset' });
    expect(output(state, 19)).toBe(0); expect(state.colors).toEqual(colors);
  });
  it('기존 12개 파일은 나머지 번호를 흰색으로 보충한다', () => {
    const file = { fixtures: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, color: '#123456' })) };
    expect(parseFixtureFile(file)).toEqual([...Array(12).fill('#123456'), ...Array(8).fill('#ffffff')]);
  });
  it('기존 방은 밝기를 유지하고 새로 지정된 1~5번을 흰색으로 변경한다', () => {
    const state = normalizeState({ colors: Array(12).fill('#123456'), levels: Array(12).fill(40) });
    expect(state.colors.slice(0, 5)).toEqual(Array(5).fill('#ffffff'));
    expect(state.colors[5]).toBe('#123456');
    expect(state.levels[11]).toBe(40); expect(state.levels[19]).toBe(0);
  });
});
