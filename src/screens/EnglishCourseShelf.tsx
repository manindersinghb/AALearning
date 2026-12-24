import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { View } from 'react-native';
import { activities } from '../data/content';
import { chaptersForEnglishCourse } from '../data/englishCourse';
import { masteryMinimumAge } from '../data/mastery';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { LevelOneTeacher } from '../ui/LevelOneTeacher';
import { LevelTwoTeacher } from '../ui/LevelTwoTeacher';
import { LevelThreeTeacher } from '../ui/LevelThreeTeacher';
import { ModalShell } from '../ui/ModalShell';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors } from '../ui/theme';
import { MasteryLevels } from './MasteryLevels';
import { workshopById } from '../data/sentenceWorkshop';
import { SentenceWorkshop } from './SentenceWorkshop';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { ReadingPilot } from './ReadingPilot';
import type { ReadingKind } from '../data/readingPilot';
import { readingLessonFor } from '../data/readingLessons';
import { ConversationPractice } from './ConversationPractice';
import { conversationLessonFor } from '../data/conversationLessons';
import { StoryStudio } from './StoryStudio';
import { storyStudio } from '../data/storyStudio';

export type EnglishCourseHandle = { openStart: () => void };
export const EnglishCourseShelf = forwardRef<EnglishCourseHandle, { openActivity: (id: string) => void }>(function EnglishCourseShelf({ openActivity }, ref) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const profile = state.profiles.find(item => item.id === state.activeProfileId);
  const chapters = profile?.englishCourse ? chaptersForEnglishCourse(profile.englishCourse) : [];
  const [selected, setSelected] = useState<string | null>(null);
  const [showGrammar, setShowGrammar] = useState(false);
  const [workshopId, setWorkshopId] = useState<string | null>(null);
  const [readingKind, setReadingKind] = useState<ReadingKind | null>(null);
  const [conversationOpen, setConversationOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [returningToChoices, setReturningToChoices] = useState(false);
  useEffect(() => { setSelected(null); setShowGrammar(false); setWorkshopId(null); setReadingKind(null); setConversationOpen(false); setStoryOpen(false); setReturningToChoices(false); }, [profile?.id, profile?.englishCourse]);
  const keyFor = (chapter: typeof chapters[number]) => chapter.goalId + ':' + chapter.id;
  const chapter = chapters.find(item => keyFor(item) === selected);
  const workshop = workshopId ? workshopById(workshopId) : undefined;
  const conversation = chapter?.conversationLessonId ? conversationLessonFor(chapter.conversationLessonId) : undefined;
  const openChapter = (key: string) => { audio.stop(); setWorkshopId(null); setReadingKind(null); setConversationOpen(false); setStoryOpen(false); setReturningToChoices(false); setSelected(key); };
  useImperativeHandle(ref, () => ({ openStart() { if (chapters[0]) openChapter(keyFor(chapters[0])); } }));
  if (!profile || !chapters.length) return null;

  return <View style={{ gap: 15 }}>
    <Tag icon="book">CHOSEN WITH YOUR GROWN-UP</Tag>
    <Heading style={{ fontSize: 25 }}>Your English course</Heading>
    <Label style={{ lineHeight: 22 }}>Your grown-up chose where to begin. Try a chapter, make an idea your own, and return whenever you like.</Label>
    {chapters.map(item => <View key={keyFor(item)} style={{ backgroundColor: colors.blue, padding: 18, borderRadius: 18, gap: 9 }}>
      <Label style={{ fontSize: 12 }}>{item.goalTitle}</Label>
      <Heading style={{ fontSize: 21 }}>{item.title}</Heading>
      <Label style={{ lineHeight: 22 }}>{item.objective}</Label>
      <Button secondary onPress={() => openChapter(keyFor(item))}>{`Open chapter: ${item.title}`}</Button>
    </View>)}
    {profile.age >= masteryMinimumAge && <>
      <Button secondary onPress={() => setShowGrammar(!showGrammar)}>{showGrammar ? 'Hide other grammar practice' : 'Other reading & grammar practice'}</Button>
      {showGrammar && <MasteryLevels key={profile.id} openActivity={openActivity} />}
    </>}
    {chapter && <ModalShell visible onClose={() => setSelected(null)} title={chapter.title} subtitle={chapter.goalTitle}>
      {storyOpen ? <StoryStudio key={`${profile.id}:${profile.guideId}:story:${profile.englishCourse?.workshopMode}`} guideId={profile.guideId} mode={profile.englishCourse?.workshopMode ?? 'supported'} onBack={() => { setReturningToChoices(true); setStoryOpen(false); }} /> : conversationOpen ? <ConversationPractice key={`${profile.id}:${profile.guideId}:conversation:${chapter.conversationLessonId}:${profile.englishCourse?.workshopMode}`} lessonId={chapter.conversationLessonId} guideId={profile.guideId} mode={profile.englishCourse?.workshopMode ?? 'supported'} onBack={() => { setReturningToChoices(true); setConversationOpen(false); }} /> : readingKind ? <ReadingPilot key={`${profile.id}:${profile.guideId}:${readingKind}`} kind={readingKind} guideId={profile.guideId} onBack={() => { setReturningToChoices(true); setReadingKind(null); }} /> : workshop ? <SentenceWorkshop key={`${profile.id}:${profile.guideId}:${workshop.id}:${profile.englishCourse?.workshopMode}`} lesson={workshop} guideId={profile.guideId} mode={profile.englishCourse?.workshopMode ?? 'supported'} onBack={() => { setReturningToChoices(true); setWorkshopId(null); }} /> : <>
      <Label style={{ lineHeight: 23 }}>{chapter.objective}</Label>
      <Label style={{ lineHeight: 23 }}>{chapter.example}</Label>
      {chapter.storyLessonId && <View style={{ gap: 10 }}>
        <LearningCheckHeading announcement="Choose story practice" autoFocus={returningToChoices}>
          <Heading style={{ fontSize: 21 }}>Story ideas</Heading>
          <Label>Put events in order, explain a clue and try a new idea together.</Label>
        </LearningCheckHeading>
        <Button onPress={() => { audio.stop(); setStoryOpen(true); }}>{`Start story: ${storyStudio.title}`}</Button>
      </View>}
      {conversation && <View style={{ gap: 10 }}>
        <LearningCheckHeading announcement="Choose conversation practice" autoFocus={returningToChoices}>
          <Heading style={{ fontSize: 21 }}>Conversation practice</Heading>
          <Label>{conversation.objective}</Label>
        </LearningCheckHeading>
        <Button onPress={() => { audio.stop(); setConversationOpen(true); }}>{`Start conversation: ${conversation.title}`}</Button>
      </View>}
      {chapter.readingLessonId && <View style={{ gap: 10 }}>
        <LearningCheckHeading announcement="Choose reading practice" autoFocus={returningToChoices}>
          <Heading style={{ fontSize: 21 }}>Reading together</Heading>
          <Label>Explore letters, build words and read with your grown-up.</Label>
        </LearningCheckHeading>
        <Button onPress={() => { audio.stop(); setReadingKind(chapter.readingLessonId!); }}>{`Start reading: ${readingLessonFor(chapter.readingLessonId).lesson.title}`}</Button>
      </View>}
      {!!chapter.workshopLessonIds?.length && <View style={{ gap: 10 }}>
        <LearningCheckHeading announcement="Choose a Sentence Workshop" autoFocus={returningToChoices}>
        <Heading style={{ fontSize: 21 }}>Sentence Workshop</Heading>
        <Label>Build, change and explain an idea with your guide.</Label>
        </LearningCheckHeading>
        {chapter.workshopLessonIds.map(id => {
          const lesson = workshopById(id);
          return lesson && <Button key={id} onPress={() => { audio.stop(); setWorkshopId(id); }}>{`Start workshop: ${lesson.title}`}</Button>;
        })}
      </View>}
      {chapter.teacherLevel === 1 ? <LevelOneTeacher guideId={profile.guideId} reducedMotion={state.settings.reducedMotion} />
        : chapter.teacherLevel === 2 ? <LevelTwoTeacher guideId={profile.guideId} reducedMotion={state.settings.reducedMotion} />
        : chapter.teacherLevel === 3 ? <LevelThreeTeacher guideId={profile.guideId} /> : null}
      {chapter.lessonIds.map(id => {
        const activity = activities.find(item => item.id === id);
        return activity && <Button key={id} secondary onPress={() => { setSelected(null); openActivity(id); }}>{`Try lesson: ${activity.title}`}</Button>;
      })}
      <Label style={{ lineHeight: 22 }}>Explore the examples together. Your grown-up can help you try the idea with new words.</Label>
      </>}
    </ModalShell>}
  </View>;
});
