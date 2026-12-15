import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { activities, words } from '../data/content';
import { guideFor } from '../data/guides';
import { progressFor } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { Button, Heading, IconButton, Label, Mascot, Tag } from '../ui/Primitives';
import { Icon, IconName } from '../ui/Icon';
import { colors, fonts } from '../ui/theme';
import { SubjectArt } from '../ui/SubjectArt';
import { ModalShell } from '../ui/ModalShell';
import { GuidePicker } from './GuidePicker';
import { ParentModal } from './ParentModal';
import { PicnicTutor } from './PicnicTutor';
import { tutorStory, tutorStoryActivityId } from '../data/tutorStory';
import { isMasteryActivity } from '../data/mastery';
import { FamilyRewardCard } from './FamilyRewards';
import { PlannedLearningShelf } from './ParentLearning';
import { EnglishCourseShelf, type EnglishCourseHandle } from './EnglishCourseShelf';
import { PathFlow, type PathFlowHandle } from './PathFlow';
import { learningPaths } from '../data/curriculum';
import { ActivityModal, Activity } from './activities/ActivityModal';

type Tab = 'home' | 'english' | 'math' | 'stories' | 'progress';
const tabs: { id: Tab; label: string; short: string; icon: IconName }[] = [
  { id: 'home', label: 'My learning garden', short: 'Home', icon: 'home' },
  { id: 'english', label: 'Words & wonders', short: 'Words', icon: 'book' },
  { id: 'math', label: 'Little number world', short: 'Numbers', icon: 'math' },
  { id: 'stories', label: 'Storytime adventures', short: 'Stories', icon: 'story' },
  { id: 'progress', label: 'Watch me grow', short: 'My garden', icon: 'leaf' },
];
export default function LearningApp() {
  const { width } = useWindowDimensions(); const insets = useSafeAreaInsets();
  const desktop = width >= 1100; const mobile = width < 650;
  const { state, loaded, dispatch, saveStatus, error, retry } = useLearning();
  const narrator = useLessonAudio();
  const pathFlow = useRef<PathFlowHandle>(null);
  const englishCourse = useRef<EnglishCourseHandle>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pathY = useRef(0);
  const [tab, setTab] = useState<Tab>('home'); const [profilesOpen, setProfilesOpen] = useState(false); const [guidesOpen, setGuidesOpen] = useState(false); const [parentOpen, setParentOpen] = useState(false); const [activityId, setActivityId] = useState<string | null>(null);
  const [picnicOpen, setPicnicOpen] = useState(false);
  const profile = state.profiles.find(p => p.id === state.activeProfileId); const guide = guideFor(profile?.guideId); const progress = progressFor(state, profile?.id ?? '');
  const activitiesDone = activities.filter(a => progress.has(a.id)).length + Number(progress.has(tutorStoryActivityId));
  const selectedWord = activityId?.startsWith('word:') ? words.find(w => w.id === activityId.slice(5)) : undefined;
  const activeActivity: Activity | undefined = selectedWord ? { id: `word:${selectedWord.id}`, subject: 'english', title: `Let’s say ${selectedWord.word}`, subtitle: selectedWord.hint, age: 'Your own pace', minutes: 2, emoji: selectedWord.emoji, color: colors.blue } : activities.find(a => a.id === activityId);
  const changeTab = (next: Tab) => { narrator.stop(); setTab(next); };
  const openActivity = (id: string) => { narrator.stop(); setActivityId(id); };
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.cream, justifyContent: 'center', alignItems: 'center', gap: 16 }}><ActivityIndicator color={colors.green} /><Label>Getting your little garden ready…</Label></View>;
  if (!profile) return <View style={{ flex: 1, backgroundColor: colors.cream, padding: 25, paddingTop: insets.top + 30, alignItems: 'center', justifyContent: 'center', gap: 22 }}><Brand /><Mascot size={155} floating={false} /><Heading style={{ textAlign: 'center' }}>A little garden is waiting.</Heading><Label style={{ maxWidth: 400, textAlign: 'center', color: colors.muted, lineHeight: 24 }}>Ask a grown-up to add a learner. Each explorer gets their own guide, discoveries and private practice.</Label><Button icon="lock" onPress={() => setParentOpen(true)}>Add a learner with a grown-up</Button>{error && <><Label accessibilityRole="alert">{error}</Label><Button secondary onPress={() => void retry()}>Retry local storage</Button></>}{parentOpen && <ParentModal onClose={() => setParentOpen(false)} />}</View>;
  return <View style={{ flex: 1, backgroundColor: colors.cream, paddingTop: insets.top }}>
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {desktop && <View style={s.sidebar}>
        <Brand /><Label style={s.navCaption}>A LITTLE WORLD OF WONDER</Label>
        <View style={{ gap: 9 }}>{tabs.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: item.id === tab }} onPress={() => changeTab(item.id)} style={({ hovered }) => [s.navItem, item.id === tab && { backgroundColor: '#EAF2E9' }, hovered && { backgroundColor: '#F0F4EC' }]}><Icon name={item.icon} size={22} color={item.id === tab ? colors.green : '#87928B'} /><Label style={{ fontFamily: item.id === tab ? fonts.extra : fonts.semi, fontSize: 14, flex: 1, color: item.id === tab ? colors.green : colors.muted }}>{item.label}</Label>{item.id === tab && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green }} />}</Pressable>)}</View>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Choose your learning guide" onPress={() => setGuidesOpen(true)} style={s.guideSidebar}><Mascot size={100} floating={false} /><Label style={{ fontFamily: fonts.extra, fontSize: 15 }}>{guide.name} is here for you</Label><Label style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>A friendly face for every little discovery.</Label><Label style={{ fontFamily: fonts.extra, fontSize: 12, color: colors.green, marginTop: 5 }}>Choose my guide →</Label></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Open parent area" onPress={() => setParentOpen(true)} style={[s.navItem, { marginTop: 22 }]}><Icon name="lock" size={19} color={colors.muted} /><Label style={{ color: colors.muted, fontSize: 13, fontFamily: fonts.bold }}>For grown-ups</Label></Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 16, marginTop: 15 }}><View style={s.statusDot} /><Label style={{ color: '#849189', fontSize: 10 }}>A private place to grow</Label></View>
      </View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={[s.topbar, { paddingHorizontal: mobile ? 20 : 36 }]}>
          {desktop ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="sparkle" size={16} color="#B69661" /><Label style={{ color: '#8B9489', fontSize: 12 }}>Little steps. Big discoveries.</Label></View> : <Brand small />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: mobile ? 8 : 12 }}>
            <IconButton name={state.settings.sound ? 'sound' : 'mute'} label={state.settings.sound ? 'Turn sound off' : 'Turn sound on'} onPress={() => dispatch({ type: 'settings', patch: { sound: !state.settings.sound } })} style={mobile ? { minWidth: 42, minHeight: 42, borderRadius: 13 } : {}} />
            {!desktop && <IconButton name="lock" label="Open parent area" onPress={() => setParentOpen(true)} style={{ minWidth: 42, minHeight: 42, borderRadius: 13 }} />}
            <Pressable accessibilityRole="button" accessibilityLabel="Switch learner profile" onPress={() => setProfilesOpen(true)} style={s.profileButton}><View style={[s.avatar, { backgroundColor: profile.avatar === 'bunny' ? '#FAEBCF' : '#F4E3D5' }]}><Label style={{ fontSize: 23 }}>{profile.avatar === 'bunny' ? '🐰' : '🦊'}</Label></View>{!mobile && <View><Label style={{ fontFamily: fonts.extra, fontSize: 13 }}>{profile.name}</Label><Label style={{ color: colors.muted, fontSize: 10 }}>My little learning space</Label></View>}<Icon name="chevron" size={14} color={colors.muted} /></Pressable>
          </View>
        </View>
        <ScrollView ref={scroll} key={`${tab}:${profile.id}`} contentContainerStyle={{ padding: mobile ? 20 : 36, paddingBottom: mobile ? 30 : 40, alignItems: 'center' }}>
          <View style={{ width: '100%', maxWidth: 1170, gap: 27 }}>
            {error && <View accessibilityRole="alert" style={{ backgroundColor: '#FFF0E8', borderRadius: 17, padding: 16, gap: 10 }}><Label style={{ color: '#9D4639', fontSize: 13 }}>{error}</Label><Button secondary onPress={() => { void retry(); }}>Retry local storage</Button></View>}
            {narrator.error && <Label accessibilityRole="alert" style={{ color: '#9D4639', fontSize: 13 }}>{narrator.error}</Label>}
            {tab === 'home' ? <>
              <View style={{ gap: 6 }}><Label style={s.eyebrow}>YOUR LITTLE LEARNING SPACE</Label><Heading style={{ fontSize: mobile ? 28 : 33, lineHeight: mobile ? 36 : 43 }}>Hello, {profile.name.toLowerCase()} <Label style={{ fontSize: 27 }}>☀️</Label></Heading><Label style={{ color: colors.muted, fontSize: 14 }}>A new day for a little discovery. What will yours be?</Label></View>
              <LinearGradient colors={['#E7F1E7', '#F1F6E9', '#F5F5E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, mobile && { padding: 24, flexDirection: 'column', alignItems: 'stretch' }]}>
                <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 140, backgroundColor: '#DDEBD655', right: -70, top: -70 }} /><View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 90, backgroundColor: '#FFFFFF66', right: 65, bottom: -110 }} />
                <View style={{ flex: 1, zIndex: 1, gap: 15, paddingVertical: mobile ? 0 : 8 }}><Tag icon="sparkle" color="#64805A">WONDER STARTS WITH A LITTLE HELLO</Tag><Heading style={{ fontSize: mobile ? 32 : 43, lineHeight: mobile ? 39 : 51, color: '#365A42' }}>A little wonder,{`\n`}every day.</Heading><Label style={{ maxWidth: 350, color: '#71806E', lineHeight: 23, fontSize: 14 }}>Words to try. Numbers to play with.{`\n`}Stories to get lost in. All at your own pace.</Label><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 3 }}><Label>{`Age ${profile.age} · ${profile.englishCourse ? 'English course chosen' : learningPaths.find(path => path.id === profile.learningPath)?.title ?? "Choose a path"}`}</Label><Button icon="arrow" onPress={() => { narrator.stop(); if (profile.englishCourse) { englishCourse.current?.openStart(); return; } if (!profile.learningPath) scroll.current?.scrollTo({ y: pathY.current, animated: !state.settings.reducedMotion }); pathFlow.current?.explore(); }}>{profile.englishCourse ? 'Open my English course' : 'Let’s explore'}</Button>{!mobile && <Button secondary icon="sound" onPress={() => narrator.play(guide.id === 'pip' ? 'welcome' : 'encouragement')}>Say hello</Button>}</View></View>
                <View style={{ alignItems: 'center', justifyContent: 'center', alignSelf: mobile ? 'center' : undefined, width: mobile ? '100%' : '37%', marginTop: mobile ? 18 : 0 }}><View style={{ position: 'absolute', width: mobile ? 180 : 220, height: mobile ? 180 : 220, borderRadius: 130, backgroundColor: '#FFFFFF4A' }} /><Mascot mood={narrator.isPlaying ? 'listening' : 'idle'} size={mobile ? 155 : width > 1400 ? 255 : 225} /><Pressable accessibilityRole="button" accessibilityLabel="Choose your learning guide" onPress={() => setGuidesOpen(true)} style={s.mascotCaption}><Label style={{ fontSize: 12, fontFamily: fonts.bold, color: '#617556' }}>Learning with {guide.name}</Label><Icon name="chevron" size={12} color="#617556" /></Pressable></View>
              </LinearGradient>
              <View style={s.picnicCard}>
                <Label accessible={false} style={{ fontSize: 34 }}>🧺</Label>
                <View style={{ flex: 1, minWidth: 175, gap: 4 }}>
                  <Heading style={{ fontSize: 22, lineHeight: 29 }}>Learn together</Heading>
                  <Label style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>Pack a picnic or play a story with your guide.</Label>
                </View>
                <Button icon="play" onPress={() => { narrator.stop(); setPicnicOpen(true); }}>{profile.englishCourse ? 'Picnic & story practice' : 'Try a guided lesson'}</Button>
              </View>
              {!profile.englishCourse && <PlannedLearningShelf key={profile.id} openActivity={openActivity} />}
              <View onLayout={event => { pathY.current = event.nativeEvent.layout.y; }}>{profile.englishCourse ? <EnglishCourseShelf ref={englishCourse} key={profile.id} openActivity={openActivity} /> : <PathFlow ref={pathFlow} key={profile.id} openActivity={openActivity} mobile={mobile} />}</View>
              {!!profile.englishCourse && <PlannedLearningShelf key={profile.id} openActivity={openActivity} />}
              <View style={{ gap: 17 }}><View style={s.sectionHeading}><Heading style={{ fontSize: mobile ? 23 : 25 }}>What shall we discover?</Heading>{!mobile && <Label style={{ fontSize: 12, color: colors.muted }}>A little something for every curious mind</Label>}</View><View style={s.cardRow}>
                <DiscoveryCard subject="english" title="Words & wonders" subtitle="Little words. A whole new world." badge="SPEAK · LISTEN · DISCOVER" color={colors.blue} ink={colors.blueInk} onPress={() => changeTab('english')} width={mobile ? '100%' : '31%'} />
                <DiscoveryCard subject="math" title="Little number world" subtitle="Count, match, and make it click." badge="COUNT · PLAY · GROW" color={colors.mint} ink={colors.green} onPress={() => changeTab('math')} width={mobile ? '100%' : '31%'} />
                <DiscoveryCard subject="stories" title="Storytime adventures" subtitle="Big adventures for little imaginations." badge="LISTEN · IMAGINE · WONDER" color={colors.lavender} ink={colors.purple} onPress={() => changeTab('stories')} width={mobile ? '100%' : '31%'} />
              </View></View>
              <View style={[s.cardRow, mobile && { flexDirection: 'column' }]}>
                <View style={[s.recap, { flex: mobile ? undefined : 1.5 }]}><View style={{ width: 57, height: 57, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8DDBF' }}><Icon name="sparkle" size={29} color="#A97243" /></View><View style={{ flex: 1, gap: 6 }}><Label style={{ color: '#AB7C4D', fontSize: 10, fontFamily: fonts.extra, letterSpacing: 1 }}>A PLAYFUL LITTLE RECAP</Label><Heading style={{ fontSize: 20 }}>Look what you’ve discovered</Heading><Label style={{ fontSize: 12, color: '#967A62', lineHeight: 18 }}>A gentle game with things you already know.</Label><Pressable accessibilityRole="button" onPress={() => openActivity('recap-garden')} style={{ minHeight: 44, justifyContent: 'center' }}><Label style={{ color: '#93653E', fontFamily: fonts.extra, fontSize: 13 }}>Let’s have a little look back →</Label></Pressable></View></View>
                <Pressable accessibilityRole="button" accessibilityLabel="View my growing garden" onPress={() => changeTab('progress')} style={[s.gardenCard, { flex: mobile ? undefined : 1 }]}><View style={{ flex: 1, gap: 5 }}><Label style={{ fontSize: 10, color: '#799073', fontFamily: fonts.extra, letterSpacing: 1 }}>YOUR GROWING GARDEN</Label><Heading style={{ fontSize: 21 }}>{activitiesDone ? `${activitiesDone} little ${activitiesDone === 1 ? 'discovery' : 'discoveries'}` : 'Ready to take root'}</Heading><Label style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>Every little try is a chance to grow.</Label></View><SubjectArt subject="garden" size={105} /></Pressable>
              </View>
            </> : tab === 'progress' ? <View style={{ gap: 24 }}><FamilyRewardCard profileId={profile.id} /><ProgressView onExplore={() => changeTab('home')} /></View> : tab === 'english' && profile.englishCourse ? <EnglishCourseShelf key={profile.id + tab} openActivity={openActivity} /> : <PathFlow key={profile.id + tab} initialTopic={tab} openActivity={openActivity} mobile={mobile} />}
            <View style={s.footer}><View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="leaf" size={13} color="#94A08E" /><Label style={{ color: '#94A08E', fontSize: 11 }}>Growing at your own pace. Always.</Label></View><Label accessibilityLiveRegion="polite" style={{ color: '#94A08E', fontSize: 10 }}>{saveStatus === 'saved' ? 'Saved on this device' : saveStatus === 'saving' ? 'Saving…' : 'Check local storage'}</Label></View>
          </View>
        </ScrollView>
        {!desktop && <View style={[s.bottomNav, { paddingBottom: Math.max(insets.bottom, 9) }]}>{tabs.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: item.id === tab }} onPress={() => changeTab(item.id)} style={{ flex: 1, minHeight: 55, alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 14, backgroundColor: item.id === tab ? '#EAF2E9' : 'transparent' }}><Icon name={item.icon} size={22} color={item.id === tab ? colors.green : '#8A968B'} /><Label style={{ fontFamily: fonts.bold, fontSize: 9, color: item.id === tab ? colors.green : '#8A968B' }}>{item.short}</Label></Pressable>)}</View>}
      </View>
    </View>
    <ModalShell visible={profilesOpen} onClose={() => setProfilesOpen(false)} title="Who’s exploring today?" subtitle="A little garden for each of you." width={590}><View style={{ gap: 13 }}>{state.profiles.map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Select ${p.name}`} accessibilityState={{ selected: p.id === profile.id }} onPress={() => { narrator.stop(); dispatch({ type: 'select-profile', id: p.id }); setActivityId(null); setPicnicOpen(false); setTab("home"); setProfilesOpen(false); }} style={{ minHeight: 98, flexDirection: 'row', alignItems: 'center', padding: 20, gap: 18, borderRadius: 21, borderWidth: 2, borderColor: p.id === profile.id ? colors.green : colors.line, backgroundColor: '#FFFFFF' }}><Label style={{ fontSize: 39 }}>{p.avatar === 'bunny' ? '🐰' : '🦊'}</Label><View style={{ flex: 1 }}><Heading style={{ fontSize: 21 }}>{p.name}</Heading><Label style={{ color: colors.muted, fontSize: 12 }}>Age {p.age} · Learning with {guideFor(p.guideId).name}</Label></View>{p.id === profile.id && <Icon name="check" />}</Pressable>)}<Button secondary icon="lock" onPress={() => { setProfilesOpen(false); setParentOpen(true); }}>Manage learners with a grown-up</Button></View></ModalShell>
    <GuidePicker visible={guidesOpen} onClose={() => setGuidesOpen(false)} />
    {picnicOpen && <PicnicTutor key={profile.id} initialGuide={profile.guideId} onClose={() => setPicnicOpen(false)} />}
    {parentOpen && <ParentModal onClose={() => setParentOpen(false)} />}
    {activeActivity && <ActivityModal key={`${profile.id}:${activeActivity.id}`} activity={activeActivity} onClose={() => setActivityId(null)} onParent={() => { setActivityId(null); setParentOpen(true); }} />}
  </View>;
}
function Brand({ small = false }: { small?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><View style={{ width: small ? 31 : 39, height: small ? 34 : 42, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E3EDDE', borderRadius: 13, transform: [{ rotate: '-5deg' }] }}><Icon name="leaf" size={small ? 20 : 26} color="#5C8A60" /></View><View><Label style={{ fontFamily: fonts.extra, fontSize: small ? 18 : 21, letterSpacing: -0.6 }}>AA Learning<Label style={{ color: '#D3AD66', fontSize: 20 }}>.</Label></Label>{!small && <Label style={{ fontSize: 9, color: '#94A08E', letterSpacing: 1.4 }}>LITTLE MINDS, BIG WONDERS</Label>}</View></View>;
}
function DiscoveryCard({ subject, title, subtitle, badge, color, ink, onPress, width }: { subject: 'english' | 'math' | 'stories'; title: string; subtitle: string; badge: string; color: string; ink: string; onPress: () => void; width: `${number}%` }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Explore ${title}`} onPress={onPress} style={({ pressed, hovered }) => ({ width, flexGrow: 1, minWidth: 190, padding: 22, borderRadius: 24, backgroundColor: color, borderWidth: 1, borderColor: hovered ? '#BACDBB' : '#FFFFFF', transform: [{ translateY: pressed ? 2 : 0 }], gap: 5 })}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Label style={{ color: ink, opacity: 0.75, fontSize: 8, fontFamily: fonts.extra, letterSpacing: 1 }}>{badge}</Label><Icon name="arrow" size={17} color={ink} /></View><View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 7 }}><SubjectArt subject={subject} size={160} /></View><Heading style={{ fontSize: 20, lineHeight: 28 }}>{title}</Heading><Label style={{ color: colors.muted, fontSize: 12, lineHeight: 19 }}>{subtitle}</Label><View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingTop: 10 }}><Icon name="headphones" size={13} color={ink} /><Label style={{ color: ink, fontFamily: fonts.bold, fontSize: 11 }}>Listen & play</Label><View style={{ flex: 1 }} /><View style={{ height: 29, width: 29, borderRadius: 11, backgroundColor: '#FFFFFFAA', alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={12} color={ink} /></View></View></Pressable>;
}
function ProgressView({ onExplore }: { onExplore: () => void }) {
  const { state } = useLearning(); const profile = state.profiles.find(p => p.id === state.activeProfileId)!; const learned = progressFor(state, profile.id);
  const sessions = [...state.completions].filter(c => c.profileId === profile.id && !isMasteryActivity(c.activityId) && !c.activityId.startsWith('english:')).reverse().slice(0, 5);
  return <View style={{ gap: 26 }}><View style={{ backgroundColor: colors.mint, padding: 28, borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 15 }}><View style={{ flex: 1, gap: 9 }}><Label style={s.eyebrow}>A LITTLE GARDEN OF DISCOVERIES</Label><Heading style={{ fontSize: 31, lineHeight: 40 }}>Look at you grow.</Heading><Label style={{ color: colors.muted, lineHeight: 23 }}>Every time you try, you’re growing.{`\n`}There’s no hurry. This garden is yours.</Label></View><SubjectArt subject="garden" size={130} /></View>
    <View style={s.cardRow}>{[{ title: 'Activities explored', number: activities.filter(a => learned.has(a.id)).length + Number(learned.has(tutorStoryActivityId)), emoji: '🌱' }, { title: 'Words & phrases tried', number: words.filter(w => learned.has(`english:${w.id}`)).length, emoji: '💬' }, { title: 'Your little space', number: profile.age, emoji: profile.avatar === 'bunny' ? '🐰' : '🦊' }].map((stat, i) => <View key={stat.title} style={{ flex: 1, minWidth: 160, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF', borderRadius: 23, padding: 23, gap: 10 }}><Label style={{ fontSize: 31 }}>{stat.emoji}</Label><Heading style={{ fontSize: 30 }}>{i === 2 ? `Age ${stat.number}` : stat.number}</Heading><Label style={{ fontSize: 13, color: colors.muted }}>{stat.title}</Label></View>)}</View>
    <Heading style={{ fontSize: 24 }}>Your little discoveries</Heading>{activities.map(a => <View key={a.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 18, padding: 19, flexDirection: 'row', alignItems: 'center', gap: 17, borderWidth: 1, borderColor: colors.line }}><Label style={{ fontSize: 29 }}>{a.emoji}</Label><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>{a.title.replace('Pip', guideFor(profile.guideId).name)}</Label><Label style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>{learned.has(a.id) ? 'A lovely little discovery, all yours.' : 'Ready whenever you are.'}</Label></View><Icon name={learned.has(a.id) ? 'check' : 'leaf'} color={learned.has(a.id) ? colors.green : '#D0DACD'} /></View>)}
    {sessions.length > 0 && <View style={{ gap: 12 }}><Heading style={{ fontSize: 23 }}>Recently explored</Heading>{sessions.map(c => <View key={c.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Icon name="leaf" size={17} /><Label style={{ flex: 1, fontSize: 13 }}>{activities.find(a => a.id === c.activityId)?.title.replace('Pip', guideFor(profile.guideId).name) ?? words.find(w => `word:${w.id}` === c.activityId)?.word ?? (c.activityId === tutorStoryActivityId ? tutorStory.title : 'A little discovery')}</Label><Label style={{ color: colors.muted, fontSize: 11 }}>{new Date(c.completedAt).toLocaleDateString()}</Label></View>)}</View>}<Button icon="arrow" onPress={onExplore}>Another little discovery</Button>
  </View>;
}
const s = StyleSheet.create({
  picnicCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, padding: 17, borderRadius: 23, backgroundColor: '#FFF7E7', borderWidth: 1, borderColor: '#F0E4CB' },
  sidebar: { width: 240, backgroundColor: '#FFFFFC', borderRightWidth: 1, borderColor: colors.line, paddingHorizontal: 20, paddingTop: 30, paddingBottom: 25 },
  navCaption: { color: '#A1A795', fontSize: 8, fontFamily: fonts.extra, letterSpacing: 1.6, paddingLeft: 14, marginTop: 46, marginBottom: 20 },
  navItem: { minHeight: 53, paddingHorizontal: 14, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 13 },
  guideSidebar: { borderRadius: 23, backgroundColor: '#F8F7ED', padding: 17, alignItems: 'center', gap: 9, marginTop: 45 },
  statusDot: { backgroundColor: '#80A98A', width: 5, height: 5, borderRadius: 3 },
  topbar: { minHeight: 87, paddingVertical: 15, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: '#FCFBF6', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  profileButton: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: '#FFFFFF', paddingVertical: 6, paddingHorizontal: 8, minHeight: 48 },
  avatar: { height: 36, width: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontFamily: fonts.extra, fontSize: 9, color: '#8C9C83', letterSpacing: 1.7 },
  hero: { borderRadius: 28, padding: 32, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden', minHeight: 310, borderWidth: 1, borderColor: '#E4EBDC' },
  mascotCaption: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#FFFFFFA8', borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 13 },
  cardRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 17 },
  recap: { borderRadius: 23, backgroundColor: '#FFF2E4', padding: 23, flexDirection: 'row', alignItems: 'center', gap: 18, minWidth: 240 },
  gardenCard: { borderRadius: 23, backgroundColor: '#F0F4E9', padding: 23, flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 240 },
  footer: { marginTop: 3, paddingVertical: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  bottomNav: { borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingTop: 9, backgroundColor: '#FFFFFC', flexDirection: 'row', gap: 4 },
});
