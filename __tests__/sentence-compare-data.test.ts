import pilot from '../src/data/sentenceWorkshop.json';
import reading from '../src/data/readingShortU.json';
import { builtSentence, sentenceFits, type WorkshopTask } from '../src/data/sentenceWorkshop';
import { sentenceCompare, sentenceCompareLines } from '../src/data/sentenceCompare';

const tasks = () => [sentenceCompare.practice, ...sentenceCompare.fresh];
const target = (task: WorkshopTask) => builtSentence(task, task.acceptedOrders[0]!);
const replace = (order: string[], before: string, after: string) => order.map(id => id === before ? after : id);

test('comparison practice exports twenty bounded ordinary-text references without exposing mutable line objects', () => {
  expect(sentenceCompare.id).toBe('compare-and-choose');
  expect(sentenceCompare.title).toBe('Compare and choose');
  expect(sentenceCompare.fresh).toHaveLength(2);
  const lines = sentenceCompareLines();
  expect(lines).toHaveLength(20);
  expect(new Set(lines.map(line => line.cue)).size).toBe(20);
  expect(new Set(lines.map(line => line.text)).size).toBe(20);
  expect(lines.every(line => /^compare:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(line.cue))).toBe(true);
  expect(lines.every(line => line.text.split(/\s+/).length >= 15 && line.text.split(/\s+/).length <= 45)).toBe(true);
  expect(lines.map(line => line.text).join(' ')).not.toMatch(/I heard|I can hear|you spoke|pronunciation score|fluency score|independently|perfectly|always better|always easier|always best|<\/?|\/[a-z]+\//i);
  expect(lines).toEqual([sentenceCompare.model.narration,
    ...tasks().flatMap(task => [task.prompt, task.hint, task.explanation,
      task.followUp!.prompt, ...task.followUp!.choices.map(choice => choice.feedback)]), sentenceCompare.conversation]);
  const before = sentenceCompareLines();
  lines[0]!.text = 'A caller changed its own line.';
  lines.pop();
  expect(sentenceCompareLines()).toEqual(before);
});

test('the model compares two stated lengths and gives the reason for this particular ribbon choice', () => {
  expect(sentenceCompare.model.sentence).toBe('Leo picks the longer ribbon because it reaches around the box.');
  const model = sentenceCompare.model.narration.text;
  expect(model).toContain('The red ribbon reaches around the box.');
  expect(model).toContain('The blue ribbon stops halfway.');
  expect(model).toContain('The red ribbon is longer.');
  expect(model).toContain(sentenceCompare.model.sentence);
  expect(model).toContain('Longer compares lengths, and because gives his reason.');
  expect(tasks().map(target)).not.toContain(sentenceCompare.model.sentence);
});

test('the guided bag construction uses closure as its stated reason and keeps it tied to the larger bag', () => {
  const task = sentenceCompare.practice;
  expect(task.id).toBe('larger-bag');
  expect(task.prompt.text).toContain('Nia is packing a book.');
  expect(task.prompt.text).toContain('The small bag cannot close with the book inside, but the large bag can.');
  expect(target(task)).toBe('Nia picks the larger bag because it closes.');
  expect(task.explanation.text).toContain('It refers to the larger bag.');
  expect(task.explanation.text).toContain('Because joins her choice to the stated reason');
  expect(sentenceFits(task, replace(task.acceptedOrders[0]!, 'larger', 'smaller'))).toBe(false);
  expect(sentenceFits(task, replace(task.acceptedOrders[0]!, 'closes', 'close'))).toBe(false);
  const follow = task.followUp!;
  expect(follow.prompt.text).toContain('Which reason does the scene give?');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['It closes with the book inside.', true], ['It keeps the book dry.', false],
  ]);
  expect(follow.choices[0]!.feedback.text).toContain('nothing here tells us whether it keeps a book dry');
  expect(follow.choices[1]!.feedback.text).toContain('The scene does not say whether the bag keeps a book dry.');
});

test('the shelf construction accepts either identical the tile without accepting an unstated position or a reused tile', () => {
  const task = sentenceCompare.fresh[0]!;
  expect(task.id).toBe('shorter-box');
  expect(task.prompt.text).toContain('Ava needs a box under the shelf.');
  expect(task.prompt.text).toContain('The taller box cannot fit there, but the shorter box can.');
  expect(task.prompt.text).toContain('She puts the box that fits there.');
  expect(task.prompt.text).not.toContain('Ava puts the shorter box under the shelf.');
  expect(target(task)).toBe('Ava puts the shorter box under the shelf.');
  expect(task.tiles.filter(tile => tile.text === 'the').map(tile => tile.id).sort()).toEqual(['the-box', 'the-shelf']);
  expect(task.acceptedOrders).toHaveLength(2);
  expect(task.acceptedOrders.map(order => builtSentence(task, order))).toEqual([target(task), target(task)]);
  for (const order of task.acceptedOrders) {
    expect(sentenceFits(task, order)).toBe(true);
    expect(sentenceFits(task, replace(order, 'shorter', 'taller'))).toBe(false);
    expect(sentenceFits(task, replace(order, 'under', 'over'))).toBe(false);
    expect(sentenceFits(task, replace(order, 'the-box', 'the-shelf'))).toBe(false);
  }
});

test('the box follow-up changes the goal and provides the new capacity fact instead of rewarding the previous answer', () => {
  const follow = sentenceCompare.fresh[0]!.followUp!;
  expect(follow.prompt.text).toContain('Now Ava needs more space inside a box.');
  expect(follow.prompt.text).toContain('The taller box holds more than the shorter box.');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['The shorter box, because it was the answer before.', false],
    ['The taller box, because it holds more.', true],
  ]);
  expect(follow.choices[0]!.feedback.text).toContain('Now you need more space inside.');
  expect(follow.choices[1]!.feedback.text).toContain('A different goal can change which detail helps you choose.');
});

test('the bag pair uses a grounded comparison and its singular follow-up changes the matching verb', () => {
  const task = sentenceCompare.fresh[1]!;
  expect(task.id).toBe('lighter-bags');
  expect(task.prompt.text).toContain('Two blue bags and two gray bags hold the same supplies.');
  expect(task.prompt.text).toContain('The blue pair feels lighter than the gray pair to Jo.');
  expect(task.prompt.text).toContain('Jo finds the blue pair easier to carry.');
  expect(target(task)).toBe('These lighter bags are easier to carry.');
  expect(sentenceFits(task, replace(task.acceptedOrders[0]!, 'lighter', 'heavier'))).toBe(false);
  expect(sentenceFits(task, replace(task.acceptedOrders[0]!, 'are', 'is'))).toBe(false);
  const follow = task.followUp!;
  expect(follow.prompt.text).toContain('one blue bag with one gray bag');
  expect(follow.prompt.text).toContain('Jo finds the blue bag lighter and easier to carry.');
  expect(follow.choices.map(choice => [choice.text, choice.correct])).toEqual([
    ['This lighter bag is easier to carry.', true], ['This lighter bag are easier to carry.', false],
  ]);
  expect(follow.choices[0]!.feedback.text).toContain('use this, bag and is together');
  expect(follow.choices[1]!.feedback.text).toContain('uses is with this one bag');
});

test('all three tasks require complete shuffled constructions and a distinct meaning follow-up', () => {
  expect(tasks().map(task => task.id)).toEqual(['larger-bag', 'shorter-box', 'lighter-bags']);
  expect(tasks().map(task => task.kind)).toEqual(['expand', 'expand', 'repair']);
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
      expect(extras).toHaveLength(2);
      for (const extra of extras) {
        expect(sentenceFits(task, [...order.slice(0, -1), extra.id, 'period'])).toBe(false);
      }
    }
  }
});

test('the adult-supported conversation invites reasons and a new goal without turning comparison into a lifting task or reading test', () => {
  expect(sentenceCompare.objective).toContain('give a reason that fits the goal');
  expect(sentenceCompare.conversation.text).toContain('With your grown-up');
  expect(sentenceCompare.conversation.text).toContain('two empty boxes without lifting them');
  expect(sentenceCompare.conversation.text).toContain('a pretend task and say why');
  expect(sentenceCompare.conversation.text).toContain('Change the goal');
  expect(sentenceCompare.conversation.text).toContain('take turns');
  expect(sentenceCompare).not.toHaveProperty('graphemes');
  expect(sentenceCompare).not.toHaveProperty('score');
  expect(pilot.lessons.map(lesson => lesson.id)).toEqual(['who-does-what', 'useful-detail', 'ask-and-explain']);
  expect(reading.graphemes.map(item => item.letter)).toEqual(['u', 'f', 'l']);
});
