import { describe, expect, it } from 'vitest';
import { emitters, fixtureName } from '../shared/layout';

describe('강당 조명 그룹 배치', () => {
  it('핀조명 6개를 두 대씩 왼쪽·중앙·오른쪽에 묶는다', () => {
    const pins = emitters.filter(e => e.kind === 'pin');
    expect(pins).toHaveLength(6);
    for (const [channel, x] of [[2, -3.5], [3, 0], [4, 3.5]]) {
      const pair = pins.filter(e => e.channel === channel);
      expect(pair).toHaveLength(2);
      expect(pair[0].source[0]).not.toBe(pair[1].source[0]);
      expect(pair.map(e => e.target[0])).toEqual([x, x]);
      expect(pair.every(e => e.source[2] > 0)).toBe(true);
    }
  });
  it('앞쪽과 뒤쪽 흰색 조명의 조사 위치를 구분하고 6~20번은 비워 둔다', () => {
    const front = emitters.filter(e => e.channel === 0);
    const rear = emitters.filter(e => e.channel === 1);
    expect(front.length).toBeGreaterThan(0); expect(rear.length).toBeGreaterThan(0);
    expect(front[0].target[2]).toBeGreaterThan(rear[0].target[2]);
    expect(emitters.every(e => e.channel < 5)).toBe(true);
    expect(fixtureName(5)).toBe('미배정'); expect(fixtureName(19)).toBe('미배정');
  });
});
