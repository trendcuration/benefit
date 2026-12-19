/**
 * 첫 화면 '2027년 달라지는 것' 카드. 2027 바뀌는 지원금 앱(benefit-2027/src/data/changes.ts)에서
 * 의결·법 개정으로 확정된 항목만 옮겼다. 기초연금 인상은 예산은 통과(2026.12.2)했지만 기초연금법 개정이
 * 본회의 전이라 '예정'으로만 보여준다. 2027-03-01이 되면 카드가 사라진다.
 */
export interface NewYearChange {
  id: string;
  emoji: string;
  title: string;
  /** 굵은 한 줄 */
  headline: string;
  /** 회색 보조 줄 */
  sub: string;
  status: 'confirmed' | 'planned';
  /** 누구에게 해당하는지 짧게 */
  who: string;
}

export const NEW_YEAR_UNTIL = new Date('2027-03-01T00:00:00+09:00');

export const NEW_YEAR_CHANGES: NewYearChange[] = [
  {
    id: 'min-wage',
    emoji: '1F4B5',
    title: '최저임금 시급 10,700원',
    headline: '월 223만 6,300원 (주 40시간 기준)',
    sub: '2026년 시급 10,320원에서 3.7% 올라요',
    status: 'confirmed',
    who: '일하는 모든 사람',
  },
  {
    id: 'basic-pension',
    emoji: '1F475',
    title: '기초연금 인상 (4월 예정)',
    headline: '소득 하위 30%는 월 38만 원',
    sub: '예산은 통과했고 법 개정을 앞두고 있어요. 확정되면 4월부터 적용될 예정이에요',
    status: 'planned',
    who: '65세 이상 부모님',
  },
  {
    id: 'median-income',
    emoji: '1F4C8',
    title: '기준 중위소득 6.7% 인상',
    headline: '4인 가구 692만 9,885원 (1인 273만 6,042원)',
    sub: '소득 문턱이 올라 생계·주거·의료·교육급여 등을 새로 받을 수 있는 가구가 늘어요',
    status: 'confirmed',
    who: '복지 지원을 알아보는 가구',
  },
  {
    id: 'ltc-home-care',
    emoji: '1F9D3',
    title: '장기요양 방문요양 늘어요',
    headline: '1등급 방문요양 월 최대 44회 → 48회',
    sub: '1·2등급 재가급여 한도가 커져요',
    status: 'confirmed',
    who: '집에서 돌봄을 받는 부모님',
  },
  {
    id: 'livelihood',
    emoji: '1F35A',
    title: '생계급여 인상',
    headline: '4인 가구 월 최대 약 222만 원',
    sub: '2026년 약 208만 원에서 올라요',
    status: 'confirmed',
    who: '기초생활보장 수급 가구',
  },
  {
    id: 'pension-rate',
    emoji: '1F9FE',
    title: '국민연금 보험료율 10%',
    headline: '9.5% → 10%, 매년 0.5%p씩 올라요',
    sub: '직장가입자는 회사와 절반씩 내요. 건강보험료율은 7.19%로 그대로예요',
    status: 'confirmed',
    who: '국민연금 가입자',
  },
];

export function isNewYearSeason(now = new Date()): boolean {
  return now < NEW_YEAR_UNTIL;
}
