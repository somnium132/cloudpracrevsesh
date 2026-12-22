import type { Question } from '../../types/study';
import { D1_QUESTIONS } from './d1';
import { D2_QUESTIONS } from './d2';
import { D3_QUESTIONS } from './d3';
import { D4_QUESTIONS } from './d4';
import { SET2_D1_QUESTIONS } from './set2-d1';
import { SET2_D2_QUESTIONS } from './set2-d2';
import { SET2_D3_QUESTIONS } from './set2-d3';
import { SET2_D4_QUESTIONS } from './set2-d4';
import { BONUS_QUESTIONS } from './bonus';

const SET1: Question[] = [
  ...D1_QUESTIONS,
  ...D2_QUESTIONS,
  ...D3_QUESTIONS,
  ...D4_QUESTIONS,
].map((q) => ({ ...q, examSet: 1 as const }));

const SET2: Question[] = [
  ...SET2_D1_QUESTIONS,
  ...SET2_D2_QUESTIONS,
  ...SET2_D3_QUESTIONS,
  ...SET2_D4_QUESTIONS,
].map((q) => ({ ...q, examSet: 2 as const }));

export const ALL_QUESTIONS: Question[] = [...SET1, ...SET2, ...BONUS_QUESTIONS];
