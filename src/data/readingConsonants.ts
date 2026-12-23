import data from './readingConsonants.json';
import type { ReadingLine, ReadingPilot, ReadingSoundPosition } from './readingPilot';

function soundPosition(value: string): ReadingSoundPosition {
  if (value === 'first' || value === 'middle' || value === 'last') return value;
  throw new Error(`Unsupported cumulative-consonant reading sound position: ${value}`);
}

// The original JSON supplies visible content and development-time narration.
// Earlier reading units remain independently authored and revisitable.
export const readingConsonants: ReadingPilot = {
  ...data,
  sounds: { ...data.sounds, rounds: data.sounds.rounds.map(round => ({ ...round, position: soundPosition(round.position) })) },
};
export const readingConsonantsCueText: Readonly<Record<string, string>> = readingConsonants.lines;
export function readingConsonantsLines(): ReadingLine[] {
  return Object.entries(readingConsonants.lines).map(([cue, text]) => ({ cue, text }));
}
