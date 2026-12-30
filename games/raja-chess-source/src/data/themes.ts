import type { BoardThemeId, PieceStyleId } from '../chess/types';

export interface BoardTheme {
  id: BoardThemeId;
  nameSi: string;
  nameEn: string;
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  coordLight: string;
  coordDark: string;
  border: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  midnight: {
    id: 'midnight',
    nameSi: 'මැදියම් අඳුර',
    nameEn: 'Midnight Dark',
    lightSquare: '#475569',
    darkSquare: '#1e293b',
    selectedSquare: 'rgba(212, 166, 68, 0.58)',
    lastMoveLight: 'rgba(232, 196, 104, 0.36)',
    lastMoveDark: 'rgba(212, 166, 68, 0.32)',
    coordLight: '#cbd5e1',
    coordDark: '#94a3b8',
    border: '#334155',
  },
  wood: {
    id: 'wood',
    nameSi: 'සම්භාව්‍ය ලී',
    nameEn: 'Classic Wood',
    lightSquare: '#e8cfa6',
    darkSquare: '#9c6844',
    selectedSquare: 'rgba(234, 179, 8, 0.6)',
    lastMoveLight: 'rgba(245, 208, 66, 0.45)',
    lastMoveDark: 'rgba(217, 164, 38, 0.45)',
    coordLight: '#734525',
    coordDark: '#f3e1c2',
    border: '#6b4226',
  },
  royalGold: {
    id: 'royalGold',
    nameSi: 'රාජකීය රන්',
    nameEn: 'Royal Gold',
    lightSquare: '#e5d5b3',
    darkSquare: '#5e4926',
    selectedSquare: 'rgba(250, 204, 21, 0.6)',
    lastMoveLight: 'rgba(212, 166, 68, 0.48)',
    lastMoveDark: 'rgba(212, 166, 68, 0.42)',
    coordLight: '#4a381b',
    coordDark: '#f1e4c7',
    border: '#b5872a',
  },
  marble: {
    id: 'marble',
    nameSi: 'කිරිගරුඬ',
    nameEn: 'Marble',
    lightSquare: '#e2e8f0',
    darkSquare: '#64748b',
    selectedSquare: 'rgba(212, 166, 68, 0.58)',
    lastMoveLight: 'rgba(234, 179, 8, 0.4)',
    lastMoveDark: 'rgba(234, 179, 8, 0.35)',
    coordLight: '#334155',
    coordDark: '#f1f5f9',
    border: '#475569',
  },
  forest: {
    id: 'forest',
    nameSi: 'වනාන්තර හරිත',
    nameEn: 'Forest',
    lightSquare: '#d8e2c7',
    darkSquare: '#4a6b4e',
    selectedSquare: 'rgba(234, 179, 8, 0.6)',
    lastMoveLight: 'rgba(234, 179, 8, 0.42)',
    lastMoveDark: 'rgba(234, 179, 8, 0.36)',
    coordLight: '#2f4933',
    coordDark: '#e9f0dc',
    border: '#36523a',
  },
  ocean: {
    id: 'ocean',
    nameSi: 'සාගර නිල්',
    nameEn: 'Ocean',
    lightSquare: '#cfe0ee',
    darkSquare: '#396285',
    selectedSquare: 'rgba(234, 179, 8, 0.58)',
    lastMoveLight: 'rgba(234, 179, 8, 0.42)',
    lastMoveDark: 'rgba(234, 179, 8, 0.38)',
    coordLight: '#22425e',
    coordDark: '#e3eef7',
    border: '#284a68',
  },
};

export const BOARD_THEME_LIST: BoardTheme[] = Object.values(BOARD_THEMES);

export interface PieceStyleMeta {
  id: PieceStyleId;
  nameSi: string;
  nameEn: string;
  descriptionSi: string;
  descriptionEn: string;
}

export const PIECE_STYLES: PieceStyleMeta[] = [
  {
    id: 'royal',
    nameSi: 'රාජකීය (Royal)',
    nameEn: 'Royal',
    descriptionSi: 'රන්වන් දාර සහිත රාජකීය විලාසය',
    descriptionEn: 'Rich ivory & obsidian pieces with refined gold trim',
  },
  {
    id: 'classic',
    nameSi: 'සම්භාව්‍ය (Classic)',
    nameEn: 'Classic',
    descriptionSi: 'සාම්ප්‍රදායික ස්ටෝන්ටන් තරග විලාසය',
    descriptionEn: 'Traditional high-contrast tournament Staunton look',
  },
  {
    id: 'modern',
    nameSi: 'නවීන (Modern)',
    nameEn: 'Modern',
    descriptionSi: 'පිරිසිදු හා පැහැදිලි නවීන හැඩතල',
    descriptionEn: 'Crisp minimalist silhouettes with bold clarity',
  },
];
