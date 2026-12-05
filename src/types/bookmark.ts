export type BookmarkCategory = 'Reading' | 'Design' | 'Tools' | 'Culture';

export type PastelKey =
  | 'sage'
  | 'butter'
  | 'lavender'
  | 'rose'
  | 'sky'
  | 'apricot';

export interface SvgPathPrimitive {
  d: string;
  strokeWidth?: number;
  fill?: 'none' | 'ink';
}

export interface SvgCirclePrimitive {
  cx: number;
  cy: number;
  r: number;
  strokeWidth?: number;
  fill?: 'none' | 'ink';
}

export interface CharacterSketchData {
  characterLabel: string;
  paths: SvgPathPrimitive[];
  circles: SvgCirclePrimitive[];
}

export interface BookmarkItem {
  id: string;
  url: string;
  domain: string;
  title: string;
  note: string;
  category: BookmarkCategory;
  pastel: PastelKey;
  pinned: boolean;
  visits: number;
  createdAt: string;
  lastVisitedAt?: string;
  imageUrl?: string;
  sketch?: CharacterSketchData;
}

export const PASTEL_PALETTE: Record<
  PastelKey,
  { label: string; bg: string; hoverBg: string; border: string }
> = {
  sage: {
    label: 'Sage Tint',
    bg: '#D8E1D3',
    hoverBg: '#CEDAC7',
    border: 'rgba(42, 54, 39, 0.22)',
  },
  butter: {
    label: 'Buttercream',
    bg: '#EDE0BC',
    hoverBg: '#E7D7AB',
    border: 'rgba(72, 56, 26, 0.22)',
  },
  lavender: {
    label: 'Pressed Iris',
    bg: '#DFD7E6',
    hoverBg: '#D5CBE0',
    border: 'rgba(54, 42, 66, 0.22)',
  },
  rose: {
    label: 'Dusty Rose',
    bg: '#EAD4D0',
    hoverBg: '#E3C7C2',
    border: 'rgba(74, 41, 38, 0.22)',
  },
  sky: {
    label: 'Chalk Sky',
    bg: '#D2E0E6',
    hoverBg: '#C5D7DF',
    border: 'rgba(35, 55, 66, 0.22)',
  },
  apricot: {
    label: 'Warm Peach',
    bg: '#ECDAC8',
    hoverBg: '#E6CEB6',
    border: 'rgba(78, 49, 28, 0.22)',
  },
};

export const CATEGORIES: BookmarkCategory[] = [
  'Reading',
  'Design',
  'Tools',
  'Culture',
];

export const PASTEL_KEYS: PastelKey[] = [
  'sage',
  'butter',
  'lavender',
  'rose',
  'sky',
  'apricot',
];
