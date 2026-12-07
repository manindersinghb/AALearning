import type { GuideId } from '../src/data/model';
import { resolveGuideNarration } from '../src/data/voiceProfiles';
import type { GuideNarrationBank } from '../src/data/voiceProfiles';

const guides = ['pip', 'chase', 'princess', 'doraemon', 'kpop', 'labrador'] as const satisfies readonly GuideId[];
const guideBank: GuideNarrationBank<string> = Object.fromEntries(
  guides.map(guide => [guide, { apple: guide + '-apple.mp3' }]),
);
const sharedBank = {
  'us-male': { apple: 'shared-male.wav' },
  'us-female': { apple: 'shared-female.wav' },
};
const prototype = { apple: 'prototype-apple.wav' };
const banks = { guideBank, sharedBank, prototype };

test('each active guide resolves its own authored narration source', () => {
  const sources = guides.map(activeGuide => {
    const result = resolveGuideNarration('apple', { ...banks, activeGuide });
    expect(result).toEqual({ kind: 'guide', guideId: activeGuide, source: activeGuide + '-apple.mp3', fallback: false });
    return result.source;
  });
  expect(new Set(sources).size).toBe(6);
});

test('a picker override wins over the active guide even within the same legacy voice group', () => {
  expect(resolveGuideNarration('apple', {
    ...banks, activeGuide: 'doraemon', guideOverride: 'chase',
  })).toEqual({ kind: 'guide', guideId: 'chase', source: 'chase-apple.mp3', fallback: false });
});

test('missing cues use the matching shared legacy bank, not another selected guide', () => {
  const result = resolveGuideNarration('apple', {
    ...banks,
    guideBank: { doraemon: { apple: 'doraemon-apple.mp3' }, kpop: { welcome: 'kpop-welcome.mp3' } },
    activeGuide: 'doraemon',
    guideOverride: 'kpop',
  });
  expect(result).toEqual({ kind: 'shared', source: 'shared-female.wav', fallback: true });
});

test('an inactive six-guide bank preserves the legacy and default narrator routes', () => {
  expect(resolveGuideNarration('apple', { ...banks, guideBank: {}, activeGuide: 'princess' }))
    .toEqual({ kind: 'shared', source: 'shared-female.wav', fallback: true });
  expect(resolveGuideNarration('apple', banks))
    .toEqual({ kind: 'shared', source: 'shared-male.wav', fallback: true });
});

test('reports prototype and unavailable routes without passing through arbitrary recording URIs', () => {
  expect(resolveGuideNarration('apple', { ...banks, guideBank: {}, sharedBank: {} }))
    .toEqual({ kind: 'prototype', source: 'prototype-apple.wav', fallback: true });
  for (const key of ['file:///private-recording.m4a', 'constructor']) {
    expect(resolveGuideNarration(key, { ...banks, activeGuide: 'pip' }))
      .toEqual({ kind: 'unavailable', source: undefined, fallback: true });
  }
});
