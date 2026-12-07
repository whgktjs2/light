// Positions are model coordinates in meters, pending on-site measurements.
// Tuple axes: right, up, toward the audience (the stage extends toward -Z).
export type Emitter = { channel: number; kind: 'wash' | 'pin'; source: [number, number, number]; target: [number, number, number]; radius: number; angle: number; intensity: number };
export const channelNames = ['무대 앞 흰색', '무대 뒤 흰색', '왼쪽 핀조명', '중앙 핀조명', '오른쪽 핀조명'];
export const fixtureName = (index: number) => channelNames[index] || '미배정';
export const emitters: Emitter[] = [
  ...[-3, 3].map(x => ({ channel: 0, kind: 'wash' as const, source: [x, 4.8, -.3] as [number, number, number], target: [x, .05, -1.15] as [number, number, number], radius: 3.6, angle: .68, intensity: 90 })),
  ...[-3, 3].map(x => ({ channel: 1, kind: 'wash' as const, source: [x, 4.8, -4.5] as [number, number, number], target: [x, .05, -3.7] as [number, number, number], radius: 3.6, angle: .68, intensity: 90 })),
  ...[-3.5, 0, 3.5].flatMap((targetX, group) => [-.4, .4].map(offset => ({ channel: group + 2, kind: 'pin' as const, source: [targetX + offset, 5.2, 1.15] as [number, number, number], target: [targetX, .05, -2.1] as [number, number, number], radius: .7, angle: .12, intensity: 65 }))),
];
