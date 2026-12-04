import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../worker/index';
afterEach(() => vi.restoreAllMocks());
describe('숫자 네 자리 방 생성', () => {
  function environment(existing: Set<string>) {
    return {
      ALLOWED_ORIGINS: 'https://whgktjs2.github.io',
      ROOMS: {
        idFromName: (code: string) => code,
        get: (code: string) => ({ fetch: async () => {
          if (existing.has(code)) return Response.json({}, { status: 409 });
          existing.add(code); return Response.json({ ok: true });
        } }),
      },
    } as unknown as Parameters<typeof worker.fetch>[1];
  }
  const request = () => new Request('https://example.com/api/rooms', { method: 'POST', headers: { Origin: 'https://whgktjs2.github.io' } });
  it('앞자리 0을 보존하고 기존 방과 충돌하면 새 코드로 재시도한다', async () => {
    const draws = [0, 0, 7];
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array: any) => { array[0] = draws.shift(); return array; });
    const existing = new Set(['0000']);
    const response = await worker.fetch(request(), environment(existing));
    expect(await response.json()).toEqual({ code: '0007' });
    expect([...existing]).toEqual(['0000', '0007']);
  });
  it('충돌이 계속되어도 기존 방을 덮어쓰지 않는다', async () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array: any) => { array[0] = 42; return array; });
    const existing = new Set(['0042']);
    const response = await worker.fetch(request(), environment(existing));
    expect(response.status).toBe(503);
    expect([...existing]).toEqual(['0042']);
  });
});
