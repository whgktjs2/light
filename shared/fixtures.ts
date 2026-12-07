import config from '../public/fixture-colors.json';

export const FIXTURES_PER_BANK = 10;
export const FIXTURE_COUNT = 20;
export const BANK_COUNT = FIXTURE_COUNT / FIXTURES_PER_BANK;
export const defaultColors = config.fixtures.map(fixture => fixture.color);
export function validColors(value: unknown): value is string[] {
  return Array.isArray(value) && value.length === FIXTURE_COUNT && value.every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color));
}
export function parseFixtureFile(value: unknown): string[] {
  const error = '1~20번을 중복 없이 모두 넣고 색상은 #RRGGBB 형식으로 입력하세요.';
  if (!value || typeof value !== 'object' || !('fixtures' in value) || !Array.isArray(value.fixtures) || ![12, FIXTURE_COUNT].includes(value.fixtures.length)) throw new Error(error);
  const count = value.fixtures.length;
  const result: string[] = [];
  for (const entry of value.fixtures) {
    if (!entry || typeof entry !== 'object' || !Number.isInteger(entry.number) || entry.number < 1 || entry.number > count || result[entry.number - 1] !== undefined || typeof entry.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.color)) throw new Error(error);
    result[entry.number - 1] = entry.color.toLowerCase();
  }
  if (count === 12) result.push(...defaultColors.slice(12));
  if (!validColors(result)) throw new Error(error);
  return result;
}
export const fixtureFile = (colors: string[]) => ({ fixtures: colors.map((color, index) => ({ number: index + 1, color })) });
