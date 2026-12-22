import { useCallback, useEffect, useState } from 'react';
import { EitcCalc } from './EitcCalc';
import './eitc.css';
import { eitcSeason, formatMd, todayKey } from './schedule';

/** '내 예상 금액 계산하기' 카드. 누르면 광고 없이 질문이 바로 열린다(광고는 결과 보기 버튼 뒤에만). */
export function EitcEntry({
  from,
  onOpenChange,
}: {
  from: 'detail' | 'home' | 'results';
  /** 계산기가 열려 있는 동안 다른 팝업(알림 동의 등)을 띄우지 않게 알린다 */
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => onOpenChange?.(open), [open, onOpenChange]);
  // 신청 기간(3월·5월) 일주일 전부터 마감까지는 첫 화면 카드에 날짜를 보여준다
  const season = from === 'home' ? eitcSeason() : null;
  return (
    <>
      <div style={from === 'detail' ? s.detailWrap : from === 'results' ? s.resultsWrap : s.homeWrap}>
        <button type="button" className="eitc-entry" onClick={() => setOpen(true)}>
          {/* 정부24 조회수 최상위권 지원금(근로·자녀장려금 약 247만 회, 2026-12) */}
          <span className="eitc-entry-hit">HIT</span>
          <span className="eitc-entry-emoji" aria-hidden>
            💰
          </span>
          <span className="eitc-entry-texts">
            <span className="eitc-entry-title">
              {from === 'detail' ? '내 예상 금액 계산하기' : '근로장려금,\n나는 얼마 받을까요?'}
            </span>
            <span className="eitc-entry-sub">
              {season ? (
                `${season.title} ${season.start > todayKey() ? `${formatMd(season.start)}부터` : `${formatMd(season.end)}까지`}`
              ) : (
                <>
                  가구당 <b>최대 330만원</b>
                </>
              )}
            </span>
          </span>
          <span className="eitc-entry-btn">계산하기</span>
        </button>
      </div>
      {open && <EitcCalc from={from} onClose={close} />}
    </>
  );
}

const s: Record<string, React.CSSProperties> = {
  detailWrap: { padding: '26px 20px 0' },
  homeWrap: { padding: '24px 16px 0' },
  resultsWrap: { padding: '10px 16px 16px', backgroundColor: '#FFFFFF' },
};
