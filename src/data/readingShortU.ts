import data from './readingShortU.json';
import type { ReadingLine, ReadingPilot, ReadingSoundPosition } from './readingPilot';

function soundPosition(value: string): ReadingSoundPosition {
  if (value === 'first' || value === 'middle' || value === 'last') return value;
  throw new Error(`Unsupported short-u reading sound position: ${value}`);
}

// The original JSON supplies visible content and development-time narration.
// Earlier reading units remain independently authored and revisitable.
export const readingShortU: ReadingPilot = {
  ...data,
  sounds: { ...data.sounds, rounds: data.sounds.rounds.map(round => ({ ...round, position: soundPosition(round.position) })) },
};
export const readingShortUCueText: Readonly<Record<string, string>> = readingShortU.lines;
export function readingShortULines(): ReadingLine[] {
  return Object.entries(readingShortU.lines).map(([cue, text]) => ({ cue, text }));
}
