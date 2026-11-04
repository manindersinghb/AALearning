import { ImageSourcePropType } from 'react-native';
import { GuideId } from './model';
export type Guide = { id: GuideId; name: string; world: string; description: string; greeting: string; encouragement: string; color: string; ink: string; image: ImageSourcePropType | null };
export const guides: Guide[] = [
  { id: 'pip', name: 'Pip', world: 'Your little star', description: 'A little wonder in every day.', greeting: 'Let’s discover something wonderful.', encouragement: 'Every little step helps you grow!', color: '#FFF3CD', ink: '#8B671E', image: require('../../assets/images/pip-star.png') },
  { id: 'labrador', name: 'Sunny', world: 'Your Labrador buddy', description: 'Little paws. Big curiosity.', greeting: 'Ready to sniff out a new discovery?', encouragement: 'Paws up! You gave it a lovely try!', color: '#F7EDD8', ink: '#8A6A37', image: require('../../assets/images/guide-labrador.png') },
  { id: 'chase', name: 'Chase', world: 'Paw Patrol', description: 'A friendly teammate for every little discovery.', greeting: 'Ready for a learning adventure?', encouragement: 'Great teamwork, little explorer!', color: '#E6EFFF', ink: '#3C65A3', image: require('../../assets/images/guide-chase.png') },
  { id: 'princess', name: 'Princess Luna', world: 'Princess stories', description: 'A kingdom of kind discoveries.', greeting: 'A little curiosity is a magical thing.', encouragement: 'Your kindness and curiosity shine!', color: '#F4E8F6', ink: '#8A518B', image: require('../../assets/images/guide-princess.png') },
  { id: 'doraemon', name: 'Doraemon', world: 'A pocket of wonder', description: 'Big imagination. Little steps.', greeting: 'There’s so much we can discover together!', encouragement: 'What a wonderful discovery!', color: '#E2F5FF', ink: '#297AA2', image: require('../../assets/images/guide-doraemon.png') },
  { id: 'kpop', name: 'Nova', world: 'K-pop club', description: 'Find your voice and your rhythm.', greeting: 'Let’s learn at your own rhythm!', encouragement: 'That’s your own wonderful rhythm!', color: '#EDE6FF', ink: '#7752AC', image: require('../../assets/images/guide-kpop.png') },
];
export function guideFor(id: GuideId | undefined) { return guides.find(g => g.id === id) ?? guides[0]!; }
