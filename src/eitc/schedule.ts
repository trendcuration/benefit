/**
 * 신청·지급 일정(조특법 제100조의6: 정기 = 종합소득세 확정신고 기간, 기한 후 = 그 다음 날부터 6개월,
 * 반기 = 상반기분 9/1~9/15·하반기분 다음 해 3/1~3/15). 2026년 정기 마감은 5/31이 일요일이라 6/1,
 * 그래서 기한 후 신청은 6/2~12/1이다.
 */
export type WindowKind = 'regular' | 'late' | 'half1' | 'half2' | 'pay';

export interface ScheduleItem {
  kind: WindowKind;
  title: string;
  /** 어느 해 소득분인지 */
  incomeYear: number;
  start: string; // yyyy-mm-dd
  end: string;
  note: string;
}

export const SCHEDULE: ScheduleItem[] = [
  { kind: 'late', title: '기한 후 신청', incomeYear: 2025, start: '2026-06-02', end: '2026-12-01', note: '계산한 금액의 95%를 받아요' },
  { kind: 'pay', title: '반기 신청 상반기분 지급', incomeYear: 2026, start: '2026-12-30', end: '2026-12-30', note: '9월에 반기 신청한 분께 연간 예상액의 35%' },
  { kind: 'half2', title: '반기 신청(하반기분)', incomeYear: 2026, start: '2027-03-01', end: '2027-03-15', note: '근로소득만 있는 분이 신청할 수 있어요' },
  { kind: 'regular', title: '정기 신청', incomeYear: 2026, start: '2027-05-01', end: '2027-05-31', note: '사업소득이 있어도 신청할 수 있어요' },
  { kind: 'late', title: '기한 후 신청', incomeYear: 2026, start: '2027-06-01', end: '2027-11-30', note: '계산한 금액의 95%를 받아요' },
  { kind: 'half1', title: '반기 신청(상반기분)', incomeYear: 2027, start: '2027-09-01', end: '2027-09-15', note: '근로소득만 있는 분이 신청할 수 있어요' },
];

export function todayKey(d = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export interface ScheduleState {
  /** 지금 열려 있는 신청 기간(없으면 null) */
  open: ScheduleItem | null;
  /** 마감까지 남은 날(오늘 마감이면 0) */
  daysLeft: number;
  /** 다음에 열리는 신청 기간 */
  next: ScheduleItem | null;
  daysUntilNext: number;
  /** 지금 계산할 소득 연도 */
  incomeYear: number;
  /** 지금 신청하면 기한 후(95%)인지 */
  late: boolean;
  upcoming: ScheduleItem[];
}

/** wageOnly=false(사업·종교인소득이 있음)면 근로소득자만 되는 반기 신청은 뺀다. */
export function scheduleState(today = todayKey(), wageOnly = true): ScheduleState {
  const apps = SCHEDULE.filter((s) => s.kind !== 'pay' && (wageOnly || !s.kind.startsWith('half')));
  const open = apps.find((s) => s.start <= today && today <= s.end) ?? null;
  const next = apps.find((s) => s.start > today) ?? null;
  const upcoming = SCHEDULE.filter((s) => s.end >= today).slice(0, 4);
  // 지금 기간이 열려 있으면 그 소득 연도, 아니면 다음 신청의 소득 연도(반기 하반기분·정기 모두 직전 연도)
  const incomeYear = open?.incomeYear ?? next?.incomeYear ?? new Date().getFullYear() - 1;
  return {
    open,
    daysLeft: open ? daysBetween(today, open.end) : 0,
    next,
    daysUntilNext: next ? daysBetween(today, next.start) : 0,
    incomeYear,
    late: open?.kind === 'late',
    upcoming,
  };
}

export function formatMd(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

export function formatRange(s: ScheduleItem): string {
  if (s.start === s.end) return `${s.start.slice(0, 4)}년 ${formatMd(s.start)}`;
  return `${s.start.slice(0, 4)}년 ${formatMd(s.start)} ~ ${formatMd(s.end)}`;
}

/** 첫 화면에 계산기를 크게 보여줄 때: 반기 신청(3/1~15)·정기 신청(5월) 일주일 전부터 마감까지 */
export function eitcSeason(today = todayKey()): ScheduleItem | null {
  return SCHEDULE.find((s) => (s.kind === 'half2' || s.kind === 'regular') && daysBetween(today, s.start) <= 7 && today <= s.end) ?? null;
}
