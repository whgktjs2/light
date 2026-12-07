import { FIXTURE_COUNT } from './fixtures';

export const FLASH_LEASE_MS = 2000;
export type FlashLeases = Record<string, number>;
export function activeFlashes(leases: FlashLeases[], now = Date.now()): boolean[] {
  return Array.from({ length: FIXTURE_COUNT }, (_, index) => leases.some(lease => Number.isFinite(lease[index]) && lease[index] > now));
}
export function nextFlashExpiry(leases: FlashLeases[], roomExpiry: number, now = Date.now()): number {
  return Math.min(roomExpiry, ...leases.flatMap(lease => Object.values(lease).filter(expiry => Number.isFinite(expiry) && expiry > now)));
}
