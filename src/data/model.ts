import { curriculumLessons, knownLessonIds, learningPaths, type AgeBand } from './curriculum';
import { pathTopics, topicsForPath, type PathTopic } from './pathPlacement';
import { validEnglishCourse, type EnglishCourseSelection } from './englishCourse';
import { isMasteryActivity, masteryActivityId, masteryMinimumAge, masteryPassed, masteryPassScore, masteryScore } from './mastery';
export const guideIds = ['pip', 'chase', 'princess', 'doraemon', 'kpop', 'labrador'] as const;
export type GuideId = typeof guideIds[number];
export type Profile = { id: string; name: string; age: number; avatar: 'bunny' | 'fox'; guideId: GuideId; learningPath?: AgeBand; lastTopic?: PathTopic; englishCourse?: EnglishCourseSelection };
export const maxProfiles = 6;
function validDate(value: unknown): value is string { return typeof value === 'string' && Number.isFinite(Date.parse(value)); }
export const rewardIdeas = [
  { id: 'story', title: 'Choose a bedtime story', emoji: '📖' },
  { id: 'game', title: 'A family game together', emoji: '🧩' },
  { id: 'art', title: 'Make something together', emoji: '🎨' },
  { id: 'outdoors', title: 'A little outdoor adventure', emoji: '🌳' },
  { id: 'dance', title: 'A family dance break', emoji: '🎵' },
] as const;
export type RewardId = typeof rewardIdeas[number]['id'];
export type FamilyReward = { profileId: string; ideaId: RewardId; target: number; baselineIds: string[]; enjoyed: boolean };
export type Completion = { id: string; profileId: string; activityId: string; completedAt: string; needsReview?: boolean };
export type PracticeRecording = { id: string; profileId: string; wordId: string; uri: string; createdAt: string };
export type LearningPlan = { profileId: string; lessonIds: string[]; baselineIds: string[]; createdAt: string };
export type FeedbackNote = { id: string; profileId: string; text: string; createdAt: string };
export type AppState = {
  version: 3; profiles: Profile[]; activeProfileId: string;
  completions: Completion[]; recordings: PracticeRecording[]; rewards: FamilyReward[];
  learningPlans: LearningPlan[]; feedbackNotes: FeedbackNote[];
  settings: { sound: boolean; reducedMotion: boolean; recordingConsent: Record<string, boolean>; pinHash: string | null; pinSalt: string | null; failedAttempts: number; lockedUntil: number };
};
export const initialState: AppState = {
  version: 3,
  profiles: [
    { id: 'little-explorer', name: 'Little Explorer', age: 2, avatar: 'bunny', guideId: 'pip' },
    { id: 'big-explorer', name: 'Big Explorer', age: 5, avatar: 'fox', guideId: 'pip' },
  ],
  activeProfileId: 'little-explorer', completions: [], recordings: [], rewards: [], learningPlans: [], feedbackNotes: [],
  settings: { sound: true, reducedMotion: false, recordingConsent: {}, pinHash: null, pinSalt: null, failedAttempts: 0, lockedUntil: 0 },
};
export function validProfile(profile: Profile) {
  return !!profile && typeof profile.id === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(profile.id) && typeof profile.name === 'string' && profile.name === profile.name.trim() && profile.name.length >= 1 && profile.name.length <= 24 && !/[\u0000-\u001f\u007f]/.test(profile.name) && Number.isInteger(profile.age) && profile.age >= 2 && profile.age <= 9 && ['bunny', 'fox'].includes(profile.avatar) && guideIds.includes(profile.guideId) && (profile.learningPath === undefined || learningPaths.some(p => p.id === profile.learningPath)) && (profile.lastTopic === undefined || pathTopics.includes(profile.lastTopic)) && (profile.englishCourse === undefined || validEnglishCourse(profile.englishCourse));
}
export type Action =
  | { type: 'select-profile'; id: string }
  | { type: 'select-learning-path'; profileId: string; path: AgeBand }
  | { type: 'select-learning-topic'; profileId: string; topic: PathTopic }
  | { type: 'set-english-course'; profileId: string; selection: EnglishCourseSelection | null }
  | { type: 'add-profile'; profile: Profile }
  | { type: 'edit-profile'; profileId: string; patch: Pick<Profile, 'name' | 'age' | 'avatar'> }
  | { type: 'delete-profile'; profileId: string }
  | { type: 'set-learning-plan'; profileId: string; lessonIds: string[]; createdAt: string }
  | { type: 'add-feedback-note'; note: FeedbackNote }
  | { type: 'remove-feedback-note'; profileId: string; id: string }
  | { type: 'set-reward'; profileId: string; ideaId: RewardId; target: number }
  | { type: 'remove-reward'; profileId: string }
  | { type: 'enjoy-reward'; profileId: string }
  | { type: 'select-guide'; profileId: string; guideId: GuideId }
  | { type: 'complete'; completion: Completion }
  | { type: 'complete-mastery'; profileId: string; level: number; answers: number[]; completedAt: string }
  | { type: 'add-recording'; recording: PracticeRecording }
  | { type: 'remove-recording'; id: string }
  | { type: 'settings'; patch: Partial<AppState['settings']> }
  | { type: 'reset-progress'; profileId: string };
export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'select-profile': return state.profiles.some(p => p.id === action.id) ? { ...state, activeProfileId: action.id } : state;
    case 'select-learning-path': return state.activeProfileId !== action.profileId || !learningPaths.some(p => p.id === action.path) ? state : { ...state, profiles: state.profiles.map(p => p.id === action.profileId ? { ...p, learningPath: action.path, lastTopic: p.learningPath === action.path ? p.lastTopic : undefined } : p) };
    case 'select-learning-topic': {
      const profile = state.profiles.find(p => p.id === action.profileId);
      if (state.activeProfileId !== action.profileId || !profile?.learningPath || !topicsForPath(curriculumLessons, profile.learningPath, profile.age).includes(action.topic) || profile.lastTopic === action.topic) return state;
      return { ...state, profiles: state.profiles.map(p => p.id === profile.id ? { ...p, lastTopic: action.topic } : p) };
    }
    case 'set-english-course': {
      if (!state.profiles.some(p => p.id === action.profileId) || (action.selection !== null && !validEnglishCourse(action.selection))) return state;
      const selection = action.selection === null ? undefined : {
        choices: action.selection.choices.map(choice => ({ ...choice })),
        ...(action.selection.workshopMode ? { workshopMode: action.selection.workshopMode } : {}),
      };
      return { ...state, profiles: state.profiles.map(p => p.id === action.profileId ? { ...p, englishCourse: selection } : p) };
    }
    case 'add-profile': return state.profiles.length >= maxProfiles || !validProfile(action.profile) || state.profiles.some(p => p.id === action.profile.id) ? state : { ...state, profiles: [...state.profiles, action.profile], activeProfileId: state.activeProfileId || action.profile.id };
    case 'edit-profile': {
      const profile = state.profiles.find(p => p.id === action.profileId);
      if (!profile || !validProfile({ ...profile, ...action.patch })) return state;
      return { ...state, profiles: state.profiles.map(p => p.id === profile.id ? { ...p, ...action.patch } : p) };
    }
    case 'delete-profile': {
      if (!state.profiles.some(p => p.id === action.profileId)) return state;
      const profiles = state.profiles.filter(p => p.id !== action.profileId);
      const recordingConsent = { ...state.settings.recordingConsent };
      delete recordingConsent[action.profileId];
      return { ...state, profiles, activeProfileId: state.activeProfileId === action.profileId ? profiles[0]?.id ?? '' : state.activeProfileId, completions: state.completions.filter(c => c.profileId !== action.profileId), recordings: state.recordings.filter(r => r.profileId !== action.profileId), rewards: state.rewards.filter(r => r.profileId !== action.profileId), learningPlans: state.learningPlans.filter(p => p.profileId !== action.profileId), feedbackNotes: state.feedbackNotes.filter(n => n.profileId !== action.profileId), settings: { ...state.settings, recordingConsent } };
    }
    case 'set-learning-plan': {
      if (!state.profiles.some(p => p.id === action.profileId) || action.lessonIds.length > 5 || new Set(action.lessonIds).size !== action.lessonIds.length || !action.lessonIds.every(id => knownLessonIds.has(id)) || !validDate(action.createdAt)) return state;
      const remaining = state.learningPlans.filter(p => p.profileId !== action.profileId);
      return { ...state, learningPlans: action.lessonIds.length ? [...remaining, { profileId: action.profileId, lessonIds: action.lessonIds, baselineIds: state.completions.filter(c => c.profileId === action.profileId).map(c => c.id), createdAt: action.createdAt }] : remaining };
    }
    case 'add-feedback-note': {
      const note = action.note;
      if (!state.profiles.some(p => p.id === note.profileId) || !/^[a-zA-Z0-9-]{1,64}$/.test(note.id) || typeof note.text !== 'string' || !note.text.trim() || note.text.length > 500 || !validDate(note.createdAt) || state.feedbackNotes.some(n => n.id === note.id) || state.feedbackNotes.filter(n => n.profileId === note.profileId).length >= 50) return state;
      return { ...state, feedbackNotes: [...state.feedbackNotes, { ...note, text: note.text.trim() }] };
    }
    case 'remove-feedback-note': return { ...state, feedbackNotes: state.feedbackNotes.filter(n => n.id !== action.id || n.profileId !== action.profileId) };
    case 'set-reward': {
      if (!state.profiles.some(p => p.id === action.profileId) || !rewardIdeas.some(r => r.id === action.ideaId) || !Number.isInteger(action.target) || action.target < 1 || action.target > 5) return state;
      return { ...state, rewards: [...state.rewards.filter(r => r.profileId !== action.profileId), { profileId: action.profileId, ideaId: action.ideaId, target: action.target, baselineIds: state.completions.filter(c => c.profileId === action.profileId).map(c => c.id), enjoyed: false }] };
    }
    case 'remove-reward': return { ...state, rewards: state.rewards.filter(r => r.profileId !== action.profileId) };
    case 'enjoy-reward': return rewardProgress(state, action.profileId)?.ready ? { ...state, rewards: state.rewards.map(r => r.profileId === action.profileId ? { ...r, enjoyed: true } : r) } : state;
    case 'select-guide': return guideIds.includes(action.guideId) ? { ...state, profiles: state.profiles.map(p => p.id === action.profileId ? { ...p, guideId: action.guideId } : p) } : state;
    case 'complete-mastery': {
      const profile = state.profiles.find(p => p.id === action.profileId);
      const score = masteryScore(action.level, action.answers);
      if (!profile || profile.age < masteryMinimumAge || score === null || score < masteryPassScore || action.level !== masteryPassed(state.completions, profile.id) + 1 || !validDate(action.completedAt)) return state;
      const activityId = masteryActivityId(action.level);
      return { ...state, completions: [...state.completions, { id: activityId + ':' + profile.id, activityId, profileId: profile.id, completedAt: action.completedAt }] };
    }
    case 'complete': return isMasteryActivity(action.completion.activityId) || !state.profiles.some(p => p.id === action.completion.profileId) || state.completions.some(c => c.id === action.completion.id) ? state : { ...state, completions: [...state.completions, action.completion] };
    case 'add-recording': return !state.profiles.some(p => p.id === action.recording.profileId) || state.recordings.some(r => r.id === action.recording.id) ? state : { ...state, recordings: [...state.recordings, action.recording] };
    case 'remove-recording': return { ...state, recordings: state.recordings.filter(r => r.id !== action.id) };
    case 'settings': return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'reset-progress': return { ...state, completions: state.completions.filter(c => c.profileId !== action.profileId), rewards: state.rewards.filter(r => r.profileId !== action.profileId) };
  }
}
export function progressFor(state: AppState, profileId: string) {
  return new Set(state.completions.filter(c => c.profileId === profileId).map(c => c.activityId));
}
export function rewardProgress(state: AppState, profileId: string) {
  const reward = state.rewards.find(r => r.profileId === profileId);
  if (!reward) return undefined;
  const baseline = new Set(reward.baselineIds);
  const count = Math.min(reward.target, new Set(state.completions.filter(c => c.profileId === profileId && !baseline.has(c.id) && !isMasteryActivity(c.activityId) && !c.activityId.startsWith('english:')).map(c => c.activityId)).size);
  return { ...reward, count, ready: count >= reward.target, idea: rewardIdeas.find(r => r.id === reward.ideaId)! };
}
export function restoreState(value: unknown): AppState {
  if (value == null) return structuredClone(initialState);
  const candidate = value as Omit<AppState, 'version'> & { version: number };
  const fail = (message: string): never => { throw new Error(`${message} Your existing data has not been overwritten.`); };
  if (![1, 2, 3].includes(candidate.version) || !Array.isArray(candidate.profiles) || !Array.isArray(candidate.completions) || !Array.isArray(candidate.recordings) || !candidate.settings) fail('Saved data could not be read.');
  const profiles = candidate.profiles.map(p => ({ ...p, guideId: guideIds.includes(p?.guideId) ? p.guideId : 'pip' as GuideId }));
  const known = new Set(profiles.map(p => p.id));
  if (profiles.length > maxProfiles || known.size !== profiles.length || !profiles.every(validProfile) || (profiles.length ? !known.has(candidate.activeProfileId) : candidate.activeProfileId !== '')) fail('Profile data could not be read.');
  if (!candidate.completions.every(c => c && known.has(c.profileId) && typeof c.id === 'string' && typeof c.activityId === 'string' && typeof c.completedAt === 'string')) fail('Progress data could not be read.');
  if (!candidate.recordings.every(r => r && known.has(r.profileId) && typeof r.uri === 'string' && typeof r.id === 'string' && typeof r.wordId === 'string' && typeof r.createdAt === 'string')) fail('Recording data could not be read.');
  if (candidate.settings.pinHash !== null && (typeof candidate.settings.pinHash !== 'string' || typeof candidate.settings.pinSalt !== 'string')) fail('Parent settings could not be read.');
  if (typeof candidate.settings.sound !== 'boolean' || typeof candidate.settings.reducedMotion !== 'boolean' || typeof candidate.settings.recordingConsent !== 'object' || candidate.settings.recordingConsent === null || !Number.isFinite(candidate.settings.failedAttempts) || !Number.isFinite(candidate.settings.lockedUntil)) fail('Preferences could not be read.');
  const rewards = candidate.version === 1 ? [] : candidate.rewards;
  if (!candidate.completions.every(c => c.needsReview === undefined || typeof c.needsReview === 'boolean')) fail('Practice data could not be read.');
  const learningPlans = candidate.version < 3 ? [] : candidate.learningPlans;
  const feedbackNotes = candidate.version < 3 ? [] : candidate.feedbackNotes;
  if (!Array.isArray(learningPlans) || new Set(learningPlans.map(p => p?.profileId)).size !== learningPlans.length || !learningPlans.every(p => p && known.has(p.profileId) && Array.isArray(p.lessonIds) && p.lessonIds.length > 0 && p.lessonIds.length <= 5 && new Set(p.lessonIds).size === p.lessonIds.length && p.lessonIds.every(id => knownLessonIds.has(id)) && Array.isArray(p.baselineIds) && p.baselineIds.every(id => typeof id === 'string') && validDate(p.createdAt))) fail('Lesson plans could not be read.');
  if (!Array.isArray(feedbackNotes) || new Set(feedbackNotes.map(n => n?.id)).size !== feedbackNotes.length || !feedbackNotes.every(n => n && known.has(n.profileId) && typeof n.id === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(n.id) && typeof n.text === 'string' && n.text.trim().length > 0 && n.text.length <= 500 && validDate(n.createdAt)) || profiles.some(p => feedbackNotes.filter(n => n.profileId === p.id).length > 50)) fail('Parent notes could not be read.');
  if (!Array.isArray(rewards) || new Set(rewards.map(r => r?.profileId)).size !== rewards.length || !rewards.every(r => r && known.has(r.profileId) && rewardIdeas.some(i => i.id === r.ideaId) && Number.isInteger(r.target) && r.target >= 1 && r.target <= 5 && Array.isArray(r.baselineIds) && r.baselineIds.every(id => typeof id === 'string') && typeof r.enjoyed === 'boolean')) fail('Family rewards could not be read.');
  const recordingConsent = Object.fromEntries(Object.entries(candidate.settings.recordingConsent).filter(([id, consent]) => known.has(id) && typeof consent === 'boolean'));
  return { version: 3, profiles, activeProfileId: candidate.activeProfileId, completions: candidate.completions, recordings: candidate.recordings, rewards, learningPlans, feedbackNotes, settings: { ...initialState.settings, ...candidate.settings, recordingConsent } };
}
