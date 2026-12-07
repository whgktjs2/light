import { initialState, isCommand, normalizeState, reduce, type LightState } from '../shared/state';
import { activeFlashes, FLASH_LEASE_MS, nextFlashExpiry, type FlashLeases } from '../shared/flash';
interface Env { ROOMS: DurableObjectNamespace; ALLOWED_ORIGINS: string }
const json = (body: unknown, status = 200) => Response.json(body, { status });
function roomCode() {
  // Rejection sampling gives every four-digit code the same probability.
  let value: number;
  do { value = crypto.getRandomValues(new Uint16Array(1))[0]; } while (value >= 60000);
  return String(value % 10000).padStart(4, '0');
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') return json({ ok: true });
    const origin = request.headers.get('Origin') || '';
    const local = ['localhost', '127.0.0.1'].includes(url.hostname) && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);
    const allowed = env.ALLOWED_ORIGINS.split(',').map(v => v.trim()).includes(origin) || local;
    if (!origin || !allowed) return json({ error: '허용되지 않은 접속 주소입니다.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
    let response: Response;
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      let code = roomCode();
      for (let attempt = 0; attempt < 20; attempt++) {
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        response = await stub.fetch('https://room/init', { method: 'POST' });
        if (response.ok) return new Response(JSON.stringify({ code }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': origin } });
        code = roomCode();
      }
      response = json({ error: '방 생성에 실패했습니다. 다시 시도해 주세요.' }, 503);
    } else {
      const match = url.pathname.match(/^\/api\/rooms\/(\d{4}|[A-Z2-9]{8})\/ws$/);
      if (!match) response = json({ error: '연결 주소를 확인해 주세요.' }, 404);
      else response = await env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);
    }
    if (response.status === 101) return response;
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin', origin);
    return new Response(response.body, { status: response.status, headers });
  },
};
export class LightRoom {
  private state: LightState = initialState();
  private exists = false;
  private expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  constructor(private ctx: DurableObjectState) {
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<LightState>('state');
      if (saved) {
        this.state = normalizeState({ ...saved, flash: [] }); this.exists = true;
        this.expiresAt = await ctx.storage.get<number>('expiresAt') || await ctx.storage.getAlarm() || this.expiresAt;
        await ctx.storage.put('expiresAt', this.expiresAt);
        this.refreshFlashes();
      }
    });
  }
  async fetch(request: Request) {
    const url = new URL(request.url);
    if (url.pathname === '/init') {
      if (this.exists) return json({ error: 'exists' }, 409);
      this.exists = true;
      this.expiresAt = Date.now() + 24 * 60 * 60 * 1000;
      await this.ctx.storage.put({ state: this.state, expiresAt: this.expiresAt });
      await this.ctx.storage.setAlarm(this.expiresAt);
      return json({ ok: true });
    }
    if (!this.exists) return json({ error: '방이 없거나 만료되었습니다.' }, 404);
    if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket required' }, 426);
    const role = url.searchParams.get('role');
    const client = url.searchParams.get('client');
    if (!['stage', 'controller'].includes(role || '') || !client || client.length > 80) return json({ error: '잘못된 연결 정보입니다.' }, 400);
    const sockets = this.ctx.getWebSockets().filter(ws => ws.readyState === 1);
    if (sockets.length >= 8) return json({ error: '접속 가능한 기기 수를 초과했습니다.' }, 429);
    if (role === 'controller') {
      for (const ws of sockets) {
        const peer = ws.deserializeAttachment();
        if (peer?.role === 'controller') {
          if (peer.client === client) { ws.serializeAttachment({ ...peer, flashes: {} }); ws.close(1000, 'replaced'); }
          else return json({ error: '다른 컨트롤러가 연결되어 있습니다.' }, 409);
        }
      }
    }
    const pair = new WebSocketPair();
    pair[1].serializeAttachment({ role, client, flashes: {} });
    this.ctx.acceptWebSocket(pair[1]);
    this.broadcast();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  broadcast() {
    this.refreshFlashes();
    const sockets = this.ctx.getWebSockets().filter(ws => ws.readyState === 1);
    const message = JSON.stringify({ type: 'state', state: this.state, peers: sockets.length, controller: sockets.some(ws => ws.deserializeAttachment()?.role === 'controller') });
    for (const socket of sockets) { try { socket.send(message); } catch { /* closed peer */ } }
  }
  leases(): FlashLeases[] {
    return this.ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => ws.deserializeAttachment()?.flashes || {});
  }
  refreshFlashes() {
    const flash = activeFlashes(this.leases());
    if (flash.some((value, i) => value !== this.state.flash[i])) this.state = { ...this.state, flash, revision: this.state.revision + 1 };
  }
  async scheduleAlarm() { await this.ctx.storage.setAlarm(nextFlashExpiry(this.leases(), this.expiresAt)); }
  async clearFlashes(ws: WebSocket) {
    const peer = ws.deserializeAttachment();
    ws.serializeAttachment({ ...peer, flashes: {} });
    this.broadcast(); await this.scheduleAlarm();
  }
  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (data === 'ping') { ws.send('pong'); return; }
    if (ws.deserializeAttachment()?.role !== 'controller') return;
    if (typeof data !== 'string' || data.length > 512) return;
    let command: unknown;
    try { command = JSON.parse(data); } catch { return; }
    if (!isCommand(command)) return;
    if (command.type === 'flash' || command.type === 'releaseFlashes') {
      const peer = ws.deserializeAttachment();
      const flashes: FlashLeases = { ...peer.flashes };
      if (command.type === 'releaseFlashes') return this.clearFlashes(ws);
      if (command.value) flashes[command.index] = Date.now() + FLASH_LEASE_MS;
      else delete flashes[command.index];
      ws.serializeAttachment({ ...peer, flashes });
      this.broadcast(); await this.scheduleAlarm(); return;
    }
    if (command.type === 'reset') {
      for (const socket of this.ctx.getWebSockets()) socket.serializeAttachment({ ...socket.deserializeAttachment(), flashes: {} });
    }
    this.state = reduce(this.state, command);
    await this.ctx.storage.put('state', { ...this.state, flash: this.state.flash.map(() => false) });
    this.broadcast();
  }
  async webSocketClose(ws: WebSocket, code: number) { ws.close(code === 1006 ? 1000 : code); await this.clearFlashes(ws); }
  async webSocketError(ws: WebSocket) { ws.close(1011, 'connection error'); await this.clearFlashes(ws); }
  async alarm() {
    if (Date.now() < this.expiresAt) { this.broadcast(); await this.scheduleAlarm(); return; }
    for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'room expired');
    await this.ctx.storage.deleteAll(); this.exists = false; this.state = initialState();
  }
}
