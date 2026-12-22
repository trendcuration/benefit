import { useCallback, useEffect, useState } from 'react';
import { EitcCalc } from './EitcCalc';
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
  const season = from === 'home' ? eitcSeason() : null;
  if (from === 'home' && !season) return null;
  return (
    <>
      <div style={from === 'detail' ? s.detailWrap : from === 'results' ? s.resultsWrap : s.homeWrap}>
        <button type="button" style={s.card} onClick={() => setOpen(true)}>
          <span style={s.emoji} aria-hidden>
            💰
          </span>
          <span style={s.texts}>
            <span style={s.title}>{from === 'detail' ? '내 예상 금액 계산하기' : '근로장려금, 나는 얼마 받을까요?'}</span>
            <span style={s.sub}>
              {season
                ? `${season.title} ${season.start > todayKey() ? `${formatMd(season.start)}부터` : `${formatMd(season.end)}까지`}`
                : '질문에 답하면 예상 금액이 나와요'}
            </span>
          </span>
          <span style={s.chevron} aria-hidden>
            ›
          </span>
        </button>
      </div>
      {open && <EitcCalc from={from} onClose={close} />}
    </>
  );
}

const s: Record<string, React.CSSProperties> = {
  detailWrap: { padding: '20px 20px 0' },
  homeWrap: { padding: '12px 16px 0' },
  resultsWrap: { padding: '0 16px 12px', backgroundColor: '#FFFFFF' },
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '16px',
    border: 'none',
    borderRadius: '16px',
    background: '#3182F6',
    textAlign: 'left',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  },
  emoji: { fontSize: '26px', flexShrink: 0 },
  texts: { display: 'flex', flexDirection: 'column', gap: '3px', flex: 1, minWidth: 0 },
  title: { fontSize: '17px', fontWeight: 700, color: '#FFFFFF' },
  sub: { fontSize: '14px', color: 'rgba(255,255,255,0.9)', lineHeight: 1.45 },
  chevron: { fontSize: '20px', color: '#FFFFFF', flexShrink: 0 },
};
