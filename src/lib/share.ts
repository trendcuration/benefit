import { getSchemeUri } from '@apps-in-toss/web-framework';
import { logClick } from './analytics';

/**
 * 토스 공유 링크로 이 앱을 보낸다. 공유 링크로 들어온 사람은 '토스 밖 유입'이라
 * 광고 기준(자연 유입 누적 500명, 2026-12-26~)에 포함된다.
 * 예전에는 정부24 주소만 보내서 받는 사람이 앱으로 오지 않았다.
 */
const DEEP_LINK = 'intoss://benefit/?src=share';
/** 공유 링크 미리보기 이미지(1200×600, 원본 docs/store/og). 바꿀 때는 캐시 때문에 파일 이름도 바꾼다. */
const OG_IMAGE_URL = 'https://trendcuration.github.io/year-end-awards-data/og/benefit-2027.png';

export type ShareFrom = 'detail' | 'detail_icon' | 'results';

export async function shareApp(from: ShareFrom, lines: string[]): Promise<void> {
  logClick('share_click', { from });
  const text = lines.filter(Boolean).join('\n');
  try {
    const { share, getTossShareLink } = await import('@apps-in-toss/web-framework');
    let link = DEEP_LINK;
    try {
      link = await getTossShareLink(DEEP_LINK, OG_IMAGE_URL);
    } catch {
      // 공유 링크를 못 만들면 딥링크 원문을 그대로 쓴다.
    }
    await share({ message: `${text}\n${link}` });
    return;
  } catch {
    // 네이티브 공유를 못 쓰는 환경 → 웹 표준 공유
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ text, url: DEEP_LINK });
    }
  } catch {
    // 사용자가 취소한 경우 등은 조용히 넘어간다.
  }
}

/** 공유 링크로 들어왔는지(src=share). */
export function cameFromShare(): boolean {
  try {
    if (new URL(getSchemeUri()).searchParams.get('src') === 'share') return true;
  } catch {
    /* 토스 앱 밖 */
  }
  try {
    return new URLSearchParams(window.location.search).get('src') === 'share';
  } catch {
    return false;
  }
}
