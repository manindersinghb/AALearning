import React from 'react';
import type { GuideId } from '../data/model';
import lesson from '../data/teacherLevelTwo.json';
import { GuidedWordTeacher } from './GuidedWordTeacher';

export function LevelTwoTeacher(props: { guideId?: GuideId; reducedMotion: boolean }) {
  return <GuidedWordTeacher key={lesson.id} lesson={lesson} passageLabel="story" {...props} />;
}
