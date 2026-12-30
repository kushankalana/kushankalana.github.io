import type { DifficultyLevel } from '../chess/types';

export interface DifficultyConfig {
  id: DifficultyLevel;
  labelSi: string;
  labelEn: string;
  eloEstimate: number;
  skillLevel: number; // Stockfish UCI Skill Level (0 - 20)
  depth: number; // Stockfish search depth
  moveTimeMs: number; // Max think time in ms
  minDelayMs: number; // Natural feel minimum delay
  descriptionSi: string;
  descriptionEn: string;
}

export const DIFFICULTY_PRESETS: Record<DifficultyLevel, DifficultyConfig> = {
  beginner: {
    id: 'beginner',
    labelSi: 'ආරම්භක',
    labelEn: 'Beginner',
    eloEstimate: 800,
    skillLevel: 1,
    depth: 2,
    moveTimeMs: 250,
    minDelayMs: 420,
    descriptionSi: 'චෙස් අලුතින් ඉගෙන ගන්නා අය සඳහා සුදුසුයි.',
    descriptionEn: 'Ideal for newcomers learning the basics.',
  },
  easy: {
    id: 'easy',
    labelSi: 'පහසු',
    labelEn: 'Easy',
    eloEstimate: 1150,
    skillLevel: 5,
    depth: 5,
    moveTimeMs: 450,
    minDelayMs: 480,
    descriptionSi: 'සාමාන්‍ය පුහුණුව සඳහා මෘදු අභියෝගයක්.',
    descriptionEn: 'Relaxed challenge for casual practice.',
  },
  medium: {
    id: 'medium',
    labelSi: 'මධ්‍යම',
    labelEn: 'Medium',
    eloEstimate: 1550,
    skillLevel: 10,
    depth: 9,
    moveTimeMs: 750,
    minDelayMs: 520,
    descriptionSi: 'උපක්‍රමශීලී ක්‍රීඩකයින් සඳහා සමබර මට්ටම.',
    descriptionEn: 'Balanced tactical opponent for club players.',
  },
  hard: {
    id: 'hard',
    labelSi: 'අපහසු',
    labelEn: 'Hard',
    eloEstimate: 2050,
    skillLevel: 16,
    depth: 13,
    moveTimeMs: 1200,
    minDelayMs: 580,
    descriptionSi: 'පළපුරුදු ක්‍රීඩකයින් සඳහා ශක්තිමත් Stockfish අභියෝගය.',
    descriptionEn: 'Strong Stockfish play for experienced players.',
  },
  expert: {
    id: 'expert',
    labelSi: 'විශේෂඥ',
    labelEn: 'Expert',
    eloEstimate: 2600,
    skillLevel: 20,
    depth: 17,
    moveTimeMs: 1800,
    minDelayMs: 650,
    descriptionSi: 'උපරිම ශක්තියෙන් ක්‍රීඩා කරන Stockfish ග්‍රෑන්ඩ්මාස්ටර් මට්ටම.',
    descriptionEn: 'Maximum Stockfish strength at Grandmaster level.',
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTY_PRESETS.beginner,
  DIFFICULTY_PRESETS.easy,
  DIFFICULTY_PRESETS.medium,
  DIFFICULTY_PRESETS.hard,
  DIFFICULTY_PRESETS.expert,
];
