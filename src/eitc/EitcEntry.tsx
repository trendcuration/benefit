import { useCallback, useState } from 'react';
import { EitcCalc } from './EitcCalc';
import { eitcSeason, formatMd, todayKey } from './schedule';

/** '내 예상 금액 계산하기' 카드. 누르면 광고 없이 질문이 바로 열린다(광고는 결과 보기 버튼 뒤에만). */
export function EitcEntry({ from }: { from: 'detail' | 'home' }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const season = from === 'home' ? eitcSeason() : null;
  if (from === 'home' && !season) return null;
  return (
    <>
      <div style={from === 'home' ? s.homeWrap : s.detailWrap}>
        <button type="button" style={s.card} onClick={() => setOpen(true)}>
          <span style={s.emoji} aria-hidden>
            💰
          </span>
          <span style={s.texts}>
            <span style={s.title}>{season ? '근로장려금, 나는 얼마 받을까요?' : '내 예상 금액 계산하기'}</span>
            <span style={s.sub}>
              {season
                ? `${season.title} ${season.start > todayKey() ? `${formatMd(season.start)}부터` : `${formatMd(season.end)}까지`}`
                : '가구·소득·재산만 고르면 바로 알 수 있어요'}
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
