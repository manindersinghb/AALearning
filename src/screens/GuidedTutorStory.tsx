import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { guideFor } from '../data/guides';
import { storyCaptions, tutorStory, tutorStoryActivityId } from '../data/tutorStory';
import type { StoryCue, StoryTurn } from '../data/tutorStory';
import type { GuideId } from '../data/model';
import { storyRetelling } from '../data/storyRetelling';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { ModalShell } from '../ui/ModalShell';
import { Button, Heading, IconButton, Label, Mascot } from '../ui/Primitives';
import { TutorStoryScene } from '../ui/TutorStoryScene';
import { StoryRetelling } from '../ui/StoryRetelling';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { colors, fonts } from '../ui/theme';

type StoryState =
  | { kind: 'intro' }
  | { kind: 'scene'; index: number; solved: boolean; cue: StoryCue }
  | { kind: 'done' };

export function GuidedTutorStory({ guideId, onClose, onBack }: {
  guideId: GuideId;
  onClose: () => void;
  onBack: () => void;
}) {
  const { state, dispatch, saveStatus } = useLearning();
  const learnerId = useRef(state.activeProfileId);
  const sessionId = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const completed = useRef(false);
  const { playCue, stop, isPlaying, error } = useLessonAudio();
  const [story, setStory] = useState<StoryState>({ kind: 'intro' });
  const [retelling, setRetelling] = useState(false);
  const canRetell = state.profiles.some(profile => profile.id === state.activeProfileId && profile.age >= storyRetelling.minimumAge);
  const guide = guideFor(guideId);
  const sound = state.settings.sound;
  const scene = story.kind === 'scene' ? tutorStory.scenes[story.index]! : undefined;
  const cue: StoryCue = story.kind === 'intro' ? 'intro' : story.kind === 'done' ? 'finish' : story.cue;
  const solved = story.kind === 'scene' && story.solved;

  const speak = (nextCue: StoryCue) => {
    if (sound) playCue(`story:${nextCue}`, guideId);
  };

  const enterScene = (index: number) => {
    const nextScene = tutorStory.scenes[index]!;
    const nextCue: StoryCue = `${nextScene.id}-prompt`;
    setStory({ kind: 'scene', index, solved: false, cue: nextCue });
    speak(nextCue);
  };

  const respond = (turn: StoryTurn) => {
    if (story.kind !== 'scene' || !scene || story.solved) return;
    const nextCue: StoryCue = `${scene.id}-${turn}`;
    setStory({ ...story, solved: turn === 'correct', cue: nextCue });
    speak(nextCue);
  };

  const hearChoice = (choiceCue: StoryCue) => {
    if (story.kind !== 'scene' || story.solved) return;
    setStory({ ...story, cue: choiceCue });
    speak(choiceCue);
  };

  const practice = () => {
    if (story.kind !== 'scene' || !story.solved) return;
    setStory({ ...story, cue: 'practice' });
    speak('practice');
  };

  const next = () => {
    if (story.kind !== 'scene' || !story.solved) return;
    if (story.index + 1 < tutorStory.scenes.length) {
      enterScene(story.index + 1);
    } else {
      if (!completed.current) {
        completed.current = true;
        dispatch({ type: 'complete', completion: { id: sessionId.current, profileId: learnerId.current, activityId: tutorStoryActivityId, completedAt: new Date().toISOString() } });
      }
      setStory({ kind: 'done' });
      speak('finish');
    }
  };

  const leave = (destination: () => void) => {
    stop();
    destination();
  };

  return <ModalShell
    visible
    title={tutorStory.title}
    subtitle={`With ${guide.name}`}
    onClose={() => leave(onClose)}
    width={650}
  >
    {retelling && canRetell ? <StoryRetelling guideId={guideId} onBack={() => { stop(); setRetelling(false); }} /> : <>
    {story.kind === 'scene' && <Label style={styles.position}>Part {story.index + 1} of {tutorStory.scenes.length}</Label>}
    <TutorStoryScene
      picture={scene?.picture}
      description={scene?.description ?? 'Mia and a picnic basket on the grass.'}
    />

    <View style={[styles.dialogue, { backgroundColor: guide.color }]}>
      <Mascot guideId={guideId} size={76} floating={false} mood={isPlaying ? 'listening' : solved || story.kind === 'done' ? 'celebrating' : 'idle'} />
      <View style={styles.message}>
        <Label style={[styles.speaker, { color: guide.ink }]}>{guide.name}{isPlaying ? ' is speaking' : ''}</Label>
        <Label accessibilityLiveRegion="polite" style={styles.caption}>{storyCaptions[cue]}</Label>
      </View>
    </View>

    {sound && <Button secondary icon="sound" onPress={() => speak(cue)}>Hear that again</Button>}
    {!sound && <Label style={styles.note}>Sound is off. Follow the pictures and words.</Label>}
    {sound && error && <Label accessibilityRole="alert" style={styles.note}>{error}</Label>}

    {story.kind === 'intro' && <Button icon="play" onPress={() => enterScene(0)}>Let's begin</Button>}

    {scene && <View style={styles.choices}>
      {scene.options.map(option => <View key={option.id} style={styles.choiceRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose ${option.label}`}
          accessibilityState={{ selected: solved && option.id === scene.answer, disabled: solved }}
          disabled={solved}
          onPress={() => respond(option.id === scene.answer ? 'correct' : 'hint')}
          style={({ pressed, hovered }) => [
            styles.choice,
            solved && option.id === scene.answer && styles.selected,
            hovered && !solved && styles.hovered,
            pressed && styles.pressed,
          ]}
        >
          <Label accessible={false} style={styles.choicePicture}>{option.emoji}</Label>
          <Label style={styles.choiceText}>{option.label}</Label>
        </Pressable>
        {sound && option.audio && !solved && <IconButton
          name="sound"
          label={`Hear choice: ${option.label}`}
          onPress={() => hearChoice(option.audio!)}
        />}
      </View>)}
      {!solved && <Button secondary onPress={() => respond('hint')}>A little hint</Button>}
    </View>}

    {solved && scene?.id === 'ask' && <View style={styles.practice}>
      <Button secondary icon="sound" onPress={practice}>Say it with me</Button>
      {cue === 'practice' && <Label style={styles.note}>Say the words in your own voice. Continue when you're ready.</Label>}
    </View>}
    {solved && <Button icon="arrow" onPress={next}>{story.kind === 'scene' && story.index + 1 < tutorStory.scenes.length ? 'Continue the story' : 'Finish our story'}</Button>}

    {story.kind === 'done' && <View style={styles.choices}>
        <Label accessibilityLiveRegion="polite">{saveStatus === 'saved' ? 'Your story is saved on this device.' : saveStatus === 'saving' ? 'Saving your story…' : 'Your story could not be saved. Keep the app open and retry storage.'}</Label>
      <LearningCheckHeading announcement="You helped Mia! The picnic story is finished.">
        <Label style={styles.complete}>You helped Mia!</Label>
      </LearningCheckHeading>
      {canRetell && <Button secondary onPress={() => {
        stop();
        setRetelling(true);
        if (sound) playCue(storyRetelling.intro.cue, guideId);
      }}>Tell it with pictures</Button>}
      <Button secondary icon="refresh" onPress={() => {
        setStory({ kind: 'intro' });
        speak('intro');
      }}>Play the story again</Button>
      <Button secondary onPress={() => leave(onBack)}>Choose another guide</Button>
      <Button icon="check" onPress={() => leave(onClose)}>Done</Button>
    </View>}
    </>}
  </ModalShell>;
}

const styles = StyleSheet.create({
  position: { color: colors.muted, fontFamily: fonts.bold, fontSize: 12 },
  dialogue: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 20 },
  message: { flex: 1, gap: 5 },
  speaker: { fontFamily: fonts.extra, fontSize: 12 },
  caption: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24 },
  choices: { gap: 10 },
  choiceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, borderWidth: 2, borderColor: colors.line, padding: 13, backgroundColor: colors.paper, borderRadius: 17 },
  selected: { backgroundColor: colors.mint, borderColor: colors.green },
  hovered: { borderColor: '#9FC4B2' },
  pressed: { opacity: 0.78 },
  choicePicture: { fontSize: 25 },
  choiceText: { fontFamily: fonts.extra, fontSize: 15, flex: 1 },
  practice: { gap: 9, padding: 12, backgroundColor: '#FFF5E1', borderRadius: 16 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  complete: { fontSize: 24, lineHeight: 32, fontFamily: fonts.extra },
});
