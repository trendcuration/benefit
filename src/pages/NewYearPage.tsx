import { useEffect } from 'react';
import { Button } from '@toss/tds-mobile';
import { EmojiIcon } from '../components/EmojiIcon';
import { NEW_YEAR_CHANGES } from '../data/newYear2027';
import { logClick } from '../lib/analytics';

const FALLBACK: Record<string, string> = {
  '1F4C8': '📈',
  '1F35A': '🍚',
  '1F4B5': '💵',
  '1F9D3': '🧓',
  '1F475': '👵',
  '1F9FE': '🧾',
};

interface NewYearPageProps {
  /** '내 조건으로 지원금 찾기' — 첫 화면의 정보 입력으로 돌아간다 */
  onFindMine: () => void;
}

/** 첫 화면 '1월 1일부터 달라지는 지원금 먼저 보기'(광고 뒤)로 여는 화면. */
export function NewYearPage({ onFindMine }: NewYearPageProps) {
  useEffect(() => {
    logClick('newyear_view', {});
  }, []);
  const before = new Date() < new Date('2027-01-01T00:00:00+09:00');

  return (
    <div style={s.container}>
      <div style={s.hero}>
        <p style={s.badge}>🎍 2027년 새해</p>
        <h1 style={s.title}>{before ? '1월 1일부터 이렇게 달라져요' : '올해부터 이렇게 달라졌어요'}</h1>
        <p style={s.lead}>지원금과 생활비에 영향을 주는 변화만 골랐어요</p>
      </div>

      <ul style={s.list}>
        {NEW_YEAR_CHANGES.map((c) => (
          <li key={c.id} style={s.row}>
            <EmojiIcon codepoint={c.emoji} fallback={FALLBACK[c.emoji] ?? '•'} size={32} />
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
      <p style={s.note}>최저임금위원회·중앙생활보장위원회·장기요양위원회 의결과 2027년 예산 기준이에요. 기초연금 인상은 법 개정 뒤 확정돼요.</p>

      <div style={s.nudge}>
        <p style={s.nudgeTitle}>그럼 나는 뭘 받을 수 있을까요?</p>
        <p style={s.nudgeSub}>태어난 해와 사는 곳만 고르면 우리 동네 지원금까지 찾아드려요</p>
      </div>

      <div style={s.footer}>
        <Button
          display="full"
          size="xlarge"
          color="primary"
          variant="fill"
          onClick={() => {
            logClick('newyear_find_mine_click', {});
            onFindMine();
          }}
        >
          내 조건으로 받을 지원금 찾기
        </Button>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  container: { minHeight: '100dvh', backgroundColor: '#FFFFFF', paddingBottom: '120px' },
  hero: { padding: '24px 20px 8px', display: 'flex', flexDirection: 'column', gap: '8px' },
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
  title: { margin: 0, fontSize: '24px', fontWeight: 700, color: '#191F28', letterSpacing: '-0.5px' },
  lead: { margin: 0, fontSize: '16px', color: '#6B7684' },
  list: { listStyle: 'none', margin: 0, padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: '0' },
  row: { display: 'flex', gap: '14px', alignItems: 'flex-start', padding: '16px 0', borderBottom: '1px solid #F2F4F6' },
  texts: { display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 },
  rowTitle: { margin: 0, fontSize: '15px', color: '#4E5968', fontWeight: 600 },
  planned: {
    marginLeft: '6px',
    fontSize: '12px',
    fontWeight: 700,
    color: '#D97706',
    backgroundColor: '#FFF7E6',
    borderRadius: '6px',
    padding: '2px 6px',
    verticalAlign: '1px',
  },
  headline: { margin: 0, fontSize: '18px', fontWeight: 700, color: '#191F28', wordBreak: 'keep-all' },
  sub: { margin: 0, fontSize: '15px', color: '#6B7684', lineHeight: 1.45, wordBreak: 'keep-all' },
  who: { margin: '2px 0 0', fontSize: '14px', color: '#3182F6' },
  note: { margin: '4px 20px 0', fontSize: '13px', color: '#8B95A1', lineHeight: 1.5, wordBreak: 'keep-all' },
  nudge: { margin: '20px 20px 0', padding: '18px', borderRadius: '16px', backgroundColor: '#EEF5FF' },
  nudgeTitle: { margin: 0, fontSize: '18px', fontWeight: 700, color: '#191F28' },
  nudgeSub: { margin: '6px 0 0', fontSize: '15px', color: '#4E5968', wordBreak: 'keep-all' },
  footer: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    padding: '12px 20px calc(12px + env(safe-area-inset-bottom))',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 -4px 12px rgba(0,0,0,0.04)',
  },
};
