import type { ComponentType } from 'react';
import { Cards } from './Cards';
import { ComesBack } from './ComesBack';
import { HowMany } from './HowMany';
import { OneRoad } from './OneRoad';
import { Quiz } from './Quiz';
import { Slowest } from './Slowest';

export interface StepProps { done: boolean; finish: () => void; goTo: (step: number) => void }
export const STEPS: { name: string; minutes: number; view: ComponentType<StepProps> }[] = [
  { name: 'The slowest flow wins', minutes: 5, view: Slowest },
  { name: 'One road', minutes: 8, view: OneRoad },
  { name: 'Route cards', minutes: 9, view: Cards },
  { name: 'What comes back', minutes: 11, view: ComesBack },
  { name: 'How many are out', minutes: 7, view: HowMany },
  { name: 'Check yourself', minutes: 5, view: Quiz },
];
