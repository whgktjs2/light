import { describe, expect, it } from 'vitest';
import { activeFlashes, nextFlashExpiry } from '../shared/flash';

describe('순간 점등 연결 상태', () => {
  it('유효한 누름만 유지하고 갱신이 끊기면 원래 출력으로 복원한다', () => {
    const leases = [{ '0': 2000, '4': 3000 }];
    expect(activeFlashes(leases, 1500)[0]).toBe(true);
    expect(activeFlashes(leases, 2000)[0]).toBe(false);
    expect(activeFlashes(leases, 2000)[4]).toBe(true);
    expect(nextFlashExpiry(leases, 9000, 2000)).toBe(3000);
    expect(activeFlashes(leases, 3000).some(Boolean)).toBe(false);
    expect(nextFlashExpiry(leases, 9000, 3000)).toBe(9000);
  });
  it('연결이 제거되면 점등도 제거되고 방 만료 시간을 넘기지 않는다', () => {
    expect(activeFlashes([], 1000).some(Boolean)).toBe(false);
    expect(nextFlashExpiry([{ '0': 7000 }], 5000, 1000)).toBe(5000);
  });
});
