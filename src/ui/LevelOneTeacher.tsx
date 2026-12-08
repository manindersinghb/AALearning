import React from 'react';
import type { GuideId } from '../data/model';
import lesson from '../data/teacherLesson.json';
import { GuidedWordTeacher } from './GuidedWordTeacher';

export function LevelOneTeacher(props: { guideId?: GuideId; reducedMotion: boolean }) {
  return <GuidedWordTeacher key={lesson.id} lesson={lesson} passageLabel="sentence" {...props} />;
}
