export const lights = [
  { name: '빨강', english: 'RED', color: '#ff4c57', beam: '#ff182d' },
  { name: '초록', english: 'GREEN', color: '#5fe29e', beam: '#20ff69' },
  { name: '파랑', english: 'BLUE', color: '#639dff', beam: '#2864ff' },
] as const;
export type LightState = { levels: number[]; enabled: boolean[]; master: number; blackout: boolean; revision: number };
export type Command = { type: 'level'; index: number; value: number } | { type: 'toggle'; index: number; value: boolean } | { type: 'master'; value: number } | { type: 'blackout'; value: boolean } | { type: 'reset' };
export const initialState = (): LightState => ({ levels: [75, 75, 75], enabled: [true, true, true], master: 100, blackout: false, revision: 0 });
export function isCommand(value: unknown): value is Command {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  const percent = typeof c.value === 'number' && Number.isFinite(c.value) && c.value >= 0 && c.value <= 100;
  const index = Number.isInteger(c.index) && Number(c.index) >= 0 && Number(c.index) < 3;
  return c.type === 'reset' || (c.type === 'level' && index && percent) || (c.type === 'toggle' && index && typeof c.value === 'boolean') || (c.type === 'master' && percent) || (c.type === 'blackout' && typeof c.value === 'boolean');
}
export function reduce(state: LightState, command: Command): LightState {
  if (command.type === 'reset') return { ...initialState(), revision: state.revision + 1 };
  const next = { ...state, levels: [...state.levels], enabled: [...state.enabled], revision: state.revision + 1 };
  if (command.type === 'level') next.levels[command.index] = command.value;
  if (command.type === 'toggle') next.enabled[command.index] = command.value;
  if (command.type === 'master') next.master = command.value;
  if (command.type === 'blackout') next.blackout = command.value;
  return next;
}
export const output = (s: LightState, i: number) => s.blackout || !s.enabled[i] ? 0 : s.levels[i] * s.master / 100;
