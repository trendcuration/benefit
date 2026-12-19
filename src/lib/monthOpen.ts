/**
 * '이번 달 신청 받는 지원금' — 정부24 신청기간 문구에 이번 달이 신청 시작으로 적힌 사업만 고른다.
 * 정부24에는 신청 시작일 필드가 없어서 문구('매년 1월', '1월~2월', '2027. 1. 5. ~ …')로 판단한다.
 * 지어내지 않기 위해 애매한 문구(상시·연중·1~12월 내내·지난해 연도만 적힌 것)는 빼고,
 * '~ 1월'처럼 이번 달이 끝으로만 나오는 것도 뺀다.
 */
import type { ListItem } from '../data/items';

const FULL_DATE = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/;
const YEARS = /(20\d{2})\s*년|(?<![\d.])[’']?(2\d)\s*년|(20\d{2})\s*[.\-/]\s*\d/g;

export function opensInMonth(text: string, month: number, year: number): boolean {
  const t = (text || '').replace(/\s+/g, ' ');
  if (!t || /상시|연중|수시|불필요|공휴일|휴관|휴무/.test(t)) return false;

  // 적힌 연도가 있는데 올해가 하나도 없으면(지난해 공고) 뺀다
  const years = [...t.matchAll(YEARS)].map((m) => Number(m[1] ?? m[3] ?? (m[2] ? `20${m[2]}` : 0))).filter(Boolean);
  if (years.length > 0 && !years.includes(year)) return false;

  // 연도까지 적힌 날짜: 첫 날짜(신청 시작)가 올해 이번 달이면 맞음
  const first = t.match(FULL_DATE);
  if (first) return Number(first[1]) === year && Number(first[2]) === month;

  // 'N월' 표기. 앞이 숫자면 다른 달(11월·12월)이고, 바로 앞(몇 글자 안)에 '~'가 있으면 끝 달이라 뺀다
  const start = new RegExp(`(?<!~[^,/\\d]{0,7})(?<!\\d)${month}\\s*월(?![^,]{0,3}까지)`);
  if (!start.test(t)) return false;
  // '1월~12월', '1월 1일 ~ 12월 10일'처럼 일 년 내내 받는 사업은 이번 달 소식이 아니다
  if (new RegExp(`(?<!\\d)${month}\\s*월[^~,]{0,8}~[^,]{0,6}1[12]\\s*월`).test(t) && month <= 2) return false;
  return true;
}

/** 개인이 받는 지원금이 아닌 사업(기업·농어업·단체·공모)은 뺀다. */
const NOT_PERSONAL =
  /기업|창업|스타트업|사업장|사업자|소상공인|법인|단체|전통시장|상점가|농가|농업|어업|어가|양식|축산|양돈|과수|수계|기술인력|방제|영농|임업|산림경영|공모|경진대회|언론인/;

/** 이번 달 신청 시작 지원금. 직접 정리 → 조회수 많은 순. 이미 마감이 지난 것은 뺀다. */
export function monthOpenItems(items: ListItem[], now = new Date()): ListItem[] {
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  return items
    .filter((x) => opensInMonth(x.deadline, month, year))
    .filter((x) => !x.gov || !NOT_PERSONAL.test(`${x.gov.n} ${x.gov.tg ?? ''}`))
    .filter((x) => !(FULL_DATE.test(x.deadline) && x.daysLeft == null))
    .sort((a, b) => (b.kind === 'curated' ? 1 : 0) - (a.kind === 'curated' ? 1 : 0) || b.rank - a.rank);
}
