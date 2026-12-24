import { conversationRepair, conversationRepairLines } from '../src/data/conversationRepair';
import { conversationSentence, conversationFits, type ConversationLine } from '../src/data/conversationPractice';

const scenarios = [conversationRepair.guided, ...conversationRepair.fresh];
const truths = {
  'green-box': {
    noun: 'box', alternatives: 'green and yellow boxes', correct: 'the green box', other: 'the yellow box',
    ambiguous: 'Put the card in a box.', action1: 'put the card in the green box.', action2: 'put the box on the mat.',
  },
  'small-folder': {
    noun: 'folder', alternatives: 'small and large folders', correct: 'the small folder', other: 'the large folder',
    ambiguous: 'Put the picture in a folder.', action1: 'put the picture in the small folder.', action2: 'put the folder beside the book.',
  },
  'striped-tray': {
    noun: 'tray', alternatives: 'striped and plain trays', correct: 'the striped tray', other: 'the plain tray',
    ambiguous: 'Put the paper star on a tray.', action1: 'put the paper star on the striped tray.', action2: 'put the tray beside the picture.',
  },
};
const isSceneId = (id: string): id is keyof typeof truths => id in truths;
const expectedReplies = (truth: typeof truths[keyof typeof truths]) => [
  [`Which ${truth.noun} should I use?`, `Do you mean ${truth.correct} or ${truth.other}?`],
  ['First, I will', "First, I'll"].flatMap(first => ['Then I will', "Then I'll"].map(then => `${first} ${truth.action1} ${then} ${truth.action2}`)),
  [`I mean ${truth.correct}, not ${truth.other}.`, `I meant ${truth.correct}, not ${truth.other}.`],
];

test('the envelope model and three paper-play scenes use check, plan and repair as separate turns', () => {
  expect(conversationRepair.id).toBe('check-plan-repair');
  expect(conversationRepair.model.turns.map(turn => turn.role)).toEqual(['check', 'plan', 'repair']);
  expect(conversationRepair.model.turns.map(turn => turn.id)).toEqual(['model-envelope-check', 'model-envelope-plan', 'model-envelope-repair']);
  expect(scenarios.map(scene => scene.id)).toEqual(['green-box', 'small-folder', 'striped-tray']);
  const ids = conversationRepair.model.turns.map(turn => turn.id);
  for (const scene of scenarios) {
    expect(scene.turns.map(turn => turn.role)).toEqual(['check', 'plan', 'repair']);
    expect(scene.turns.map(turn => turn.id)).toEqual(['check', 'plan', 'repair'].map(role => `${scene.id}-${role}`));
    ids.push(...scene.turns.map(turn => turn.id));
    expect(scene.context.text).toMatch(/^Pretend/);
    expect(scene.context.text).toContain('paper pieces');
  }
  expect(new Set(ids).size).toBe(12);
});

test('the model asks before its missing envelope detail is supplied and repairs the same blue-versus-red message', () => {
  const model = conversationRepair.model;
  expect(model.context).toContain('red and blue envelopes');
  expect(model.context).toContain('Put the paper heart in an envelope. Then put the envelope beside the card.');
  expect(model.context).toContain('not been named yet');
  expect(model.context).not.toContain('Use the blue envelope');
  expect(model.turns[0]!.response.text).toBe('Which envelope do you mean?');
  expect(model.turns[0]!.prompt.text).not.toContain('blue envelope');
  expect(model.turns[1]!.prompt.text).toContain("answers, 'Use the blue envelope.'");
  expect(model.turns[1]!.response.text).toBe('First, I will put the paper heart in the blue envelope. Then I will put the envelope beside the card.');
  expect(model.turns[2]!.prompt.text).toContain('partner thinks you meant the red envelope');
  expect(model.turns[2]!.response.text).toBe('I meant the blue envelope, not the red one.');
});

test('each scene leaves the object unspecified, supplies the answer before planning and explicitly names the later misunderstanding', () => {
  for (const scene of scenarios) {
    if (!isSceneId(scene.id)) throw new Error('Unreviewed repair scene.');
    const truth = truths[scene.id];
    const [check, plan, repair] = scene.turns;
    expect(scene.context.text).toContain(truth.alternatives);
    expect(scene.context.text).toContain(truth.ambiguous);
    expect(scene.context.text).toContain('not been named yet');
    expect(scene.context.text).not.toContain(`Use ${truth.correct}`);
    expect(check!.prompt.text).toContain(`not which ${truth.noun} to use`);
    expect(check!.prompt.text).not.toContain(truth.correct);
    expect(plan!.prompt.text).toContain(`answers, 'Use ${truth.correct}.'`);
    expect(plan!.prompt.text).toContain('both steps');
    expect(plan!.prompt.text).toContain('then');
    expect(repair!.prompt.text).toContain(`partner thinks you meant ${truth.other}`);
    expect(repair!.prompt.text).toContain(`You mean ${truth.correct}.`);
  }
});

test('all twenty-four accepted replies preserve independent scene truths, useful questions and every supported contraction or repair tense', () => {
  for (const scene of scenarios) {
    if (!isSceneId(scene.id)) throw new Error('Unreviewed repair scene.');
    const truth = truths[scene.id];
    expect(scene.turns.map(turn => turn.acceptedOrders.map(order => conversationSentence(turn, order)))).toEqual(expectedReplies(truth));
    expect(scene.turns.map(turn => turn.acceptedOrders.length)).toEqual([2, 4, 2]);
    for (const turn of scene.turns) {
      const replies = turn.acceptedOrders.map(order => conversationSentence(turn, order));
      expect(new Set(replies).size).toBe(replies.length);
      for (const reply of replies) expect(reply).not.toMatch(/\.\.|\?\?|\s+[.?,]/);
    }
    for (const role of ['check', 'plan', 'repair']) {
      const turn = scene.turns.find(item => item.role === role)!;
      const support = `${turn.hint.text} ${turn.explanation.text}`;
      expect(support).toContain(truth.correct.replace(/^the /, ''));
      if (role === 'check' || role === 'repair') expect(support).toContain(truth.other.replace(/^the /, ''));
    }
    expect(scene.turns[1]!.explanation.text).toContain('Another order can be grammatical but would change this plan');
    expect(scene.turns[2]!.explanation.text).toContain('Both I mean and I meant');
  }
});

test('checks reject reversed plans and contrast, missing not, omissions, duplicate picks and unrelated cards without mutating an order', () => {
  for (const scene of scenarios) {
    for (const turn of scene.turns) {
      const ids = turn.tiles.map(tile => tile.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(turn.tiles.map(tile => tile.text)).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(6);
      expect(ids.length).toBeLessThanOrEqual(7);
      const used = new Set(turn.acceptedOrders.flat());
      const extra = ids.find(id => !used.has(id));
      expect(extra).toBeDefined();
      expect(conversationFits(turn, [])).toBe(false);
      for (const order of turn.acceptedOrders) {
        expect(new Set(order).size).toBe(order.length);
        expect(order.every(id => ids.includes(id))).toBe(true);
        const before = [...order];
        expect(conversationFits(turn, order)).toBe(true);
        expect(conversationFits(turn, order.slice(0, -1))).toBe(false);
        expect(conversationFits(turn, [...order, extra!])).toBe(false);
        expect(conversationFits(turn, [...order, order[0]!])).toBe(false);
        expect(conversationFits(turn, ['unreviewed', ...order.slice(1)])).toBe(false);
        expect(order).toEqual(before);
      }
    }
    const plan = scene.turns[1]!;
    for (const order of plan.acceptedOrders) {
      expect(order).toHaveLength(4);
      expect(conversationFits(plan, [order[0]!, order[3]!, order[2]!, order[1]!])).toBe(false);
    }
    const repair = scene.turns[2]!;
    for (const order of repair.acceptedOrders) {
      expect(order).toHaveLength(4);
      expect(conversationFits(repair, [order[0]!, order[3]!, order[2]!, order[1]!])).toBe(false);
      expect(conversationFits(repair, [order[0]!, order[1]!, order[3]!])).toBe(false);
    }
  }
});

test('the thirty-eight unique ordinary-text cue records have no orphan or hidden phoneme input and callers receive copies', () => {
  const lines = conversationRepairLines();
  expect(lines).toHaveLength(38);
  expect(new Set(lines.map(line => line.cue)).size).toBe(38);
  for (const line of lines) {
    expect(line.cue).toMatch(/^talk2:[a-z0-9:-]+$/);
    expect(line.text.trim()).not.toBe('');
    expect(line.text).not.toMatch(/<\/?(?:speak|phoneme)|[ɑɡʌə]/);
  }
  const findLines = (value: unknown): ConversationLine[] => {
    if (Array.isArray(value)) return value.flatMap(findLines);
    if (!value || typeof value !== 'object') return [];
    if ('cue' in value && 'text' in value) return [value as ConversationLine];
    return Object.values(value).flatMap(findLines);
  };
  expect(findLines(conversationRepair)).toEqual(lines);
  const original = conversationRepair.intro.text;
  lines[0]!.text = 'A consumer changed its own copy.';
  lines.pop();
  expect(conversationRepair.intro.text).toBe(original);
  expect(conversationRepairLines()).toHaveLength(38);
  expect(conversationRepairLines()[0]!.text).toBe(original);
});

test('fresh folder and tray replies apply the same roles without repeating the model or guided complete replies', () => {
  const earlier = JSON.stringify({ model: conversationRepair.model, guided: conversationRepair.guided });
  for (const scene of conversationRepair.fresh) {
    if (!isSceneId(scene.id)) throw new Error('Unreviewed repair scene.');
    for (const reply of expectedReplies(truths[scene.id]).flat()) expect(earlier).not.toContain(reply);
  }
  const modelReplies = conversationRepair.model.turns.map(turn => turn.response.text);
  const childReplies = scenarios.flatMap(scene => scene.turns.flatMap(turn => turn.acceptedOrders.map(order => conversationSentence(turn, order))));
  for (const reply of modelReplies) expect(childReplies).not.toContain(reply);
  expect(conversationRepair.fresh[0]!.context.text).toContain('folders');
  expect(conversationRepair.fresh[1]!.context.text).toContain('trays');
});

test('coaching supports voluntary oral language, safe clarification and dialect differences without decoding or speech claims', () => {
  const coach = conversationRepair.coachText;
  expect(coach).toContain('adult-supported oral-language and sentence practice');
  expect(coach).toContain('not a controlled decoding text or a speech test');
  expect(coach).toContain('Read the scene and phrase cards together');
  expect(coach).toContain('no real climbing, shelf-reaching, tool or vehicle handling');
  expect(coach).toContain('ask to stop or get help');
  expect(coach).toContain('repeat can help unclear hearing');
  expect(coach).toContain('First and Then mark the requested order, not the only grammatical English');
  expect(coach).toContain('repair does not mean a bad child or a compulsory apology');
  expect(coach).toContain('I mean and I meant can both');
  expect(coach).toContain('Please is optional, not a test of kindness');
  expect(coach).toContain('do not establish that the child spoke, understood independently');
  expect(coach).toContain('no speech recognition or pronunciation score');
  expect(coach).toContain('respect home-accent and dialect differences');
  expect(conversationRepair.intro.text).toContain('written choice');
  expect(conversationRepair.ending.text).toContain('listen to your own words');
  expect(conversationRepair.ending.text).toContain('keep using the cards');
  expect(conversationRepairLines().map(line => line.text).join(' ')).not.toMatch(/I heard|you said|your pronunciation|fluent speaker|speech score|you spoke/i);
});
