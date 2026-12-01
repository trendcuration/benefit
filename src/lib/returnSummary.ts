import { filterSubsidies } from '../data/subsidies';
import { loadNational, loadSido, type GovItem } from '../data/gov24';
import { CURATED_DUP_IDS, fromCurated, fromGov, govMatches, type ListItem } from '../data/items';
import type { SearchParams } from '../pages/FilterPage';
import { tagsOf } from './situations';
import { loadSeenKeys } from './seenItems';
import { appliedKeys } from './applyProgress';

/** 조건에 맞는 전체 목록(직접 정리 + 정부24). 결과 화면과 첫 화면 '다시 오셨네요' 카드가 같은 기준을 쓴다. */
export function buildAllItems(params: SearchParams, govItems: GovItem[]): ListItem[] {
  const { birthYear, gender, sido, sgg } = params;
  const curated = filterSubsidies(birthYear, gender, sido).map(fromCurated);
  const gov = govItems
    .filter((g) => !CURATED_DUP_IDS.has(g.i) && govMatches(g, { birthYear, gender, sgg }))
    .map(fromGov);
  return [...curated, ...gov];
}

/** 기본 목록: 특정 대상 사업은 '지금 내 상황'에서 고른 대상일 때만 넣는다. */
export function baseOf(all: ListItem[], situations: string[]): ListItem[] {
  const tags = tagsOf(situations);
  return all.filter((x) => !x.special || x.tags.some((t) => tags.has(t)));
}

/** 올해 12월 31일까지 마감하는 지원금(마감일을 아는 것만). 12월에만 보여준다. */
export function isYearEndSeason(now = new Date()): boolean {
  return now.getMonth() === 11;
}

export function closesThisYear(x: ListItem, now = new Date()): boolean {
  if (x.daysLeft == null) return false;
  const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
  const left = Math.ceil((end.getTime() - now.getTime()) / 86_400_000);
  return x.daysLeft <= left;
}

export interface ReturnSummary {
  newCount: number;
  bookmarkCount: number;
  /** 찜한 지원금 중 아직 신청 안 한 가장 가까운 마감 */
  nextDeadline: { title: string; daysLeft: number } | null;
  yearEndCount: number;
}

const BOOKMARK_KEY = 'benefit:bookmarks';

function readBookmarks(): Set<string> {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((v) => (typeof v === 'number' ? `c${v}` : v)).filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

/**
 * 다시 온 사람에게 지난 조건 기준으로 '새로 올라온 지원금·찜 마감·올해 마감'을 미리 계산한다.
 * 결과 화면의 '새로 올라옴' 개수와 같도록, 본 목록 저장은 결과 화면에서만 한다.
 */
export async function loadReturnSummary(params: SearchParams): Promise<ReturnSummary> {
  const [national, local] = await Promise.all([loadNational(), params.sido ? loadSido(params.sido) : Promise.resolve([])]);
  const all = buildAllItems(params, [...local, ...national]);
  const base = baseOf(all, params.situations ?? []);
  const seen = loadSeenKeys();
  const newCount = seen.size > 0 ? base.filter((x) => !seen.has(x.key)).length : 0;
  const bookmarks = readBookmarks();
  const applied = appliedKeys();
  const marked = all.filter((x) => bookmarks.has(x.key));
  const next = marked
    .filter((x) => x.daysLeft != null && !applied.has(x.key))
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  return {
    newCount,
    bookmarkCount: marked.length,
    nextDeadline: next ? { title: next.curated ? next.curated.title : next.headline, daysLeft: next.daysLeft ?? 0 } : null,
    yearEndCount: isYearEndSeason() ? base.filter((x) => closesThisYear(x)).length : 0,
  };
}
