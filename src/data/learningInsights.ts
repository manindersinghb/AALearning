import { activities } from './content';
import type { AppState } from './model';
import { isMasteryActivity } from './mastery';
import { tutorStoryActivityId } from './tutorStory';
function dayKey(date: Date) { return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`; }
export function weeklySummary(state: AppState, profileId: string, now = new Date()) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    return { key: dayKey(date), label: date.toLocaleDateString('en-US', { weekday: 'short' }), count: 0 };
  });
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
  const sessions = state.completions.filter(c => c.profileId === profileId && !isMasteryActivity(c.activityId) && !c.activityId.startsWith('english:') && Date.parse(c.completedAt) >= cutoff && Date.parse(c.completedAt) <= now.getTime());
  const subjects = { english: 0, math: 0, stories: 0, recap: 0 };
  for (const session of sessions) {
    const day = days.find(d => d.key === dayKey(new Date(session.completedAt)));
    if (day) day.count++;
    const subject = session.activityId === tutorStoryActivityId ? 'stories' : session.activityId.startsWith('word:') ? 'english' : activities.find(a => a.id === session.activityId)?.subject;
    if (subject) subjects[subject]++;
  }
  return { sessions: sessions.length, differentActivities: new Set(sessions.map(c => c.activityId)).size, daysExplored: days.filter(d => d.count > 0).length, days, subjects };
}
export function planProgress(state: AppState, profileId: string) {
  const plan = state.learningPlans.find(p => p.profileId === profileId);
  if (!plan) return [];
  const baseline = new Set(plan.baselineIds);
  const completed = new Set(state.completions.filter(c => c.profileId === profileId && !baseline.has(c.id)).map(c => c.activityId));
  return plan.lessonIds.map(id => ({ activity: activities.find(a => a.id === id)!, explored: completed.has(id) })).filter(item => !!item.activity);
}
