import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import { curriculumLessons, learningPaths, type AgeBand } from '../data/curriculum';
import { lessonsForPathTopic, recommendedAgePath, topicsForPath, type PathTopic } from '../data/pathPlacement';
import { progressFor } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors } from '../ui/theme';
import { MasteryLevels } from './MasteryLevels';

const topicLabels = { english: 'Words & wonders', math: 'Patterns & growth', stories: 'Quiet little mysteries' };
export type PathFlowHandle = { explore: () => void };
type Props = { openActivity: (id: string) => void; mobile: boolean; initialTopic?: PathTopic };

export const PathFlow = forwardRef<PathFlowHandle, Props>(function PathFlow({ openActivity, mobile, initialTopic }, ref) {
  const { state, dispatch } = useLearning();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const suggested = recommendedAgePath(profile.age);
  const assigned = learningPaths.find(p => p.id === profile.learningPath);
  const [candidateId, setCandidateId] = useState<AgeBand | undefined>(suggested?.id);
  const [topic, setTopic] = useState<PathTopic | undefined>(initialTopic ?? profile.lastTopic);
  const [levelId, setLevelId] = useState<string>();
  const [prompt, setPrompt] = useState('');
  const lastId = useRef<string | undefined>(undefined);
  const candidate = learningPaths.find(p => p.id === candidateId);
  const topics = assigned ? topicsForPath(curriculumLessons, assigned.id, profile.age) : [];
  const lessons = assigned && topic ? lessonsForPathTopic(curriculumLessons, assigned.id, topic, profile.age) : [];
  const selected = lessons.find(lesson => lesson.id === levelId);
  const explored = progressFor(state, profile.id);

  const chooseTopic = (next: PathTopic) => {
    setTopic(next); setLevelId(undefined); setPrompt('');
    dispatch({ type: 'select-learning-topic', profileId: profile.id, topic: next });
  };

  // Opening a subject tab is an explicit topic choice, too. Do this on entry,
  // not after every save, so later topic-button choices stay in control.
  useEffect(() => {
    if (initialTopic && assigned) dispatch({ type: 'select-learning-topic', profileId: profile.id, topic: initialTopic });
  }, [initialTopic, assigned?.id, profile.id, dispatch]);

  useImperativeHandle(ref, () => ({
    explore() {
      if (!assigned) { setPrompt('Choose a path below, then press Start this path.'); return; }
      const pool = topic ? lessons : topics.flatMap(item => lessonsForPathTopic(curriculumLessons, assigned.id, item, profile.age));
      const eligible = pool.filter(item => item.id !== lastId.current);
      const next = eligible.find(item => !explored.has(item.id)) ?? eligible[0] ?? pool[0];
      if (!next) { setPrompt('Choose a topic below.'); return; }
      lastId.current = next.id;
      chooseTopic(next.subject);
      setLevelId(next.id);
      setPrompt('');
      openActivity(next.id);
    },
  }));

  return <View style={{ gap: 15 }}>
    <Heading style={{ fontSize: 25 }}>{assigned ? 'My learning path' : 'A path for every little mind'}</Heading>
    {!!prompt && <Label accessibilityLiveRegion="polite">{prompt}</Label>}
    {!assigned ? <View style={{ flexDirection: mobile ? 'column' : 'row', gap: 14 }}>
      <View style={{ flex: 1, gap: 8 }}>{learningPaths.map(path =>
        <Button key={path.id} secondary={candidateId !== path.id} onPress={() => { setCandidateId(path.id); setPrompt(''); }}>
          {`${path.title}, ${path.ages}${suggested?.id === path.id ? ' (suggested)' : ''}`}
        </Button>
      )}</View>
      {candidate && <View style={{ flex: 1, backgroundColor: colors.mint, borderRadius: 18, padding: 16, gap: 8 }}>
        <Heading style={{ fontSize: 20 }}>{candidate.title}</Heading>
        <Label>{candidate.description}</Label>
        <Button onPress={() => {
          dispatch({ type: 'select-learning-path', profileId: profile.id, path: candidate.id });
          setTopic(initialTopic); setLevelId(undefined); setPrompt('');
        }}>Start this path</Button>
      </View>}
    </View> : <>
      <Tag icon="headphones">{`Age ${profile.age} · ${assigned.title}`}</Tag>
      <Heading style={{ fontSize: 21 }}>Choose a topic</Heading>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{topics.map(item =>
        <Button key={item} secondary={topic !== item} onPress={() => chooseTopic(item)}>{topicLabels[item]}</Button>
      )}</View>
      {topic === 'english' && <MasteryLevels key={profile.id} openActivity={openActivity} />}
      {topic && lessons.length > 0 && <View style={{ gap: 9 }}>
        <Heading style={{ fontSize: 21 }}>My learning levels</Heading>
        <Label>{topicLabels[topic]}</Label>
        {lessons.map((lesson, index) => <Button key={lesson.id} secondary={levelId !== lesson.id} onPress={() => setLevelId(lesson.id)}>
          {`Level ${index + 1}: ${lesson.skill}${explored.has(lesson.id) ? ' (practised)' : ''}`}
        </Button>)}
        {selected && <View style={{ gap: 8, padding: 16, backgroundColor: selected.color, borderRadius: 18 }}>
          <Heading style={{ fontSize: 20 }}>{selected.title}</Heading>
          <Label>{selected.subtitle}</Label>
          <Button onPress={() => { lastId.current = selected.id; openActivity(selected.id); }}>Start lesson</Button>
        </View>}
      </View>}
    </>}
  </View>;
});

