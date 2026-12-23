import data from './readingPilot.json';

export type ReadingKind = 'sound-links' | 'blend-and-build' | 'short-text' | 'more-sound-links' | 'more-blend-and-build' | 'more-short-text' | 'print-first-words' | 'scene-texts' | 'short-e-links' | 'short-e-build' | 'short-e-text' | 'short-u-links' | 'short-u-build' | 'short-u-text' | 'r-k-v-links' | 'r-k-v-build' | 'r-k-v-text';
export type ReadingLine = { cue: string; text: string };
export type ReadingGrapheme = { letter: string; capital: string; referenceCue: string };
export type ReadingSoundPosition = 'first' | 'middle' | 'last';
export type ReadingSoundRound = {
  id: string; word: string; referenceCue: string; position: ReadingSoundPosition;
  choices: string[]; answer: string; promptCue: string; hintCue: string; correctCue: string;
};
export type ReadingBuildRound = {
  id: string; word: string; referenceCue: string; tiles: string[]; hintCue: string; correctCue: string;
};
export type ReadingPassage = {
  id: string; text: string; referenceCue: string; questionCue: string; hintCue: string;
  choices: { id: string; text: string; correct: boolean; feedbackCue: string }[];
};
export type ReadingLessonBase = {
  id: string; title: string; objective: string; introCue: string; coachText: string;
};
export type ReadingSoundsLesson = ReadingLessonBase & { letters: string[]; rounds: ReadingSoundRound[] };
export type ReadingBuilderLesson = ReadingLessonBase & { newLetters: string[]; rounds: ReadingBuildRound[] };
export type ReadingTextsLesson = ReadingLessonBase & { passages: ReadingPassage[] };
export type ReadingPilot = {
  graphemes: ReadingGrapheme[];
  lines: Record<string, string>;
  sounds: ReadingSoundsLesson;
  builder: ReadingBuilderLesson;
  texts: ReadingTextsLesson;
};

function soundPosition(value: string): ReadingSoundPosition {
  if (value === 'first' || value === 'last') return value;
  throw new Error(`Unsupported reading sound position: ${value}`);
}

// The JSON remains the single authored source, including all narration text.
// Narrow JSON's string position with a check instead of asserting the whole file's type.
export const readingPilot: ReadingPilot = {
  ...data,
  sounds: { ...data.sounds, rounds: data.sounds.rounds.map(round => ({ ...round, position: soundPosition(round.position) })) },
};
export const readingCueText: Readonly<Record<string, string>> = readingPilot.lines;
export function readingLines(): ReadingLine[] {
  return Object.entries(readingPilot.lines).map(([cue, text]) => ({ cue, text }));
}
