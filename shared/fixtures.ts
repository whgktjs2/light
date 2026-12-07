import config from '../public/fixture-colors.json';

export const FIXTURE_COUNT = 12;
export const defaultColors = config.fixtures.map(fixture => fixture.color);
export function validColors(value: unknown): value is string[] {
  return Array.isArray(value) && value.length === FIXTURE_COUNT && value.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color));
}
export function parseFixtureFile(value: unknown): string[] {
  const error = '1~12번을 중복 없이 모두 넣고 색상은 #RRGGBB 형식으로 입력하세요.';
  if (!value || typeof value !== 'object' || !('fixtures' in value) || !Array.isArray(value.fixtures) || value.fixtures.length !== FIXTURE_COUNT) throw new Error(error);
  const result: string[] = [];
  for (const entry of value.fixtures) {
    if (!entry || typeof entry !== 'object' || !Number.isInteger(entry.number) || entry.number < 1 || entry.number > FIXTURE_COUNT || result[entry.number - 1] !== undefined || typeof entry.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.color)) throw new Error(error);
    result[entry.number - 1] = entry.color.toLowerCase();
  }
  if (!validColors(result)) throw new Error(error);
  return result;
}
export const fixtureFile = (colors: string[]) => ({ fixtures: colors.map((color, index) => ({ number: index + 1, color })) });
