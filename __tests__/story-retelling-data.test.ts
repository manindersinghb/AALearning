import { tutorStory } from '../src/data/tutorStory';
import {
  checkRetellingOrder, chooseRetellingCard, retellingCardFor, storyRetelling,
  type RetellingCardId, type RetellingCheck,
} from '../src/data/storyRetelling';

test('retelling pictures follow the authored picnic story and start mixed for ages five and up', () => {
  expect(storyRetelling.minimumAge).toBe(5);
  expect(storyRetelling.sequence).toEqual(tutorStory.scenes.map(scene => scene.id));
  expect(new Set(storyRetelling.sequence).size).toBe(3);
  expect([...storyRetelling.displayOrder].sort()).toEqual([...storyRetelling.sequence].sort());
  expect(storyRetelling.displayOrder).not.toEqual(storyRetelling.sequence);
  for (const id of storyRetelling.sequence) {
    const card = retellingCardFor(id);
    expect(card.picture).toBe(id);
    expect(card.title.trim()).not.toBe('');
    expect(card.description.trim()).not.toBe('');
  }
  expect(storyRetelling.prompts.map(prompt => prompt.label)).toEqual(['First', 'Next', 'Last']);
});

test('every retelling prompt, card, hint and ending has its own authored narration cue', () => {
  const lines = [storyRetelling.intro, ...storyRetelling.prompts, ...storyRetelling.cards, ...storyRetelling.hints, storyRetelling.ready, storyRetelling.finish,
    storyRetelling.why.question, ...storyRetelling.why.choices.flatMap(choice => [choice, choice.feedback])];
  expect(lines).toHaveLength(16);
  expect(new Set(lines.map(line => line.cue)).size).toBe(lines.length);
  expect(new Set(lines.map(line => line.text)).size).toBe(lines.length);
  for (const line of lines) {
    expect(line.cue).toMatch(/^retell:[a-z-]+$/);
    expect(line.text.trim()).not.toBe('');
  }
});

test('the why question names one story-supported cause and distinguishes the earlier ball event', () => {
  expect(storyRetelling.why.choices).toHaveLength(2);
  expect(storyRetelling.why.choices.filter(choice => choice.correct).map(choice => choice.id)).toEqual(['cup']);
  expect(storyRetelling.why.choices.find(choice => choice.id === 'cup')).toMatchObject({
    picture: 'help', text: 'Mia dropped her cup.',
  });
  expect(storyRetelling.why.choices.find(choice => choice.id === 'ball')).toMatchObject({
    picture: 'bench', correct: false,
  });
  expect(storyRetelling.why.choices.find(choice => choice.correct)!.feedback.text).toContain('because she dropped her cup');
  expect(storyRetelling.why.choices.find(choice => !choice.correct)!.feedback.text).toContain("Mia's cup");
});

const permutations: { order: RetellingCardId[]; result: RetellingCheck }[] = [
  { order: ['bench', 'ask', 'help'], result: 'complete' },
  { order: ['bench', 'help', 'ask'], result: 'next' },
  { order: ['ask', 'bench', 'help'], result: 'first' },
  { order: ['ask', 'help', 'bench'], result: 'first' },
  { order: ['help', 'bench', 'ask'], result: 'first' },
  { order: ['help', 'ask', 'bench'], result: 'first' },
];

test.each(permutations)('$order checks as $result without changing the chosen order', ({ order, result }) => {
  const before = [...order];
  expect(checkRetellingOrder(order)).toBe(result);
  expect(order).toEqual(before);
});

test('picture choices are bounded and do not duplicate or mutate a previous selection', () => {
  const first = Object.freeze<RetellingCardId[]>(['bench']);
  expect(chooseRetellingCard(first, 'bench')).toEqual(['bench']);
  expect(chooseRetellingCard(first, 'unknown')).toEqual(['bench']);
  const next = chooseRetellingCard(first, 'ask');
  expect(first).toEqual(['bench']);
  expect(next).toEqual(['bench', 'ask']);
  const full = chooseRetellingCard(next, 'help');
  expect(full).toEqual(['bench', 'ask', 'help']);
  expect(chooseRetellingCard(full, 'bench')).toEqual(full);
  expect(chooseRetellingCard(full, 'unknown')).toEqual(full);
});

test('a partial, duplicate, unknown or oversized order cannot complete practice', () => {
  const invalid: readonly RetellingCardId[][] = [
    [], ['bench'], ['bench', 'ask'], ['bench', 'bench', 'help'],
    ['bench', 'ask', 'help', 'help'], ['bench', 'ask', 'unknown'] as RetellingCardId[],
  ];
  for (const order of invalid) expect(checkRetellingOrder(order)).toBe('incomplete');
});
