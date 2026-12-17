import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import type { WordPictureId } from '../data/printFirstWords';
import { colors } from './theme';

const clay = '#D89770';
const wood = '#C8A178';
const sky = '#A6C8E5';
const leaf = '#8DB69B';
const skin = '#E1B18A';

// Original word-meaning illustrations. Shape and outline carry the distinction;
// neither a printed answer nor a color-only cue appears inside the drawings.
export const wordPictureArt: Record<WordPictureId, React.ReactElement> = {
  map: <G>
    <Polygon points="28,38 76,23 124,36 172,22 172,123 124,139 76,125 28,140" fill="#FFFDF5" />
    <Polygon points="76,23 124,36 124,139 76,125" fill="#E7F0E8" stroke="none" />
    <Path d="M76 24V125M124 37V138" fill="none" stroke="#80978E" strokeWidth={2.5} />
    <Path d="M30 88Q51 68 75 88V118Q50 100 30 115" fill={sky} stroke="none" />
    <Path d="M46 61C67 48 85 69 92 87S119 113 142 84" fill="none" stroke={colors.green} strokeWidth={5} strokeDasharray="7 7" />
    <Circle cx={46} cy={61} r={6} fill={colors.paper} />
    <Path d="M155 65c0 10-13 22-13 22s-13-12-13-22a13 13 0 1 1 26 0Z" fill={clay} />
    <Circle cx={142} cy={65} r={4} fill={colors.paper} strokeWidth={2} />
  </G>,
  pig: <G>
    <Path d="M44 84C22 67 17 93 31 95c16 2 13-23 0-14" fill="none" />
    <Rect x={67} y={111} width={13} height={27} rx={4} fill="#E8A5AA" />
    <Rect x={107} y={111} width={13} height={27} rx={4} fill="#E8A5AA" />
    <Ellipse cx={95} cy={87} rx={53} ry={36} fill="#F1B9BB" />
    <Path d="m121 57 4-26 22 19m7 11 10-22 4 31" fill="#E99FA8" />
    <Ellipse cx={137} cy={76} rx={30} ry={28} fill="#F1B9BB" />
    <Ellipse cx={157} cy={83} rx={19} ry={14} fill="#E99FA8" />
    <Circle cx={141} cy={68} r={3.5} fill={colors.ink} stroke="none" />
    <Ellipse cx={151} cy={83} rx={2.5} ry={4} fill={colors.ink} stroke="none" />
    <Ellipse cx={163} cy={83} rx={2.5} ry={4} fill={colors.ink} stroke="none" />
    <Path d="M68 134h11m29 0h11" fill="none" />
  </G>,
  pot: <G>
    <Path d="M100 79V30" fill="none" stroke={colors.green} strokeWidth={6} />
    <Path d="M99 52C72 54 60 41 65 26c22-2 35 8 34 26Z" fill={leaf} />
    <Path d="M102 60c-1-25 18-40 39-36 5 20-9 35-39 36Z" fill="#B7CF9C" />
    <Path d="M58 75h84l-12 59q-30 14-60 0Z" fill={clay} />
    <Ellipse cx={100} cy={75} rx={44} ry={11} fill="#84634D" />
    <Path d="M100 74V59" fill="none" stroke={colors.green} strokeWidth={6} />
    <Path d="M56 75q44 21 88 0v15q-44 20-88 0Z" fill="#E8B28B" />
    <Path d="M78 116q22 7 44 0" fill="none" stroke="#8B583D" strokeWidth={3} />
  </G>,
  sad: <G>
    <Circle cx={100} cy={78} r={55} fill="#F7D480" />
    <Path d="m69 56 17-7m28 0 17 7" fill="none" />
    <Ellipse cx={80} cy={73} rx={4} ry={5} fill={colors.ink} stroke="none" />
    <Ellipse cx={120} cy={73} rx={4} ry={5} fill={colors.ink} stroke="none" />
    <Path d="M78 109q22-27 44 0" fill="none" strokeWidth={5} />
    <Path d="M136 79c-4 7-10 13-10 18a10 10 0 0 0 20 0c0-5-6-11-10-18Z" fill={sky} strokeWidth={3} />
  </G>,
  cat: <G>
    <Path d="M113 119c45 29 73-23 49-41-12-9-18 11-5 12" fill="none" strokeWidth={16} />
    <Path d="M113 119c45 29 73-23 49-41-12-9-18 11-5 12" fill="none" stroke="#DDB37A" strokeWidth={9} />
    <Ellipse cx={85} cy={107} rx={33} ry={33} fill="#DDB37A" />
    <Path d="m56 43-3-27 25 17m14 0 23-17-5 29" fill="#DDB37A" />
    <Circle cx={85} cy={59} r={32} fill="#EACB9E" />
    <Path d="m60 35-1-10 9 8m34 0 9-8-2 11" fill="#D28F81" strokeWidth={2} />
    <Path d="M85 29v12m-13-9 5 10m21-10-5 10" fill="none" strokeWidth={3} />
    <Circle cx={71} cy={56} r={3.5} fill={colors.ink} stroke="none" />
    <Circle cx={99} cy={56} r={3.5} fill={colors.ink} stroke="none" />
    <Path d="m79 69 6 6 6-6Z" fill="#CB8177" strokeWidth={2} />
    <Path d="M85 76v5m0 0q-6 8-12 0m12 0q6 8 12 0M53 65l-24-6m24 14-24 4m88-12 21-6m-21 14 21 4" fill="none" strokeWidth={3} />
    <Ellipse cx={66} cy={137} rx={15} ry={7} fill="#EACB9E" />
    <Ellipse cx={104} cy={137} rx={15} ry={7} fill="#EACB9E" />
  </G>,
  cap: <G>
    <Path d="M41 105C37 63 57 36 94 34c38-2 63 25 65 72Z" fill={sky} />
    <Path d="M95 35q15 31 12 68M46 99q52-13 111 5" fill="none" stroke="#426D91" strokeWidth={3} />
    <Ellipse cx={96} cy={34} rx={9} ry={4} fill="#426D91" />
    <Path d="M41 105q63-3 116-4l25 14c-19 19-64 17-86 5l-55-1Z" fill="#6E9DC4" />
    <Path d="M96 120q27-19 61-19" fill="none" strokeWidth={3} />
  </G>,
  mat: <G>
    <Path d="m44 48 118 0 20 83H20Z" fill="#E8C693" />
    <Path d="m51 58 102 0 13 60H34Z" fill="#F8E8C9" strokeWidth={2.5} />
    <Path d="M42 78h115M37 96h124" fill="none" stroke={colors.green} strokeWidth={7} />
    <Path d="m45 48-1-12m19 12V36m19 12V36m19 12V36m19 12V36m19 12V36m19 12 2-12M24 132l-3 11m25-11-2 11m25-11-1 11m25-11v11m25-11 1 11m25-11 2 11m25-11 3 11" fill="none" strokeWidth={3} />
  </G>,
  gap: <G>
    <Rect x={25} y={40} width={52} height={82} rx={4} fill="#B4CFC0" />
    <Rect x={123} y={40} width={52} height={82} rx={4} fill={sky} />
    <Rect x={84} y={46} width={32} height={71} rx={3} fill="#FFF2CA" stroke="none" />
    <Path d="M77 133h46m-38-7-8 7 8 7m30-14 8 7-8 7" fill="none" strokeWidth={3} />
  </G>,
  pin: <G>
    <Path d="m71 47 7-6 66 88 5 16-14-10Z" fill="#B9CAD0" />
    <Circle cx={65} cy={36} r={21} fill="#C7766B" />
    <Circle cx={59} cy={29} r={5} fill="#F2D2C5" stroke="none" />
    <Path d="m82 54 49 66" stroke={colors.paper} strokeWidth={2} />
  </G>,
  dig: <G>
    <Path d="M23 143h154" stroke="#82978B" strokeWidth={3} />
    <Path d="m61 92-12 34-15 4m39-38 18 31 18 5" fill="none" stroke="#4C718B" strokeWidth={12} />
    <Path d="m61 92-12 34-15 4m39-38 18 31 18 5" fill="none" strokeWidth={4} />
    <Path d="M45 54q13-10 25 3l16 29-27 15-18-28Z" fill={sky} />
    <Path d="m68 61 22 12 28-3M47 68l36 24 42-3" fill="none" stroke={skin} strokeWidth={10} />
    <Path d="m68 61 22 12 28-3M47 68l36 24 42-3" fill="none" strokeWidth={3} />
    <Path d="m110 43 25 74" fill="none" stroke={wood} strokeWidth={9} />
    <Path d="m110 43 25 74" fill="none" strokeWidth={3} />
    <Path d="M105 32h15v12h-15Z" fill="none" strokeWidth={4} />
    <Path d="m127 110 17-6 13 29q-8 14-22 8Z" fill="#AFBEC3" />
    <Ellipse cx={145} cy={143} rx={25} ry={7} fill="#6D5B4E" strokeWidth={2} />
    <Path d="M154 140q12-29 28 0Z" fill={wood} strokeWidth={3} />
    <Path d="M59 44v11" stroke={skin} strokeWidth={10} />
    <Circle cx={59} cy={31} r={14} fill={skin} />
    <Path d="M46 28q3-16 16-10l9 9" fill="#735444" strokeWidth={3} />
    <Circle cx={65} cy={31} r={2} fill={colors.ink} stroke="none" />
  </G>,
  sit: <G>
    <Path d="M24 143h153" stroke="#82978B" strokeWidth={3} />
    <Rect x={49} y={51} width={12} height={50} rx={4} fill={wood} />
    <Rect x={53} y={94} width={81} height={11} rx={3} fill={wood} />
    <Path d="m60 105-5 34m70-34 5 34" fill="none" strokeWidth={6} />
    <Path d="M76 96h36v36h17M69 103h26v33h16" fill="none" stroke="#4C718B" strokeWidth={12} />
    <Path d="M76 96h36v36h17M69 103h26v33h16" fill="none" strokeWidth={3} />
    <Path d="M64 56q15-11 25 6l8 31H65Z" fill="#9BBCAC" />
    <Path d="m86 66 12 20 16 3" fill="none" stroke={skin} strokeWidth={10} />
    <Path d="m86 66 12 20 16 3" fill="none" strokeWidth={3} />
    <Path d="M75 46v10" stroke={skin} strokeWidth={10} />
    <Circle cx={75} cy={32} r={15} fill={skin} />
    <Path d="M62 28q3-17 18-10l8 11" fill="#735444" strokeWidth={3} />
    <Circle cx={82} cy={32} r={2} fill={colors.ink} stroke="none" />
  </G>,
  mop: <G>
    <Ellipse cx={149} cy={140} rx={31} ry={8} fill="#B7D6E6" stroke="#658B9A" strokeWidth={2.5} />
    <Path d="m82 20 27 91" fill="none" strokeWidth={12} />
    <Path d="m82 20 27 91" fill="none" stroke={wood} strokeWidth={6} />
    <Path d="M94 106q-11 12-14 31m21-29q-7 11-4 32m10-30q0 15 5 28m2-29q9 13 9 31m-4-33q12 11 18 26" fill="none" strokeWidth={8} />
    <Path d="M94 106q-11 12-14 31m21-29q-7 11-4 32m10-30q0 15 5 28m2-29q9 13 9 31m-4-33q12 11 18 26" fill="none" stroke="#B5CBD2" strokeWidth={4} />
    <Path d="m94 100 27-6 5 13-29 7Z" fill="#83AAB5" />
    <Path d="m99 98-5-14" fill="none" strokeWidth={3} />
  </G>,
  dot: <G>
    <Circle cx={100} cy={80} r={27} fill={colors.ink} stroke="none" />
  </G>,
};

const fallbackLabels: Record<WordPictureId, string> = {
  map: 'A folded sheet shows a route and a marked destination.',
  pig: 'A farm animal has a round snout, pointed ears and a curly tail.',
  pot: 'A small leafy plant grows from soil in a clay container.',
  sad: 'A face has a downturned mouth and a tear beside one eye.',
  cat: 'An animal has pointed ears, whiskers and a long curled tail.',
  cap: 'A hat has a rounded top and a short brim.',
  mat: 'A striped floor covering lies flat with fringe at its edges.',
  gap: 'Two upright blocks stand apart with open space and arrows below.',
  pin: 'A slender metal needle has a round head and a sharp point.',
  dig: 'A child uses a small spade to move soil beside a hole.',
  sit: 'A child rests on a chair with bent knees and feet on the ground.',
  mop: 'Cleaning strands hang from a tilted handle beside a small puddle.',
  dot: 'One solid round mark stands alone.',
};

export function WordPicture({ picture, size = 160, label, decorative = false }: {
  picture: WordPictureId; size?: number; label?: string; decorative?: boolean;
}) {
  return <View
    accessible={!decorative}
    accessibilityRole={decorative ? undefined : 'image'}
    accessibilityLabel={decorative ? undefined : label ?? fallbackLabels[picture]}
    accessibilityElementsHidden={decorative}
    importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
    aria-hidden={decorative}
    style={{ width: size, maxWidth: '100%', aspectRatio: 5 / 4 }}
  >
    <Svg width="100%" height="100%" viewBox="0 0 200 160" accessible={false} aria-hidden>
      <Rect x={5} y={5} width={190} height={150} rx={20} fill={colors.cream} />
      <G stroke={colors.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
        {wordPictureArt[picture]}
      </G>
    </Svg>
  </View>;
}
