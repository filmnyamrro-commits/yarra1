import {
  BackpackType,
  BoardConnection,
  GlassesType,
  HairStyle,
  HatType,
  OutfitStyle,
  Player,
  ShoeType,
} from '../types/game';

export interface SquareCoord {
  square: number;
  row: number; // 0 (top) to 9 (bottom)
  col: number; // 0 (left) to 9 (right)
  xPercent: number; // center x in 0..100
  yPercent: number; // center y in 0..100
}

export function getSquareCoordinates(square: number): SquareCoord {
  const clamped = Math.max(1, Math.min(100, square));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / 10); // 0..9
  const row = 9 - rowFromBottom; // 9 (bottom) to 0 (top)
  const indexInRow = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? indexInRow : 9 - indexInRow;

  return {
    square: clamped,
    row,
    col,
    xPercent: col * 10 + 5,
    yPercent: row * 10 + 5,
  };
}

export const BOARD_CONNECTIONS: BoardConnection[] = [
  // Ladders (upward)
  {
    id: 'ladder-1',
    type: 'ladder',
    from: 4,
    to: 25,
    primaryColor: '#0284C7',
    secondaryColor: '#BAE6FD',
    label: 'Microscope Boost',
  },
  {
    id: 'ladder-2',
    type: 'ladder',
    from: 13,
    to: 46,
    primaryColor: '#059669',
    secondaryColor: '#A7F3D0',
    label: 'Photosynthesis Climb',
  },
  {
    id: 'ladder-3',
    type: 'ladder',
    from: 27,
    to: 53,
    primaryColor: '#D97706',
    secondaryColor: '#FDE68A',
    label: 'Solar Rocket Lift',
  },
  {
    id: 'ladder-4',
    type: 'ladder',
    from: 33,
    to: 49,
    primaryColor: '#7C3AED',
    secondaryColor: '#DDD6FE',
    label: 'Magnet Pull',
  },
  {
    id: 'ladder-5',
    type: 'ladder',
    from: 42,
    to: 63,
    primaryColor: '#0D9488',
    secondaryColor: '#99F6E4',
    label: 'Water Vapor Rise',
  },
  {
    id: 'ladder-6',
    type: 'ladder',
    from: 50,
    to: 69,
    primaryColor: '#E11D48',
    secondaryColor: '#FECDD3',
    label: 'Kinetic Leap',
  },
  {
    id: 'ladder-7',
    type: 'ladder',
    from: 62,
    to: 81,
    primaryColor: '#2563EB',
    secondaryColor: '#BFDBFE',
    label: 'Circuit Shortcut',
  },
  {
    id: 'ladder-8',
    type: 'ladder',
    from: 74,
    to: 92,
    primaryColor: '#16A34A',
    secondaryColor: '#BBF7D0',
    label: 'Gravity Slingshot',
  },

  // Snakes (downward)
  {
    id: 'snake-1',
    type: 'snake',
    from: 24,
    to: 5,
    primaryColor: '#10B981',
    secondaryColor: '#047857',
    label: 'Slithery Specimen',
  },
  {
    id: 'snake-2',
    type: 'snake',
    from: 38,
    to: 18,
    primaryColor: '#F97316',
    secondaryColor: '#C2410C',
    label: 'Friction Slip',
  },
  {
    id: 'snake-3',
    type: 'snake',
    from: 47,
    to: 26,
    primaryColor: '#8B5CF6',
    secondaryColor: '#5B21B6',
    label: 'Gravity Drop',
  },
  {
    id: 'snake-4',
    type: 'snake',
    from: 56,
    to: 35,
    primaryColor: '#EC4899',
    secondaryColor: '#9D174D',
    label: 'Tectonic Slide',
  },
  {
    id: 'snake-5',
    type: 'snake',
    from: 68,
    to: 48,
    primaryColor: '#06B6D4',
    secondaryColor: '#0E7490',
    label: 'Condensation Drip',
  },
  {
    id: 'snake-6',
    type: 'snake',
    from: 79,
    to: 58,
    primaryColor: '#EAB308',
    secondaryColor: '#A16207',
    label: 'Static Shock',
  },
  {
    id: 'snake-7',
    type: 'snake',
    from: 89,
    to: 67,
    primaryColor: '#EF4444',
    secondaryColor: '#991B1B',
    label: 'Orbit Drift',
  },
  {
    id: 'snake-8',
    type: 'snake',
    from: 97,
    to: 78,
    primaryColor: '#14B8A6',
    secondaryColor: '#115E59',
    label: 'Hypothesis Twist',
  },
];

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Fair', hex: '#FDE2D2' },
  { id: 'peach', label: 'Peach', hex: '#F6C8A8' },
  { id: 'warm', label: 'Warm Tan', hex: '#E0A376' },
  { id: 'caramel', label: 'Caramel', hex: '#C27D4C' },
  { id: 'chestnut', label: 'Chestnut', hex: '#8D5524' },
  { id: 'deep', label: 'Deep', hex: '#5C381F' },
];

export const HAIR_COLORS = [
  { id: 'midnight', label: 'Black', hex: '#1E293B' },
  { id: 'espresso', label: 'Dark Brown', hex: '#4A2C1D' },
  { id: 'chestnut', label: 'Chestnut', hex: '#8B4513' },
  { id: 'honey', label: 'Blonde', hex: '#EAB308' },
  { id: 'ginger', label: 'Ginger', hex: '#EA580C' },
  { id: 'berry', label: 'Berry Pink', hex: '#DB2777' },
  { id: 'ocean', label: 'Ocean Teal', hex: '#0D9488' },
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'wavy', label: 'Long Wavy' },
  { id: 'pigtails', label: 'Pigtails' },
  { id: 'buns', label: 'Space Buns' },
  { id: 'bob', label: 'Classic Bob' },
  { id: 'curly', label: 'Curly Puff' },
  { id: 'spiky', label: 'Spiky Cool' },
  { id: 'sidepart', label: 'Side Part' },
  { id: 'short', label: 'Short Crop' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; label: string }[] = [
  { id: 'labcoat', label: 'Lab Coat' },
  { id: 'explorer', label: 'Explorer Vest' },
  { id: 'spacetee', label: 'Space Tee' },
  { id: 'hoodie', label: 'Cozy Hoodie' },
  { id: 'overalls', label: 'Overalls' },
  { id: 'varsity', label: 'Varsity Jacket' },
];

export const OUTFIT_COLORS = [
  { id: 'sky', label: 'Sky Blue', hex: '#0284C7' },
  { id: 'emerald', label: 'Mint Green', hex: '#059669' },
  { id: 'coral', label: 'Coral Rose', hex: '#E11D48' },
  { id: 'amber', label: 'Sunburst', hex: '#D97706' },
  { id: 'violet', label: 'Grape', hex: '#7C3AED' },
  { id: 'teal', label: 'Lagoon', hex: '#0D9488' },
];

export const GLASSES_OPTIONS: { id: GlassesType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'round', label: 'Round' },
  { id: 'goggles', label: 'Lab Goggles' },
  { id: 'star', label: 'Star Frames' },
];

export const HAT_OPTIONS: { id: HatType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'cap', label: 'Explorer Cap' },
  { id: 'grad', label: 'Brain Cap' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'bow', label: 'Star Bow' },
];

export const BACKPACK_OPTIONS: { id: BackpackType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'science', label: 'Science Kit' },
  { id: 'rocket', label: 'Rocket Pack' },
  { id: 'satchel', label: 'Leaf Satchel' },
];

export const SHOE_OPTIONS: { id: ShoeType; label: string }[] = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'boots', label: 'Rain Boots' },
  { id: 'rocketboots', label: 'Rocket Boots' },
  { id: 'loafers', label: 'Loafers' },
];

export const INITIAL_PLAYERS: Player[] = [
  {
    id: 1,
    name: 'Maya',
    accentColor: '#E11D48',
    position: 1,
    points: 0,
    correctCount: 0,
    wrongCount: 0,
    character: {
      gender: 'girl',
      skinTone: '#F6C8A8',
      hairStyle: 'pigtails',
      hairColor: '#4A2C1D',
      outfitStyle: 'labcoat',
      outfitColor: '#E11D48',
      glasses: 'round',
      hat: 'none',
      backpack: 'science',
      shoes: 'sneakers',
    },
  },
  {
    id: 2,
    name: 'Zoe',
    accentColor: '#7C3AED',
    position: 1,
    points: 0,
    correctCount: 0,
    wrongCount: 0,
    character: {
      gender: 'girl',
      skinTone: '#C27D4C',
      hairStyle: 'buns',
      hairColor: '#1E293B',
      outfitStyle: 'spacetee',
      outfitColor: '#7C3AED',
      glasses: 'none',
      hat: 'bow',
      backpack: 'rocket',
      shoes: 'rocketboots',
    },
  },
  {
    id: 3,
    name: 'Leo',
    accentColor: '#0284C7',
    position: 1,
    points: 0,
    correctCount: 0,
    wrongCount: 0,
    character: {
      gender: 'boy',
      skinTone: '#E0A376',
      hairStyle: 'spiky',
      hairColor: '#8B4513',
      outfitStyle: 'explorer',
      outfitColor: '#0284C7',
      glasses: 'goggles',
      hat: 'cap',
      backpack: 'satchel',
      shoes: 'boots',
    },
  },
  {
    id: 4,
    name: 'Noah',
    accentColor: '#059669',
    position: 1,
    points: 0,
    correctCount: 0,
    wrongCount: 0,
    character: {
      gender: 'boy',
      skinTone: '#8D5524',
      hairStyle: 'curly',
      hairColor: '#1E293B',
      outfitStyle: 'hoodie',
      outfitColor: '#059669',
      glasses: 'none',
      hat: 'none',
      backpack: 'science',
      shoes: 'sneakers',
    },
  },
];
