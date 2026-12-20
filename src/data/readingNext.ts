import data from './readingNext.json';
import type { ReadingLine, ReadingPilot, ReadingSoundPosition } from './readingPilot';

function soundPosition(value: string): ReadingSoundPosition {
  if (value === 'first' || value === 'middle' || value === 'last') return value;
  throw new Error(`Unsupported next reading sound position: ${value}`);
}

// Original JSON is shared by the visible lessons and bundled narration.
// Adapt only the position type; earlier reading catalogs remain unchanged.
export const readingNext: ReadingPilot = {
  ...data,
  sounds: { ...data.sounds, rounds: data.sounds.rounds.map(round => ({ ...round, position: soundPosition(round.position) })) },
};
export const readingNextCueText: Readonly<Record<string, string>> = readingNext.lines;
export function readingNextLines(): ReadingLine[] {
  return Object.entries(readingNext.lines).map(([cue, text]) => ({ cue, text }));
}
