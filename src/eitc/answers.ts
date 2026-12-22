import type { Assets, EitcInput, Household } from './eitc';
import { parseAmountInput } from './format';

export type Who = 'alone' | 'spouse' | 'family';
export type IncomeKind = 'wage' | 'business' | 'religious';
export type StepId = 'who' | 'spouse' | 'children' | 'kinds' | 'wage' | 'business' | 'religious' | 'assets';

export interface Answers {
  who?: Who;
  spouseWorks?: boolean;
  children?: number;
  kinds: IncomeKind[];
  /** '일해서 번 돈이 없어요' */
  noIncome?: boolean;
  wageMode: 'year' | 'month';
  wageYear: string;
  wageMonthly: string;
  wageMonths: string;
  business: string;
  industryId: string;
  religious: string;
  assets?: Assets;
}

export const EMPTY_ANSWERS: Answers = {
  kinds: [],
  wageMode: 'year',
  wageYear: '',
  wageMonthly: '',
  wageMonths: '12',
  business: '',
  industryId: 'personal',
  religious: '',
};

export function stepsFor(a: Answers): StepId[] {
  const s: StepId[] = ['who'];
  if (a.who === 'spouse') s.push('spouse');
  if (a.who && a.who !== 'alone') s.push('children');
  s.push('kinds');
  if (a.noIncome) return s;
  if (a.kinds.includes('wage')) s.push('wage');
  if (a.kinds.includes('business')) s.push('business');
  if (a.kinds.includes('religious')) s.push('religious');
  s.push('assets');
  return s;
}

export function householdOf(a: Answers): Household {
  if (a.who === 'spouse') return a.spouseWorks ? 'twoEarner' : 'oneEarner';
  if (a.who === 'family') return 'oneEarner';
  return 'single';
}

export function wageOf(a: Answers): number {
  if (!a.kinds.includes('wage')) return 0;
  if (a.wageMode === 'month') {
    const months = Math.min(12, Math.max(0, parseAmountInput(a.wageMonths)));
    return parseAmountInput(a.wageMonthly) * months;
  }
  return parseAmountInput(a.wageYear);
}

export function toInput(a: Answers, late: boolean): EitcInput {
  return {
    household: householdOf(a),
    children: a.who === 'alone' ? 0 : (a.children ?? 0),
    wage: wageOf(a),
    business: a.kinds.includes('business') ? parseAmountInput(a.business) : 0,
    industryId: a.industryId,
    religious: a.kinds.includes('religious') ? parseAmountInput(a.religious) : 0,
    assets: a.assets ?? 'low',
    late,
  };
}

/** 이 단계에서 '다음'을 누를 수 있는지 */
export function stepReady(step: StepId, a: Answers): boolean {
  switch (step) {
    case 'who':
      return Boolean(a.who);
    case 'spouse':
      return a.spouseWorks !== undefined;
    case 'children':
      return a.children !== undefined;
    case 'kinds':
      return a.kinds.length > 0 || Boolean(a.noIncome);
    case 'wage':
      return wageOf(a) > 0;
    case 'business':
      return parseAmountInput(a.business) > 0;
    case 'religious':
      return parseAmountInput(a.religious) > 0;
    case 'assets':
      return Boolean(a.assets);
  }
}
