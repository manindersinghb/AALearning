import data from './conversationRepair.json';
import type { ConversationLine, ConversationPracticeLesson, ConversationRole, ConversationScenario } from './conversationPractice';

function role(value: string): ConversationRole {
  if (value === 'check' || value === 'plan' || value === 'repair') return value;
  throw new Error(`Unsupported conversation repair role: ${value}`);
}
function scenario(value: typeof data.guided): ConversationScenario {
  return { ...value, turns: value.turns.map(turn => ({ ...turn, role: role(turn.role) })) };
}

// The JSON is the authored source for visible dialogue and narration.
export const conversationRepair: ConversationPracticeLesson = {
  ...data,
  model: { ...data.model, turns: data.model.turns.map(turn => ({ ...turn, role: role(turn.role) })) },
  guided: scenario(data.guided), fresh: data.fresh.map(scenario),
};
export function conversationRepairLines(): ConversationLine[] {
  return [conversationRepair.intro,
    ...conversationRepair.model.turns.flatMap(turn => [turn.prompt, turn.response]),
    ...[conversationRepair.guided, ...conversationRepair.fresh].flatMap(item => [item.context, ...item.turns.flatMap(turn => [turn.prompt, turn.hint, turn.explanation])]),
    conversationRepair.ending].map(line => ({ ...line }));
}
