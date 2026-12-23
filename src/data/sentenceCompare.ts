import data from './sentenceCompare.json';
import type { WorkshopLesson, WorkshopLine } from './sentenceWorkshop';

/** Original adult-supported oral practice; tile choices do not measure speech or reading. */
export const sentenceCompare: WorkshopLesson = data;
export function sentenceCompareLines(): WorkshopLine[] {
  return [sentenceCompare.model.narration,
    ...[sentenceCompare.practice, ...sentenceCompare.fresh].flatMap(task => [
      task.prompt, task.hint, task.explanation,
      ...(task.followUp ? [task.followUp.prompt, ...task.followUp.choices.map(choice => choice.feedback)] : []),
    ]), sentenceCompare.conversation].map(line => ({ ...line }));
}
