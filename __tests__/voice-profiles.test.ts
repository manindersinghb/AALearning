import { guideNarrators, narratorForGuide, narratorProfiles, resolveNarration } from '../src/data/voiceProfiles';
import { guideIds } from '../src/data/model';
import { audio } from '../src/data/content';
import scripts from '../scripts/narration-scripts.json';
import { naturalNarration } from '../src/data/generatedNarration';
import { guideBank } from '../src/data/generatedGuideBank';

test('the replacement script catalog covers every listening asset', () => {
  expect(Object.keys(audio).every(key => key in scripts)).toBe(true);
  const legacyKeys = Object.keys(scripts).filter(key => !key.startsWith('use-simple-')).sort();
  expect(legacyKeys).toEqual(Object.keys(naturalNarration['us-male']).sort());
  expect(legacyKeys).toEqual(Object.keys(naturalNarration['us-female']).sort());
  // The younger examples ship in all six active voices; the older shared bank stays a partial fallback.
  for (const guide of guideIds) expect(Object.keys(scripts).every(key => key in (guideBank[guide] ?? {}))).toBe(true);
  expect(Object.values(scripts).every(line => typeof line === 'string' && line.trim().length > 0)).toBe(true);
});

test('every selectable guide has a US English narrator assignment', () => {
  expect(Object.keys(guideNarrators).sort()).toEqual([...guideIds].sort());
  for (const guide of guideIds) expect(narratorProfiles[narratorForGuide(guide)].locale).toBe('en-US');
  expect(narratorProfiles[narratorForGuide('chase')].gender).toBe('male');
  expect(narratorProfiles[narratorForGuide('doraemon')].gender).toBe('male');
  expect(narratorProfiles[narratorForGuide('princess')].gender).toBe('female');
  expect(narratorProfiles[narratorForGuide('kpop')].gender).toBe('female');
});

test('changing guide gender chooses the matching bundled audio bank', () => {
  const banks = { 'us-male': { apple: 'male-apple.mp3' }, 'us-female': { apple: 'female-apple.mp3' } };
  expect(resolveNarration('apple', narratorForGuide('labrador'), banks, {}).source).toBe('male-apple.mp3');
  expect(resolveNarration('apple', narratorForGuide('princess'), banks, {}).source).toBe('female-apple.mp3');
});

test('an unavailable voice pack keeps prototype playback explicitly marked as a fallback', () => {
  expect(resolveNarration('apple', 'us-male', {}, { apple: 'prototype.wav' })).toEqual({ source: 'prototype.wav', upgraded: false });
  expect(resolveNarration('missing', 'us-male', {}, {})).toEqual({ source: undefined, upgraded: false });
});
