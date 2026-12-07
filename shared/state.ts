import { defaultColors, FIXTURE_COUNT, validColors } from './fixtures';
export const lights = Array.from({ length: FIXTURE_COUNT }, (_, index) => ({ number: index + 1, name: `${index + 1}번` }));
export type LightState = { levels: number[]; enabled: boolean[]; colors: string[]; master: number; blackout: boolean; revision: number };
export type Command = { type: 'level'; index: number; value: number } | { type: 'toggle'; index: number; value: boolean } | { type: 'master'; value: number } | { type: 'blackout'; value: boolean } | { type: 'reset' } | { type: 'colors'; colors: string[] };
export const initialState = (): LightState => ({ levels: lights.map((_, i) => i < 3 ? 75 : 0), enabled: lights.map(() => true), colors: [...defaultColors], master: 100, blackout: false, revision: 0 });
// Extend older sessions without losing brightness values on hidden banks.
export function normalizeState(value: Partial<LightState>): LightState {
  const state = initialState();
  const percent = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
  state.levels = state.levels.map((v, i) => percent(value.levels?.[i]) ? value.levels![i] : v);
  state.enabled = state.enabled.map((v, i) => typeof value.enabled?.[i] === 'boolean' ? value.enabled[i] : v);
  if (Array.isArray(value.colors) && value.colors.length === 12) {
    state.colors = state.colors.map((color, i) => i >= 5 && /^#[0-9a-f]{6}$/i.test(value.colors![i] || '') ? value.colors![i] : color);
  }
  else if (validColors(value.colors)) state.colors = [...value.colors];
  if (percent(value.master)) state.master = value.master;
  if (typeof value.blackout === 'boolean') state.blackout = value.blackout;
  if (Number.isSafeInteger(value.revision) && Number(value.revision) >= 0) state.revision = value.revision!;
  return state;
}
export function isCommand(value: unknown): value is Command {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  const percent = typeof c.value === 'number' && Number.isFinite(c.value) && c.value >= 0 && c.value <= 100;
  const index = Number.isInteger(c.index) && Number(c.index) >= 0 && Number(c.index) < FIXTURE_COUNT;
  return c.type === 'reset' || (c.type === 'colors' && validColors(c.colors)) || (c.type === 'level' && index && percent) || (c.type === 'toggle' && index && typeof c.value === 'boolean') || (c.type === 'master' && percent) || (c.type === 'blackout' && typeof c.value === 'boolean');
}
export function reduce(state: LightState, command: Command): LightState {
  if (command.type === 'reset') return { ...initialState(), colors: [...state.colors], revision: state.revision + 1 };
  const next = { ...state, levels: [...state.levels], enabled: [...state.enabled], revision: state.revision + 1 };
  if (command.type === 'level') next.levels[command.index] = command.value;
  if (command.type === 'toggle') next.enabled[command.index] = command.value;
  if (command.type === 'master') next.master = command.value;
  if (command.type === 'blackout') next.blackout = command.value;
  if (command.type === 'colors') next.colors = [...command.colors];
  return next;
}
export const output = (s: LightState, i: number) => s.blackout || !s.enabled[i] ? 0 : s.levels[i] * s.master / 100;
