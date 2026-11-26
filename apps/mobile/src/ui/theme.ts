// Kaika brand, taken from kaika.health: text wordmark, warm off white page (#faf3f1), light only,
// plain and calm. Fonts are a placeholder pair (Fraunces serif, Inter sans) until the site's own
// font names are confirmed; change them here and nowhere else.
import type { Phase } from '@kaika/ml';

export const colors = {
  bg: '#faf3f1',
  card: '#ffffff',
  ink: '#2b1b24',
  muted: '#7d6872',
  line: '#ecdcd6',
  plum: '#5b2a45',
  rose: '#c8577a',
  roseSoft: '#f6dde4',
  warn: '#a4452c',
};

export const phaseColor: Record<Phase, string> = {
  period: '#c8577a',
  follicular: '#6f9f88',
  fertile: '#d99a4e',
  luteal: '#8a6fb0',
  unknown: '#cbbcc2',
};

export const phaseName: Record<Phase, string> = {
  period: 'Period',
  follicular: 'Before ovulation',
  fertile: 'Likely fertile window',
  luteal: 'After ovulation',
  unknown: 'Not enough data yet',
};

export const fonts = {
  serif: 'Fraunces_600SemiBold',
  serifRegular: 'Fraunces_400Regular',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansBold: 'Inter_600SemiBold',
};

export const space = { xs: 4, s: 8, m: 16, l: 24, xl: 32 };
export const radius = { s: 10, m: 16, l: 24, pill: 999 };
