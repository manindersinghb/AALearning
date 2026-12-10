import type { AudioSource } from 'expo-audio';

export const chaseVoice: Record<'sample' | 'clue' | 'surprise', { source: AudioSource; caption: string }> = {
  sample: {
    source: require('../../assets/audio/tutor/chase-voice-design/approved-sample.wav'),
    caption: 'Come on, it’s in the top drawer. Wait, it’s empty? No way, that’s impossible! I’m sure I put it there.',
  },
  clue: {
    source: require('../../assets/audio/tutor/chase-voice-design/top-drawer.wav'),
    caption: 'Come on, it’s in the top drawer.',
  },
  surprise: {
    source: require('../../assets/audio/tutor/chase-voice-design/empty-drawer.wav'),
    caption: 'Wait, it’s empty? No way, that’s impossible! I’m sure I put it there.',
  },
};
