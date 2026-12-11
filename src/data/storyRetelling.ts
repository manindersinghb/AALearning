import data from './storyRetelling.json';

export type RetellingCardId = 'bench' | 'ask' | 'help';
export type RetellingCheck = 'incomplete' | 'first' | 'next' | 'complete';
export type RetellingLine = { readonly cue: `retell:${string}`; readonly text: string };
export type RetellingCard = RetellingLine & {
  readonly id: RetellingCardId;
  readonly picture: RetellingCardId;
  readonly title: string;
  readonly description: string;
};
export type RetellingWhyChoice = RetellingLine & {
  readonly id: 'ball' | 'cup';
  readonly picture: RetellingCardId;
  readonly description: string;
  readonly correct: boolean;
  readonly feedback: RetellingLine;
};
type RetellingLesson = {
  readonly id: string;
  readonly minimumAge: number;
  readonly title: string;
  readonly displayOrder: readonly RetellingCardId[];
  readonly sequence: readonly RetellingCardId[];
  readonly intro: RetellingLine;
  readonly prompts: readonly (RetellingLine & { readonly label: 'First' | 'Next' | 'Last' })[];
  readonly cards: readonly RetellingCard[];
  readonly hints: readonly RetellingLine[];
  readonly ready: RetellingLine;
  readonly finish: RetellingLine;
  readonly why: {
    readonly question: RetellingLine;
    readonly choices: readonly RetellingWhyChoice[];
  };
};

export const storyRetelling = data as unknown as RetellingLesson;

const isCardId = (id: string): id is RetellingCardId => storyRetelling.cards.some(card => card.id === id);

export function retellingCardFor(id: RetellingCardId): RetellingCard {
  const card = storyRetelling.cards.find(item => item.id === id);
  if (!card) throw new Error('Unknown retelling card: ' + id);
  return card;
}

/** Choosing a picture edits local practice only; a completed list waits for Check. */
export function chooseRetellingCard(selected: readonly RetellingCardId[], id: string): RetellingCardId[] {
  if (!isCardId(id) || selected.includes(id) || selected.length >= storyRetelling.sequence.length) return [...selected];
  return [...selected, id];
}

export function checkRetellingOrder(selected: readonly RetellingCardId[]): RetellingCheck {
  if (selected.length !== storyRetelling.sequence.length || new Set(selected).size !== selected.length || !selected.every(isCardId)) return 'incomplete';
  if (selected.every((id, index) => id === storyRetelling.sequence[index])) return 'complete';
  return selected[0] !== storyRetelling.sequence[0] ? 'first' : 'next';
}
