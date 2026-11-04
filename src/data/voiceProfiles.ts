import type { GuideId } from './model';

export type NarratorId = 'us-male' | 'us-female';
export type NarratorGender = 'male' | 'female';
export const narratorProfiles: Record<NarratorId, { gender: NarratorGender; locale: 'en-US'; description: string }> = {
  'us-male': { gender: 'male', locale: 'en-US', description: 'Warm, natural male US English learning voice' },
  'us-female': { gender: 'female', locale: 'en-US', description: 'Warm, natural female US English learning voice' },
};

// Pip and Sunny are original characters; their male narrator is an explicit
// creative default, not a gender inferred from their illustration.
export const guideNarrators: Record<GuideId, NarratorId> = {
  pip: 'us-male', labrador: 'us-male', chase: 'us-male',
  doraemon: 'us-male', princess: 'us-female', kpop: 'us-female',
};

export function narratorForGuide(id?: GuideId): NarratorId {
  return id && guideNarrators[id] ? guideNarrators[id] : 'us-male';
}

export function resolveNarration<T>(key: string, narrator: NarratorId, upgraded: Partial<Record<NarratorId, Record<string, T>>>, prototype: Record<string, T>): { source: T | undefined; upgraded: boolean } {
  const source = upgraded[narrator]?.[key];
  return source !== undefined ? { source, upgraded: true } : { source: prototype[key], upgraded: false };
}
