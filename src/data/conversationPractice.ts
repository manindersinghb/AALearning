import data from './conversationPractice.json';

export type ConversationLine = { cue: string; text: string };
export type ConversationRole = 'ask' | 'clarify' | 'explain' | 'check' | 'plan' | 'repair';
export type ConversationLessonId = 'ask-clarify-explain' | 'check-plan-repair';
export type ConversationModelTurn = { id: string; role: ConversationRole; prompt: ConversationLine; response: ConversationLine };
export type ConversationTurn = {
  id: string; role: ConversationRole; prompt: ConversationLine;
  tiles: { id: string; text: string }[]; acceptedOrders: string[][];
  hint: ConversationLine; explanation: ConversationLine;
};
export type ConversationScenario = { id: string; context: ConversationLine; turns: ConversationTurn[] };
export type ConversationPracticeLesson = {
  id: string; title: string; objective: string; intro: ConversationLine;
  model: { context: string; turns: ConversationModelTurn[] };
  guided: ConversationScenario; fresh: ConversationScenario[];
  ending: ConversationLine; coachText: string;
};

function role(value: string): ConversationRole {
  if (value === 'ask' || value === 'clarify' || value === 'explain') return value;
  throw new Error(`Unsupported conversation role: ${value}`);
}
function scenario(value: typeof data.guided): ConversationScenario {
  return { ...value, turns: value.turns.map(turn => ({ ...turn, role: role(turn.role) })) };
}

// All visible dialogue and narration is authored once in the JSON.
export const conversationPractice: ConversationPracticeLesson = {
  ...data,
  model: { ...data.model, turns: data.model.turns.map(turn => ({ ...turn, role: role(turn.role) })) },
  guided: scenario(data.guided), fresh: data.fresh.map(scenario),
};
export function conversationLines(): ConversationLine[] {
  return [conversationPractice.intro,
    ...conversationPractice.model.turns.flatMap(turn => [turn.prompt, turn.response]),
    ...[conversationPractice.guided, ...conversationPractice.fresh].flatMap(item => [item.context, ...item.turns.flatMap(turn => [turn.prompt, turn.hint, turn.explanation])]),
    conversationPractice.ending].map(line => ({ ...line }));
}
export const conversationSentence = (turn: ConversationTurn, order: readonly string[]) => order.map(id => turn.tiles.find(tile => tile.id === id)?.text ?? '').join(' ').replace(/\s+([.?!,])/g, '$1');
export const conversationFits = (turn: ConversationTurn, order: readonly string[]) => turn.acceptedOrders.some(answer => answer.length === order.length && answer.every((id, index) => id === order[index]));
