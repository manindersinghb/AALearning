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

export type GuideNarrationBank<T> = Partial<Record<GuideId, Readonly<Record<string, T>>>>;
type SharedNarrationBank<T> = Partial<Record<NarratorId, Readonly<Record<string, T>>>>;

export type GuideNarrationSelection<T> =
  | { kind: 'guide'; guideId: GuideId; source: T; fallback: false }
  | { kind: 'shared' | 'prototype'; source: T; fallback: true }
  | { kind: 'unavailable'; source: undefined; fallback: true };

/** Resolve authored narration only; recordings do not go through the guide bank. */
export function resolveGuideNarration<T>(
  key: string,
  options: {
    activeGuide?: GuideId;
    guideOverride?: GuideId;
    guideBank: GuideNarrationBank<T>;
    sharedBank: SharedNarrationBank<T>;
    prototype: Readonly<Record<string, T>>;
  },
): GuideNarrationSelection<T> {
  const guideId = options.guideOverride ?? options.activeGuide;
  if (guideId !== undefined) {
    const source = ownCue(options.guideBank[guideId], key);
    if (source !== undefined) return { kind: 'guide', guideId, source, fallback: false };
  }

  const shared = ownCue(options.sharedBank[narratorForGuide(guideId)], key);
  if (shared !== undefined) return { kind: 'shared', source: shared, fallback: true };

  const source = ownCue(options.prototype, key);
  if (source !== undefined) return { kind: 'prototype', source, fallback: true };

  return { kind: 'unavailable', source: undefined, fallback: true };
}

function ownCue<T>(bank: Readonly<Record<string, T>> | undefined, key: string): T | undefined {
  return bank && Object.prototype.hasOwnProperty.call(bank, key) ? bank[key] : undefined;
}
