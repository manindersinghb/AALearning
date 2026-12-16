import data from './readingExtension.json';
import type { ReadingLine, ReadingPilot, ReadingSoundPosition } from './readingPilot';

function soundPosition(value: string): ReadingSoundPosition {
  if (value === 'first' || value === 'middle' || value === 'last') return value;
  throw new Error(`Unsupported reading extension sound position: ${value}`);
}

// Original authored JSON is the single source for visible and narrated text.
// Reuse lesson interfaces without importing profiles/model or duplicating cues.
export const readingExtension: ReadingPilot = {
  ...data,
  sounds: { ...data.sounds, rounds: data.sounds.rounds.map(round => ({ ...round, position: soundPosition(round.position) })) },
};
export const readingExtensionCueText: Readonly<Record<string, string>> = readingExtension.lines;
export function readingExtensionLines(): ReadingLine[] {
  return Object.entries(readingExtension.lines).map(([cue, text]) => ({ cue, text }));
}
