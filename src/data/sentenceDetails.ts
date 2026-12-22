import data from './sentenceDetails.json';
import type { WorkshopLesson, WorkshopLine } from './sentenceWorkshop';

/** Original oral-language practice; printed choices do not measure speech or decoding. */
export const sentenceDetails: WorkshopLesson = data;
export function sentenceDetailsLines(): WorkshopLine[] {
  return [sentenceDetails.model.narration,
    ...[sentenceDetails.practice, ...sentenceDetails.fresh].flatMap(task => [
      task.prompt, task.hint, task.explanation,
      ...(task.followUp ? [task.followUp.prompt, ...task.followUp.choices.map(choice => choice.feedback)] : []),
    ]), sentenceDetails.conversation].map(line => ({ ...line }));
}
