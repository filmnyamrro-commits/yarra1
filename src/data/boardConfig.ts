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

export const TOTAL_SQUARES = 40;
export const BOARD_COLS = 8;
export const BOARD_ROWS = 5;

export interface SquareCoord {
  square: number;
  row: number; // 0 (top) to 4 (bottom)
  col: number; // 0 (left) to 7 (right)
  xPercent: number; // center x in 0..100
  yPercent: number; // center y in 0..100
  svgX: number; // center x in 0..(BOARD_COLS*10)
  svgY: number; // center y in 0..(BOARD_ROWS*10)
}

export function getSquareCoordinates(square: number): SquareCoord {
  const clamped = Math.max(1, Math.min(TOTAL_SQUARES, square));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / BOARD_COLS); // 0..4
  const row = BOARD_ROWS - 1 - rowFromBottom; // 4 (bottom) to 0 (top)
  const indexInRow = zeroBased % BOARD_COLS;
  const col =
    rowFromBottom % 2 === 0 ? indexInRow : BOARD_COLS - 1 - indexInRow;

  return {
    square: clamped,
    row,
    col,
    xPercent: ((col + 0.5) / BOARD_COLS) * 100,
    yPercent: ((row + 0.5) / BOARD_ROWS) * 100,
    svgX: col * 10 + 5,
    svgY: row * 10 + 5,
  };
}

export const BOARD_CONNECTIONS: BoardConnection[] = [
  // 5 Ladders (upward)
  {
    id: 'ladder-1',
    type: 'ladder',
    from: 3,
    to: 18,
    primaryColor: '#0284C7',
    secondaryColor: '#BAE6FD',
    label: 'Microscope Boost',
  },
  {
    id: 'ladder-2',
    type: 'ladder',
    from: 7,
    to: 22,
    primaryColor: '#059669',
    secondaryColor: '#A7F3D0',
    label: 'Photosynthesis Climb',
  },
  {
    id: 'ladder-3',
    type: 'ladder',
    from: 11,
    to: 26,
    primaryColor: '#D97706',
    secondaryColor: '#FDE68A',
    label: 'Solar Rocket Lift',
  },
  {
    id: 'ladder-4',
    type: 'ladder',
    from: 16,
    to: 31,
    primaryColor: '#7C3AED',
    secondaryColor: '#DDD6FE',
    label: 'Magnet Pull',
  },
  {
    id: 'ladder-5',
    type: 'ladder',
    from: 21,
    to: 38,
    primaryColor: '#0D9488',
    secondaryColor: '#99F6E4',
    label: 'Gravity Slingshot',
  },

  // 5 Snakes (downward)
  {
    id: 'snake-1',
    type: 'snake',
    from: 14,
    to: 4,
    primaryColor: '#10B981',
    secondaryColor: '#047857',
    label: 'Slithery Specimen',
  },
  {
    id: 'snake-2',
    type: 'snake',
    from: 24,
    to: 8,
    primaryColor: '#F97316',
    secondaryColor: '#C2410C',
    label: 'Friction Slip',
  },
  {
    id: 'snake-3',
    type: 'snake',
    from: 29,
    to: 12,
    primaryColor: '#8B5CF6',
    secondaryColor: '#5B21B6',
    label: 'Gravity Drop',
  },
  {
    id: 'snake-4',
    type: 'snake',
    from: 35,
    to: 19,
    primaryColor: '#EC4899',
    secondaryColor: '#9D174D',
    label: 'Condensation Drip',
  },
  {
    id: 'snake-5',
    type: 'snake',
    from: 39,
    to: 27,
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
