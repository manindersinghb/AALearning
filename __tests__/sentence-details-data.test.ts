import pilot from '../src/data/sentenceWorkshop.json';
import reading from '../src/data/readingNext.json';
import { builtSentence, sentenceFits, type WorkshopTask } from '../src/data/sentenceWorkshop';
import { sentenceDetails, sentenceDetailsLines } from '../src/data/sentenceDetails';

const tasks = () => [sentenceDetails.practice, ...sentenceDetails.fresh];
const target = (task: WorkshopTask) => builtSentence(task, task.acceptedOrders[0]!);
const replace = (order: string[], before: string, after: string) => order.map(id => id === before ? after : id);

test('the new description lesson has twenty complete, ordinary-text references with isolated line snapshots', () => {
  expect(sentenceDetails.id).toBe('describe-clearly');
  expect(sentenceDetails.title).toBe('Describe it clearly');
  expect(sentenceDetails.fresh).toHaveLength(2);
  const lines = sentenceDetailsLines();
  expect(lines).toHaveLength(20);
  expect(new Set(lines.map(line => line.cue)).size).toBe(20);
  expect(new Set(lines.map(line => line.text)).size).toBe(20);
  expect(lines.every(line => /^details:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(line.cue))).toBe(true);
  expect(lines.every(line => line.text.split(/\s+/).length >= 15 && line.text.split(/\s+/).length <= 45)).toBe(true);
  expect(lines.map(line => line.text).join(' ')).not.toMatch(/I heard|I can hear|you spoke|pronunciation score|fluency score|independently|perfectly|<\/?|\/[a-z]+\//i);
  expect(lines).toEqual([sentenceDetails.model.narration,
    ...tasks().flatMap(task => [task.prompt, task.hint, task.explanation,
      task.followUp!.prompt, ...task.followUp!.choices.map(choice => choice.feedback)]), sentenceDetails.conversation]);
  const before = sentenceDetailsLines();
  lines[0]!.text = 'A caller changed its own line.';
  lines.pop();
  expect(sentenceDetailsLines()).toEqual(before);
});

test('the modeled description identifies a cup and its destination using supported details', () => {
  expect(sentenceDetails.model.sentence).toBe('Rae puts the blue cup beside the jug.');
  const model = sentenceDetails.model.narration.text;
  expect(model).toContain('A green cup and a blue cup sit on a tray.');
  expect(model).toContain(sentenceDetails.model.sentence);
  expect(model).toContain('Blue tells which cup');
  expect(model).toContain('beside the jug tells where');
  expect(tasks().map(target)).not.toContain(sentenceDetails.model.sentence);
});

test('guided construction accepts either identical printed the tile while keeping color and place precise', () => {
  const task = sentenceDetails.practice;
  expect(task.id).toBe('yellow-book');
  expect(task.prompt.text).toContain('a yellow book from a basket');
  expect(task.prompt.text).toContain('puts it on the shelf');
  expect(task.prompt.text).toContain('A blue book stays in the basket.');
  expect(target(task)).toBe('Owen puts the yellow book on the shelf.');
  expect(task.tiles.filter(tile => tile.text === 'the').map(tile => tile.id).sort()).toEqual(['the-book', 'the-shelf']);
  expect(task.acceptedOrders).toHaveLength(2);
  expect(task.acceptedOrders.map(order => builtSentence(task, order))).toEqual([target(task), target(task)]);
  for (const order of task.acceptedOrders) {
    expect(sentenceFits(task, order)).toBe(true);
    expect(sentenceFits(task, replace(order, 'yellow', 'blue'))).toBe(false);
    expect(sentenceFits(task, replace(order, 'on', 'under'))).toBe(false);
    expect(sentenceFits(task, replace(order, 'the-book', 'the-shelf'))).toBe(false);
  }
  const follow = task.followUp!;
  expect(follow.prompt.text).toContain('where he puts it');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['on the shelf', true], ['the yellow book', false],
  ]);
  expect(follow.choices[1]!.feedback.text).toContain('identifies the object');
});

test('the mug scene changes the number and verb together, without moving the objects', () => {
  const task = sentenceDetails.fresh[0]!;
  expect(task.id).toBe('striped-mugs');
  expect(task.prompt.text).toContain('Two striped mugs rest on a tray beside some plates.');
  expect(target(task)).toBe('The two striped mugs are on the tray.');
  expect(sentenceFits(task, replace(task.acceptedOrders[0]!, 'are', 'is'))).toBe(false);
  const follow = task.followUp!;
  expect(follow.prompt.text).toContain('one mug is taken away');
  expect(follow.prompt.text).toContain('Only one striped mug remains on the tray.');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['The striped mug are on the tray.', false], ['The striped mug is on the tray.', true],
  ]);
  expect(follow.choices[1]!.feedback.text).toContain('Changing the number changes these words together.');
});

test('the scarf task preserves its referent when the useful identifying detail changes', () => {
  const task = sentenceDetails.fresh[1]!;
  expect(task.id).toBe('long-scarf');
  expect(task.prompt.text).toContain('The blue scarf is short, and the red scarf is long.');
  expect(task.prompt.text).toContain('A coat hangs next to the red scarf.');
  expect(task.prompt.text).not.toContain('The long red scarf hangs beside the coat.');
  expect(target(task)).toBe('The long red scarf hangs beside the coat.');
  for (const [word, distractor] of [['long', 'short'], ['hangs', 'hang'], ['beside', 'under']]) {
    expect(sentenceFits(task, replace(task.acceptedOrders[0]!, word!, distractor!))).toBe(false);
  }
  const follow = task.followUp!;
  expect(follow.prompt.text).toContain('cannot see the colors but can compare the scarves\' lengths');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['The long scarf hangs beside the coat.', true], ['The short scarf hangs beside the coat.', false],
  ]);
  expect(follow.choices[1]!.feedback.text).toContain('Short describes the other scarf');
  expect(task.hint.text).toContain('Length comes before color here.');
});

test('each complete task has shuffled, solvable words and rejects every unused word or broken construction', () => {
  expect(tasks().map(task => task.id)).toEqual(['yellow-book', 'striped-mugs', 'long-scarf']);
  expect(tasks().map(task => task.followUp!.choices.findIndex(choice => choice.correct))).toEqual([0, 1, 0]);
  for (const task of tasks()) {
    const ids = task.tiles.map(tile => tile.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(task.followUp!.choices).toHaveLength(2);
    expect(task.followUp!.choices.filter(choice => choice.correct)).toHaveLength(1);
    expect(new Set(task.followUp!.choices.map(choice => choice.id)).size).toBe(2);
    expect(task.hint.text).not.toBe(task.explanation.text);
    for (const order of task.acceptedOrders) {
      expect(new Set(order).size).toBe(order.length);
      expect(order.every(id => ids.includes(id))).toBe(true);
      expect(order).not.toEqual(ids.filter(id => order.includes(id)));
      expect(target(task)).toMatch(/^[A-Z].*\.$/);
      expect(order.at(-1)).toBe('period');
      expect(sentenceFits(task, [])).toBe(false);
      expect(sentenceFits(task, order.slice(0, -1))).toBe(false);
      expect(sentenceFits(task, [...order].reverse())).toBe(false);
      expect(sentenceFits(task, [...order, 'not-an-authored-tile'])).toBe(false);
      const extras = task.tiles.filter(tile => !order.includes(tile.id));
      expect(extras.length).toBeGreaterThan(0);
      for (const extra of extras) {
        expect(sentenceFits(task, [...order.slice(0, -1), extra.id, 'period'])).toBe(false);
      }
    }
  }
});

test('oral description practice keeps the earlier pilot and fourteen-link reading source separate', () => {
  expect(pilot.lessons.map(lesson => lesson.id)).toEqual(['who-does-what', 'useful-detail', 'ask-and-explain']);
  expect(reading.graphemes.map(item => item.letter)).toEqual(['e', 'b', 'h']);
  expect(sentenceDetails.objective).toContain('one thing or more than one');
  expect(sentenceDetails.conversation.text).toContain('Describe it without pointing');
  expect(sentenceDetails.conversation.text).toContain('Swap roles.');
  expect(sentenceDetails.conversation.text).toContain('Try one object, then two');
});
