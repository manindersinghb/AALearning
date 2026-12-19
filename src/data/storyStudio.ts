import data from './storyStudio.json';

export type StoryLine = { cue: string; text: string };
export type StoryRole = 'retell' | 'explain' | 'transfer';
export type StoryTurn = {
  id: string; role: StoryRole; prompt: StoryLine;
  tiles: { id: string; text: string }[]; acceptedOrders: string[][];
  hint: StoryLine; explanation: StoryLine;
};
export type StoryScenario = { id: string; title: string; story: StoryLine; transfer: StoryLine; turns: StoryTurn[] };
export type StoryModelTurn = { id: string; role: StoryRole; prompt: StoryLine; response: StoryLine };
export type StoryStudioLesson = {
  id: string; title: string; objective: string; intro: StoryLine; ending: StoryLine; adultSupport: string;
  model: { id: string; title: string; story: StoryLine; turns: StoryModelTurn[] };
  guided: StoryScenario; fresh: StoryScenario[];
};

function role(value: string): StoryRole {
  if (value === 'retell' || value === 'explain' || value === 'transfer') return value;
  throw new Error(`Unsupported story role: ${value}`);
}
function scenario(value: typeof data.guided): StoryScenario {
  return { ...value, turns: value.turns.map(turn => ({ ...turn, role: role(turn.role) })) };
}

// Authored story, task text and narration share this canonical source.
export const storyStudio: StoryStudioLesson = {
  ...data,
  model: { ...data.model, turns: data.model.turns.map(turn => ({ ...turn, role: role(turn.role) })) },
  guided: scenario(data.guided), fresh: data.fresh.map(scenario),
};
export function storyStudioLines(): StoryLine[] {
  return [storyStudio.intro, storyStudio.model.story,
    ...storyStudio.model.turns.flatMap(turn => [turn.prompt, turn.response]),
    ...[storyStudio.guided, ...storyStudio.fresh].flatMap(item => [item.story, item.transfer, ...item.turns.flatMap(turn => [turn.prompt, turn.hint, turn.explanation])]),
    storyStudio.ending].map(line => ({ ...line }));
}
export const storyReply = (turn: StoryTurn, order: readonly string[]) => {
  if (new Set(order).size !== order.length || order.some(id => !turn.tiles.some(tile => tile.id === id))) return '';
  return order.map(id => turn.tiles.find(tile => tile.id === id)!.text).join(' ').replace(/\s+([.?!,])/g, '$1');
};
export const storyFits = (turn: StoryTurn, order: readonly string[]) => {
  const ids = new Set(turn.tiles.map(tile => tile.id));
  return order.length > 0 && new Set(order).size === order.length && order.every(id => ids.has(id)) &&
    turn.acceptedOrders.some(answer => answer.length === order.length && answer.every((id, index) => id === order[index]));
};
