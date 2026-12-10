export type Gender = 'girl' | 'boy';

export type HairStyle =
  | 'wavy'
  | 'pigtails'
  | 'buns'
  | 'curly'
  | 'bob'
  | 'spiky'
  | 'sidepart'
  | 'short';

export type OutfitStyle =
  | 'labcoat'
  | 'explorer'
  | 'spacetee'
  | 'hoodie'
  | 'overalls'
  | 'varsity';

export type GlassesType = 'none' | 'round' | 'goggles' | 'star';
export type HatType = 'none' | 'cap' | 'grad' | 'beanie' | 'bow';
export type BackpackType = 'none' | 'rocket' | 'science' | 'satchel';
export type ShoeType = 'sneakers' | 'boots' | 'rocketboots' | 'loafers';

export interface CharacterConfig {
  gender: Gender;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  glasses: GlassesType;
  hat: HatType;
  backpack: BackpackType;
  shoes: ShoeType;
}

export interface Player {
  id: number;
  name: string;
  accentColor: string;
  position: number; // 1 to 40
  correctCount: number;
  wrongCount: number;
  character: CharacterConfig;
}

export type PlayerCount = 2 | 3 | 4;
export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type DifficultySetting = GradeLevel | 'random';
export type TimerSeconds = 10 | 15 | 20 | 25 | 30 | 35;

export type ScienceTopic =
  | 'Human body'
  | 'Animals and plants'
  | 'Ecosystems'
  | 'Solar system'
  | 'Weather and climate'
  | 'Matter and materials'
  | 'Energy'
  | 'Force and motion'
  | 'Electricity and magnetism'
  | 'Earth science'
  | 'Water cycle'
  | 'Scientific experiments';

export interface ScienceQuestion {
  id: string;
  grade: GradeLevel;
  topic: ScienceTopic;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface BoardConnection {
  id: string;
  type: 'ladder' | 'snake';
  from: number;
  to: number;
  primaryColor: string;
  secondaryColor: string;
  label: string;
}

export type GameScreen = 'welcome' | 'customize' | 'difficulty' | 'playing' | 'victory';

export type TurnPhase =
  | 'answering'
  | 'answered_correct'
  | 'answered_wrong'
  | 'rolling'
  | 'moving';
