import { useEffect, useRef, useState } from 'react';
import { Button, SegmentedControl, Paragraph } from '@toss/tds-mobile';
import { GENDERS, type Gender } from '../data/subsidies';
import { loadMeta, type GovMeta } from '../data/gov24';
import { SITUATIONS } from '../lib/situations';
import { loadReturnSummary, type ReturnSummary } from '../lib/returnSummary';
import { logClick } from '../lib/analytics';
import { ddayLabel } from '../lib/deadline';
import { isNewYearSeason } from '../data/newYear2027';

export interface SearchParams {
  birthYear: number | null;
  gender: Gender;
  /** 시도 짧은 이름(예: '서울'). 데이터 파일 이름과 같다. */
  sido: string | null;
  sidoName: string | null;
  sgg: string | null;
  /** '지금 내 상황'(lib/situations.ts의 id). 고른 상황에 맞는 특정 대상 사업도 목록에 넣는다. */
  situations: string[];
}

interface FilterPageProps {
  initial: SearchParams;
  /** 전에 지원금을 찾아본 적이 있으면 true — 지난 조건으로 바로 보는 카드를 맨 위에 보여준다. */
  returning?: boolean;
  onSearch: (params: SearchParams) => void;
  /** '1월 1일부터 달라지는 지원금 먼저 보기'(광고 뒤 새해 화면) */
  onOpenNewYear?: () => void;
  /** 새해 화면에서 돌아왔을 때 정보 입력 칸으로 바로 스크롤 */
  focusForm?: boolean;
}

const THIS_YEAR = new Date().getFullYear();
const BIRTH_YEARS = Array.from({ length: THIS_YEAR - 1930 + 1 }, (_, i) => THIS_YEAR - i);

/** 정부24 데이터를 못 받았을 때도 시도는 고를 수 있도록 둔다(구 목록만 비게 된다). */
const FALLBACK_SIDOS: GovMeta['sidos'] = [
  ['서울특별시', '서울'], ['부산광역시', '부산'], ['대구광역시', '대구'], ['인천광역시', '인천'],
  ['대전광역시', '대전'], ['울산광역시', '울산'], ['세종특별자치시', '세종'], ['경기도', '경기'],
  ['강원특별자치도', '강원'], ['충청북도', '충북'], ['충청남도', '충남'], ['전북특별자치도', '전북'],
  ['전남광주통합특별시', '전남광주'], ['경상북도', '경북'], ['경상남도', '경남'], ['제주특별자치도', '제주'],
].map(([name, short]) => ({ name, short, count: 0, sggs: [] }));

export function FilterPage({ initial, returning = false, onSearch, onOpenNewYear, focusForm = false }: FilterPageProps) {
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusForm) formRef.current?.scrollIntoView({ block: 'start' });
  }, [focusForm]);
  const showNewYear = !!onOpenNewYear && isNewYearSeason();
  const newYearBefore = new Date() < new Date('2027-01-01T00:00:00+09:00');
  const [ret, setRet] = useState<ReturnSummary | null>(null);
  useEffect(() => {
    if (!returning) return;
    let alive = true;
    loadReturnSummary(initial)
      .then((r) => {
        if (!alive) return;
        setRet(r);
        logClick('return_card_view', {
          new_count: r.newCount,
          bookmark_count: r.bookmarkCount,
          has_deadline: !!r.nextDeadline,
          year_end_count: r.yearEndCount,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // 첫 화면에 들어올 때 한 번만 계산한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lastCondition = [
    initial.birthYear ? `${String(initial.birthYear).slice(2)}년생` : '전체 연령',
    initial.sgg ? `${initial.sido ?? ''} ${initial.sgg}`.trim() : (initial.sido ?? '전국'),
    initial.gender === '전체' ? null : initial.gender,
  ]
    .filter(Boolean)
    .join(' · ');

  const [birthYear, setBirthYear] = useState<number | null>(initial.birthYear);
  const [gender, setGender] = useState<Gender>(initial.gender);
  const [sido, setSido] = useState<string | null>(initial.sido);
  const [sgg, setSgg] = useState<string | null>(initial.sgg);
  const [sidos, setSidos] = useState<GovMeta['sidos']>(FALLBACK_SIDOS);
  const [total, setTotal] = useState<number | null>(null);
  const [situations, setSituations] = useState<string[]>(initial.situations ?? []);
  const toggleSituation = (id: string) =>
    setSituations((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  useEffect(() => {
    loadMeta()
      .then((meta) => {
        setSidos(meta.sidos);
        setTotal(meta.total);
      })
      .catch(() => {});
  }, []);

  const sidoInfo = sidos.find((x) => x.short === sido) ?? null;
  const sggs = sidoInfo?.sggs ?? [];
  const age = birthYear ? THIS_YEAR - birthYear : null;

  const summary = [
    birthYear ? `${String(birthYear).slice(2)}년생` : '전체 연령',
    sido ? (sgg ? `${sido} ${sgg}` : sido) : '전국',
    gender === '전체' ? null : gender,
    situations.length ? `상황 ${situations.length}개` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div style={s.container}>
      {/* 헤더 (한 줄 제목 + 한 줄 설명 + 작은 칩) */}
      <header style={s.header}>
        <div style={s.headRow}>
          <div style={s.iconWrap} aria-hidden>💰</div>
          <div style={s.headTexts}>
            <Paragraph as="h1" typography="t3" fontWeight="bold" style={s.title}>
              나의 지원금 찾기
            </Paragraph>
            <Paragraph typography="t6" color="#6B7684" style={s.subtitle}>
              나이·동네만 고르면 우리 동네 지원금까지
            </Paragraph>
          </div>
        </div>
        <div style={s.proofRow}>
          {total != null && total > 0 && <span style={s.proofChip}>📋 지원금 {total.toLocaleString()}개</span>}
          <span style={s.proofChip}>⏱ 30초</span>
          <span style={s.proofChip}>🙆 선택 안 해도 돼요</span>
        </div>
      </header>

      {returning && (
        <div style={s.returnWrap}>
          <div style={s.returnCard}>
            <p style={s.returnTitle}>다시 오셨네요 👋</p>
            <p style={s.returnCond}>지난번 조건 · {lastCondition}</p>
            {ret && (ret.newCount > 0 || ret.nextDeadline || ret.yearEndCount > 0) && (
              <ul style={s.returnList}>
                {ret.newCount > 0 && <li style={s.returnItem}>🆕 지난번 이후 새로 올라온 지원금 <b>{ret.newCount}개</b></li>}
                {ret.nextDeadline && (
                  <li style={s.returnItem}>
                    💙 찜한 {ret.nextDeadline.title} 마감 <b style={s.returnRed}>{ddayLabel(ret.nextDeadline.daysLeft)}</b>
                  </li>
                )}
                {ret.yearEndCount > 0 && <li style={s.returnItem}>⏰ 12월 31일 전에 마감하는 지원금 <b>{ret.yearEndCount}개</b></li>}
              </ul>
            )}
            <p style={s.returnAdNotice}>{'📺 아래 버튼을 누르면 결과를 보기 전 잠깐 광고가 나와요'}</p>
            <Button
              display="block"
              size="large"
              color="primary"
              variant="fill"
              onClick={() => {
                logClick('return_card_click', { new_count: ret?.newCount ?? -1 });
                onSearch(initial);
              }}
            >
              광고 보고 지난 조건으로 보기
            </Button>
            <p style={s.returnHint}>조건을 바꾸려면 아래에서 다시 골라 주세요</p>
          </div>
        </div>
      )}

      {/* 새해: 달라지는 지원금 먼저 보기(누르면 광고 안내 → 광고 → 새해 화면). 2027-03-01까지 */}
      {showNewYear && (
        <div style={s.nyWrap}>
          <button type="button" style={s.nyBtn} onClick={onOpenNewYear}>
            <span style={s.nyEmoji} aria-hidden>🎍</span>
            <span style={s.nyTexts}>
              <span style={s.nyTitle}>{newYearBefore ? '1월 1일부터 달라지는 지원금 먼저 보기' : '2027년 달라진 지원금 보기'}</span>
              <span style={s.nySub}>📺 누르면 잠깐 광고가 나온 뒤 보여드려요</span>
            </span>
            <span style={s.nyChevron} aria-hidden>›</span>
          </button>
        </div>
      )}

      <div ref={formRef} style={s.formAnchor} />
      <div style={s.body}>
        {/* 출생연도 */}
        <section style={s.section}>
          <div style={s.sectionHeader}>
            <Paragraph typography="t3" fontWeight="bold" style={s.sectionTitle}>
              태어난 해
            </Paragraph>
            {age != null && <span style={s.optionalBadge}>올해 만 {age - 1}~{age}세</span>}
          </div>
          <select
            aria-label="태어난 해"
            style={s.select}
            value={birthYear ?? ''}
            onChange={(e) => setBirthYear(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">선택 안 함 (전체 연령)</option>
            {BIRTH_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}년생
              </option>
            ))}
          </select>
        </section>

        {/* 사는 곳 */}
        <section style={s.section}>
          <div style={s.sectionHeader}>
            <Paragraph typography="t3" fontWeight="bold" style={s.sectionTitle}>
              사는 곳
            </Paragraph>
            <span style={s.optionalBadge}>구까지 고르면 우리 동네 지원금도 보여요</span>
          </div>
          <div style={s.selectRow}>
            <select
              aria-label="시·도"
              style={s.select}
              value={sido ?? ''}
              onChange={(e) => {
                setSido(e.target.value || null);
                setSgg(null);
              }}
            >
              <option value="">시·도 (선택 안 함)</option>
              {sidos.map((x) => (
                <option key={x.short} value={x.short}>
                  {x.name}
                </option>
              ))}
            </select>
            <select
              aria-label="시·군·구"
              style={s.select}
              value={sgg ?? ''}
              disabled={!sido || sggs.length === 0}
              onChange={(e) => setSgg(e.target.value || null)}
            >
              <option value="">{sido && sggs.length === 0 ? '구 구분 없음' : '시·군·구'}</option>
              {sggs.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* 성별 */}
        <section style={s.section}>
          <div style={s.sectionHeader}>
            <Paragraph typography="t3" fontWeight="bold" style={s.sectionTitle}>
              성별
            </Paragraph>
            <Paragraph typography="t4" color="#8B95A1">
              미선택 시 전체 조회
            </Paragraph>
          </div>
          <SegmentedControl value={gender} onChange={(v) => setGender(v as Gender)} size="large">
            {GENDERS.map((g) => (
              <SegmentedControl.Item key={g} value={g}>
                {GENDER_LABEL[g]}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl>
        </section>

        {/* 지금 내 상황 */}
        <section style={s.section}>
          <div style={s.sectionHeader}>
            <Paragraph typography="t3" fontWeight="bold" style={s.sectionTitle}>
              지금 내 상황
            </Paragraph>
            <span style={s.optionalBadge}>여러 개 골라도 돼요</span>
          </div>
          <p style={s.sectionHint}>해당하는 걸 고르면 그 상황에만 주는 지원금까지 찾아드려요. 없으면 넘어가세요.</p>
          <div style={s.chipGrid}>
            {SITUATIONS.map((x) => {
              const on = situations.includes(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={on}
                  style={on ? { ...s.chip, ...s.chipOn } : s.chip}
                  onClick={() => toggleSituation(x.id)}
                >
                  <span aria-hidden>{x.emoji}</span> {x.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 선택 요약 */}
        <div style={s.summaryBox}>
          <Paragraph typography="t4" color="#3182F6">
            <strong>{summary}</strong> 기준으로 지원금을 찾아요
          </Paragraph>
        </div>
      </div>

      {/* 하단 CTA */}
      <div style={s.footer}>
        <div style={s.adNotice}>
          <Paragraph typography="t5" color="#8B95A1" style={s.adNoticeText}>
            {'📺 아래 버튼을 누르면\n결과를 보기 전 잠깐 광고가 표시돼요'}
          </Paragraph>
        </div>
        <Button
          display="full"
          size="xlarge"
          color="primary"
          variant="fill"
          onClick={() =>
            onSearch({ birthYear, gender, sido, sidoName: sidoInfo?.name ?? null, sgg, situations })
          }
        >
          광고 보고 지원금 찾기
        </Button>
        <Paragraph typography="t5" color="#8B95A1" style={s.footerNote}>
          {'정부24 공공서비스 정보 기준 · 매주 새로 반영'}
        </Paragraph>
      </div>
    </div>
  );
}

const GENDER_LABEL: Record<Gender, string> = {
  전체: '👥 전체',
  남성: '👨 남성',
  여성: '👩 여성',
};

const s: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100dvh',
    backgroundColor: '#F2F4F6',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '16px 20px 14px',
    backgroundColor: '#FFFFFF',
  },
  headRow: { display: 'flex', alignItems: 'center', gap: '12px' },
  headTexts: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  iconWrap: {
    width: '44px',
    height: '44px',
    flexShrink: 0,
    backgroundColor: '#EBF3FE',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
  },
  title: {
    margin: 0,
    letterSpacing: '-0.5px',
  },
  proofRow: {
    display: 'flex',
    flexWrap: 'nowrap',
    gap: '6px',
    overflow: 'hidden',
  },
  proofChip: {
    flexShrink: 0,
    padding: '4px 9px',
    borderRadius: '999px',
    backgroundColor: '#F2F4F6',
    color: '#4E5968',
    fontSize: '13px',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  subtitle: {
    margin: 0,
    wordBreak: 'keep-all',
  },
  nyWrap: { padding: '12px 16px 0' },
  nyBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 16px',
    border: 'none',
    borderRadius: '16px',
    backgroundColor: '#FFFFFF',
    textAlign: 'left',
    cursor: 'pointer',
  },
  nyEmoji: { fontSize: '26px', lineHeight: 1, flexShrink: 0 },
  nyTexts: { display: 'flex', flexDirection: 'column', gap: '3px', flex: 1, minWidth: 0 },
  nyTitle: { fontSize: '17px', fontWeight: 700, color: '#191F28', wordBreak: 'keep-all' },
  nySub: { fontSize: '13px', color: '#8B95A1' },
  nyChevron: { fontSize: '22px', color: '#B0B8C1', flexShrink: 0 },
  formAnchor: { height: '0', scrollMarginTop: '8px' },
  body: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px 16px',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '20px',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '14px',
  },
  returnWrap: {
    padding: '12px 16px 0',
  },
  returnCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  returnTitle: {
    margin: 0,
    fontSize: '20px',
    fontWeight: 700,
    color: '#191F28',
  },
  returnCond: {
    margin: 0,
    fontSize: '16px',
    color: '#4E5968',
  },
  returnList: {
    margin: '2px 0 4px',
    padding: '12px 14px',
    listStyle: 'none',
    backgroundColor: '#F9FAFB',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  returnItem: {
    fontSize: '16px',
    lineHeight: 1.45,
    color: '#333D4B',
  },
  returnRed: {
    color: '#E42939',
  },
  returnAdNotice: {
    margin: '0 0 8px',
    padding: '8px 10px',
    borderRadius: '10px',
    backgroundColor: '#F2F4F6',
    textAlign: 'center',
    fontSize: '14px',
    color: '#4E5968',
    fontWeight: 600,
  },
  returnHint: {
    margin: 0,
    textAlign: 'center',
    fontSize: '14px',
    color: '#8B95A1',
  },
  sectionTitle: {
    letterSpacing: '-0.3px',
  },
  optionalBadge: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#6B7684',
    backgroundColor: '#F2F4F6',
    padding: '3px 8px',
    borderRadius: '6px',
  },
  selectRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
  },
  select: {
    width: '100%',
    height: '52px',
    padding: '0 36px 0 14px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#191F28',
    backgroundColor: '#F2F4F6',
    border: 'none',
    borderRadius: '12px',
    appearance: 'none',
    WebkitAppearance: 'none',
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238B95A1' stroke-width='2' fill='none'/%3E%3C/svg%3E\")",
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 14px center',
  },
  sectionHint: {
    marginTop: '-6px',
    marginBottom: '14px',
    fontSize: '15px',
    lineHeight: 1.55,
    color: '#6B7684',
  },
  chipGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chip: {
    padding: '11px 14px',
    borderRadius: '12px',
    border: '1px solid #E5E8EB',
    backgroundColor: '#FFFFFF',
    fontSize: '16px',
    fontWeight: 600,
    color: '#4E5968',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  },
  chipOn: {
    border: '1px solid #3182F6',
    backgroundColor: '#EBF3FE',
    color: '#1B64DA',
  },
  summaryBox: {
    backgroundColor: '#EBF3FE',
    borderRadius: '12px',
    padding: '14px 16px',
  },
  footer: {
    padding: '16px 16px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #F2F4F6',
  },
  footerNote: {
    textAlign: 'center',
    whiteSpace: 'pre-line',
    lineHeight: 1.6,
  },
  adNotice: {
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    padding: '10px 12px',
    backgroundColor: '#F2F4F6',
    borderRadius: '10px',
  },
  adNoticeText: {
    textAlign: 'center',
    whiteSpace: 'pre-line',
    lineHeight: 1.5,
  },
};
