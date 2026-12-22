/**
 * 근로·자녀장려금 산정 — 조세특례제한법(2026-09-18 시행본, 국가법령정보센터 원문 확인 2026-11-09)
 * - 제100조의3: 총소득기준금액(단독 2,200만 / 홑벌이 3,200만 / 맞벌이 4,400만 미만), 재산 2억4천만원 미만,
 *   맞벌이 = 본인·배우자 총급여액 등이 각각 300만원 이상
 * - 제100조의5: 가구별 점증·평탄·점감 산식, 재산 1억7천만원 이상이면 50%
 * - 제100조의7: 기한 후 신청 95%, 1만5천원 미만 없음, 점증 구간 1만5천~10만원 → 10만원, 점감 구간 1만5천~3만원 → 3만원
 * - 제100조의28·29: 자녀장려금 총소득 7천만원 미만, 자녀 1명당 최대 100만원(홑벌이 2,100만 / 맞벌이 2,500만부터 감소),
 *   제100조의31: 3만원 미만이면 3만원
 * - 시행령 제100조의3: 사업소득 업종별 조정률
 * 실제 결정은 국세청 산정표(구간별 표)로 하므로 몇 원~몇백 원 차이가 날 수 있다.
 */

export type Household = 'single' | 'oneEarner' | 'twoEarner';
export type Assets = 'low' | 'mid' | 'high'; // 1.7억 미만 / 1.7억~2.4억 미만 / 2.4억 이상
export type Stage = 'rise' | 'flat' | 'fall' | 'over';

export interface Industry {
  id: string;
  label: string;
  example: string;
  rate: number;
}

/** 시행령 제100조의3 제1항 제4호 — 사람들이 많이 고르는 순서로 정렬 */
export const INDUSTRIES: Industry[] = [
  { id: 'personal', label: '프리랜서·인적용역', example: '배달·대리운전·학원강사·보험설계사', rate: 0.9 },
  { id: 'food', label: '음식점·제조업', example: '식당·카페·분식·공장', rate: 0.4 },
  { id: 'retail', label: '소매업·농림어업', example: '편의점·옷가게·온라인 쇼핑몰·농사', rate: 0.25 },
  { id: 'wholesale', label: '도매업', example: '도매·유통', rate: 0.2 },
  { id: 'service', label: '전문·교육·보건 서비스', example: '교습소·디자인·부동산중개·간병', rate: 0.75 },
  { id: 'repair', label: '수리·개인 서비스', example: '미용실·세탁소·자동차 수리', rate: 0.7 },
  { id: 'transport', label: '운수·숙박·주점', example: '개인택시·화물운송·숙박·술집', rate: 0.55 },
  { id: 'it', label: '정보서비스·상품중개', example: '앱·웹 개발, 상품중개', rate: 0.6 },
  { id: 'construction', label: '건설업', example: '인테리어·집수리 공사', rate: 0.45 },
  { id: 'rent', label: '임대업', example: '부동산·물품 임대', rate: 0.9 },
  { id: 'etc', label: '그 밖의 업종', example: '위에 없는 업종', rate: 0.3 },
];

export interface Bracket {
  riseEnd: number;
  flatEnd: number;
  limit: number;
  max: number;
}

export const EITC_TABLE: Record<Household, Bracket> = {
  single: { riseEnd: 4_000_000, flatEnd: 9_000_000, limit: 22_000_000, max: 1_650_000 },
  oneEarner: { riseEnd: 7_000_000, flatEnd: 14_000_000, limit: 32_000_000, max: 2_850_000 },
  twoEarner: { riseEnd: 8_000_000, flatEnd: 17_000_000, limit: 44_000_000, max: 3_300_000 },
};

export const CTC_LIMIT = 70_000_000;
export const CTC_PER_CHILD = 1_000_000;
const CTC_FALL_START: Record<'oneEarner' | 'twoEarner', number> = { oneEarner: 21_000_000, twoEarner: 25_000_000 };
const CTC_FALL_DIV: Record<'oneEarner' | 'twoEarner', number> = { oneEarner: 49_000_000, twoEarner: 45_000_000 };

export const HOUSEHOLD_LABEL: Record<Household, string> = {
  single: '단독가구',
  oneEarner: '홑벌이가구',
  twoEarner: '맞벌이가구',
};

export interface EitcInput {
  household: Household;
  /** 부양자녀(18세 미만) 수 */
  children: number;
  /** 부부 합산 근로소득(세전 총급여, 비과세 제외) */
  wage: number;
  /** 사업 매출(총수입금액) — 업종 조정률을 곱해 총급여액 등에 더한다 */
  business: number;
  industryId: string;
  /** 종교인소득 */
  religious: number;
  assets: Assets;
  /** 기한 후 신청(95%) */
  late: boolean;
}

export interface EitcResult {
  totalIncome: number;
  businessAdjusted: number;
  stage: Stage;
  /** 감액 전 산식 금액 */
  eitcBase: number;
  eitc: number;
  ctcBase: number;
  ctc: number;
  total: number;
  assetsHalf: boolean;
  assetsOver: boolean;
  lateCut: boolean;
  bracket: Bracket;
  /** 소득 기준을 넘었는지 */
  overLimit: boolean;
}

export function industryRate(id: string): number {
  return INDUSTRIES.find((i) => i.id === id)?.rate ?? 0.3;
}

export function eitcFormula(household: Household, income: number): { amount: number; stage: Stage } {
  const b = EITC_TABLE[household];
  if (income <= 0) return { amount: 0, stage: 'rise' };
  if (income < b.riseEnd) return { amount: (income * b.max) / b.riseEnd, stage: 'rise' };
  if (income < b.flatEnd) return { amount: b.max, stage: 'flat' };
  if (income < b.limit) {
    return { amount: b.max - ((income - b.flatEnd) * b.max) / (b.limit - b.flatEnd), stage: 'fall' };
  }
  return { amount: 0, stage: 'over' };
}

export function ctcFormula(household: Household, income: number, children: number): number {
  if (household === 'single' || children <= 0 || income <= 0 || income >= CTC_LIMIT) return 0;
  const start = CTC_FALL_START[household];
  if (income < start) return children * CTC_PER_CHILD;
  return children * (CTC_PER_CHILD - ((income - start) * 500_000) / CTC_FALL_DIV[household]);
}

/** 제100조의7 ③ 최소 지급 규칙 */
function applyEitcFloor(amount: number, stage: Stage): number {
  if (amount < 15_000) return 0;
  if (stage === 'rise' && amount < 100_000) return 100_000;
  if (stage === 'fall' && amount < 30_000) return 30_000;
  return amount;
}

/** 원 단위 절사(산정표는 구간별 금액이라 실제와 몇백 원 다를 수 있음) */
const floorWon = (n: number) => Math.floor(n / 10) * 10;

export function calculate(input: EitcInput): EitcResult {
  const businessAdjusted = Math.round(input.business * industryRate(input.industryId));
  const totalIncome = Math.max(0, input.wage) + businessAdjusted + Math.max(0, input.religious);
  const bracket = EITC_TABLE[input.household];
  const assetsOver = input.assets === 'high';
  const assetsHalf = input.assets === 'mid';

  const { amount: eitcBase, stage } = eitcFormula(input.household, totalIncome);
  let eitc = eitcBase;
  if (assetsHalf) eitc *= 0.5;
  if (input.late) eitc *= 0.95;
  eitc = assetsOver || stage === 'over' ? 0 : applyEitcFloor(eitc, stage);

  const ctcBase = ctcFormula(input.household, totalIncome, input.children);
  let ctc = ctcBase;
  if (assetsHalf) ctc *= 0.5;
  if (input.late) ctc *= 0.95;
  if (assetsOver) ctc = 0;
  else if (ctc > 0 && ctc < 30_000) ctc = 30_000;

  eitc = floorWon(eitc);
  ctc = floorWon(ctc);
  return {
    totalIncome,
    businessAdjusted,
    stage,
    eitcBase: floorWon(eitcBase),
    eitc,
    ctcBase: floorWon(ctcBase),
    ctc,
    total: eitc + ctc,
    assetsHalf,
    assetsOver,
    lateCut: input.late,
    bracket,
    overLimit: stage === 'over',
  };
}

/** 금액을 '만원' 단위의 짧은 말로(그래프 눈금·설명용) */
export function manwon(n: number): string {
  const m = n / 10_000;
  if (m >= 10_000) {
    const eok = Math.floor(m / 10_000);
    const rest = Math.round(m % 10_000);
    return rest ? `${eok}억 ${rest.toLocaleString('ko-KR')}만원` : `${eok}억원`;
  }
  return `${Number.isInteger(m) ? m.toLocaleString('ko-KR') : m.toFixed(1)}만원`;
}
