import data from './readingScenes.json';
import type { ReadingGrapheme, ReadingLine, ReadingTextsLesson } from './readingPilot';

// The authored JSON supplies visible passages and their exact narration text.
export const readingScenes: {
  graphemes: ReadingGrapheme[];
  lines: Readonly<Record<string, string>>;
  texts: ReadingTextsLesson;
} = data;
export const readingScenesCueText = readingScenes.lines;
export function readingScenesLines(): ReadingLine[] {
  return Object.entries(readingScenes.lines).map(([cue, text]) => ({ cue, text }));
}
