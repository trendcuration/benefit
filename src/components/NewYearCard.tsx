import { useEffect, useRef, useState } from 'react';
import { EmojiIcon } from './EmojiIcon';
import { isNewYearSeason, NEW_YEAR_CHANGES } from '../data/newYear2027';
import { logClick } from '../lib/analytics';

const FALLBACK: Record<string, string> = {
  '1F4C8': '📈',
  '1F35A': '🍚',
  '1F4B5': '💵',
  '1F9D3': '🧓',
  '1F475': '👵',
  '1F9FE': '🧾',
};

const PREVIEW = 3;

/**
 * 첫 화면 '2027년 달라지는 것'. 광고 없이 바로 읽을 수 있는 정보 카드이고(펼치기 버튼만 있음),
 * 2027-03-01이 되면 사라진다.
 */
export function NewYearCard() {
  const [open, setOpen] = useState(false);
  const logged = useRef(false);
  const show = isNewYearSeason();
  useEffect(() => {
    if (!show || logged.current) return;
    logged.current = true;
    logClick('newyear_card_view', {});
  }, [show]);
  if (!show) return null;

  const before = new Date() < new Date('2027-01-01T00:00:00+09:00');
  const items = open ? NEW_YEAR_CHANGES : NEW_YEAR_CHANGES.slice(0, PREVIEW);

  return (
    <div style={s.wrap}>
      <div style={s.card}>
        <p style={s.badge}>🎍 2027년 새해</p>
        <p style={s.title}>{before ? '1월 1일부터 이렇게 달라져요' : '올해부터 이렇게 달라졌어요'}</p>
        <ul style={s.list}>
          {items.map((c) => (
            <li key={c.id} style={s.row}>
              <EmojiIcon codepoint={c.emoji} fallback={FALLBACK[c.emoji] ?? '•'} size={28} />
              <div style={s.texts}>
                <p style={s.rowTitle}>
                  {c.title}
                  {c.status === 'planned' && <span style={s.planned}>예정</span>}
                </p>
                <p style={s.headline}>{c.headline}</p>
                <p style={s.sub}>{c.sub}</p>
                <p style={s.who}>대상 · {c.who}</p>
              </div>
            </li>
          ))}
        </ul>
        {NEW_YEAR_CHANGES.length > PREVIEW && (
          <button
            type="button"
            style={s.more}
            aria-expanded={open}
            onClick={() => {
              if (!open) logClick('newyear_card_expand', {});
              setOpen(!open);
            }}
          >
            {open ? '접기 ︿' : `${NEW_YEAR_CHANGES.length - PREVIEW}개 더 보기 ﹀`}
          </button>
        )}
        <p style={s.note}>최저임금위원회·중앙생활보장위원회·장기요양위원회 의결과 2027년 예산 기준이에요</p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { padding: '0 16px 12px' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  badge: {
    margin: 0,
    alignSelf: 'flex-start',
    fontSize: '14px',
    fontWeight: 700,
    color: '#E5503C',
    backgroundColor: '#FFF0EE',
    borderRadius: '8px',
    padding: '4px 8px',
  },
  title: { margin: 0, fontSize: '20px', fontWeight: 700, color: '#191F28' },
  list: { listStyle: 'none', margin: '4px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '16px' },
  row: { display: 'flex', gap: '12px', alignItems: 'flex-start' },
  texts: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  rowTitle: { margin: 0, fontSize: '15px', color: '#4E5968', fontWeight: 600 },
  planned: {
    marginLeft: '6px',
    fontSize: '12px',
    fontWeight: 700,
    color: '#F59E0B',
    backgroundColor: '#FFF7E6',
    borderRadius: '6px',
    padding: '2px 6px',
    verticalAlign: '1px',
  },
  headline: { margin: 0, fontSize: '17px', fontWeight: 700, color: '#191F28', wordBreak: 'keep-all' },
  sub: { margin: 0, fontSize: '15px', color: '#6B7684', lineHeight: 1.45, wordBreak: 'keep-all' },
  who: { margin: '2px 0 0', fontSize: '14px', color: '#3182F6' },
  more: {
    marginTop: '4px',
    border: 'none',
    background: '#F2F4F6',
    borderRadius: '12px',
    padding: '12px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#4E5968',
    cursor: 'pointer',
  },
  note: { margin: '4px 0 0', fontSize: '13px', color: '#8B95A1', wordBreak: 'keep-all' },
};
