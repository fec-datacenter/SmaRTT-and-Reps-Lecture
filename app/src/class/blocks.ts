import type { ComponentType } from 'react';
import { BeReps } from './session1/BeReps';
import { Cliffhanger } from './session1/Cliffhanger';
import { Join } from './session1/Join';
import { Roads } from './session1/Roads';
import { Silence } from './session1/Silence';
import { TheCase } from './session1/TheCase';
import { Cases } from './session2/Cases';
import { Clocks } from './session2/Clocks';
import { Exit } from './session2/Exit';
import { Nets } from './session2/Nets';
import { Recall } from './session2/Recall';
import { Reopen } from './session2/Reopen';

export type Seat = 'A' | 'B';
export interface BlockProps { seat: Seat | null; setSeat: (seat: Seat) => void }
export interface Block { id: string; session: 1 | 2; name: string; from: number; to: number; view: ComponentType<BlockProps> }

export const SESSIONS = { 1: 'Move', 2: 'Slow down' } as const;

/** Times are minutes within the session. */
export const BLOCKS: Block[] = [
  { id: 'join', session: 1, name: 'Join', from: 0, to: 3, view: Join },
  { id: 'case', session: 1, name: 'The case', from: 3, to: 11, view: TheCase },
  { id: 'roads', session: 1, name: 'One road, every road', from: 11, to: 20, view: Roads },
  { id: 'beReps', session: 1, name: 'The card game', from: 20, to: 31, view: BeReps },
  { id: 'silence', session: 1, name: 'Silence', from: 31, to: 38, view: Silence },
  { id: 'cliffhanger', session: 1, name: 'Cliffhanger', from: 38, to: 42, view: Cliffhanger },
  { id: 'recall', session: 2, name: 'Recall', from: 0, to: 3, view: Recall },
  { id: 'clocks', session: 2, name: 'Two clocks', from: 3, to: 10, view: Clocks },
  { id: 'cases', session: 2, name: 'Four cases, one vote', from: 10, to: 20, view: Cases },
  { id: 'nets', session: 2, name: 'Two safety nets', from: 20, to: 30, view: Nets },
  { id: 'reopen', session: 2, name: 'Reopen the case', from: 30, to: 39, view: Reopen },
  { id: 'exit', session: 2, name: 'Exit', from: 39, to: 42, view: Exit },
];
export const SESSION_LENGTH = 45;
