import type { TimeControl } from '../chess/types';

export const TIME_CONTROLS: TimeControl[] = [
  { id: 'bullet-1-0', category: 'bullet', label: '1+0', initialSeconds: 60, incrementSeconds: 0 },
  { id: 'bullet-2-1', category: 'bullet', label: '2+1', initialSeconds: 120, incrementSeconds: 1 },
  { id: 'blitz-3-0', category: 'blitz', label: '3+0', initialSeconds: 180, incrementSeconds: 0 },
  { id: 'blitz-5-0', category: 'blitz', label: '5+0', initialSeconds: 300, incrementSeconds: 0 },
  { id: 'rapid-10-0', category: 'rapid', label: '10+0', initialSeconds: 600, incrementSeconds: 0 },
  { id: 'rapid-15-10', category: 'rapid', label: '15+10', initialSeconds: 900, incrementSeconds: 10 },
  { id: 'classical-30-0', category: 'classical', label: '30+0', initialSeconds: 1800, incrementSeconds: 0 },
  { id: 'unlimited', category: 'unlimited', label: '∞', initialSeconds: 0, incrementSeconds: 0 },
];

export function createCustomTimeControl(minutes: number, incrementSeconds: number): TimeControl {
  const safeMin = Math.max(1, Math.min(180, Math.floor(minutes)));
  const safeInc = Math.max(0, Math.min(60, Math.floor(incrementSeconds)));
  return {
    id: `custom-${safeMin}-${safeInc}`,
    category: 'custom',
    label: `${safeMin}+${safeInc}`,
    initialSeconds: safeMin * 60,
    incrementSeconds: safeInc,
  };
}
