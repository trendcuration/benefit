import { useEffect, useRef, useState } from 'react';
import { INDUSTRIES, manwon, type Assets } from './eitc';
import { stepReady, stepsFor, type Answers, type IncomeKind, type StepId } from './answers';
import { formatAmountInput, parseAmountInput } from './format';
import { logClick } from '../lib/analytics';

interface Props {
  answers: Answers;
  setAnswers: (a: Answers) => void;
  step: number;
  setStep: (n: number) => void;
  incomeYear: number;
  adNotice: boolean;
  onFinish: () => void;
  /** 질문이 바뀌면 덧씌운 화면을 맨 위로 올린다 */
  onStepShown: () => void;
}

/** 한 화면에 질문 하나(토스 퍼널 방식). 하나만 고르는 질문은 고르면 바로 다음으로 넘어간다. */
export function FunnelPage({ answers, setAnswers, step, setStep, incomeYear, adNotice, onFinish, onStepShown }: Props) {
  const steps = stepsFor(answers);
  const id = steps[Math.min(step, steps.length - 1)];
  const isLast = step >= steps.length - 1;
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(advanceTimer.current), []);
  useEffect(() => {
    onStepShown();
  }, [id, onStepShown]);

  const next = (a: Answers = answers) => {
    const s = stepsFor(a);
    logClick('eitc_step_answer', { step: id, index: step });
    if (step >= s.length - 1) onFinish();
    else setStep(step + 1);
  };

  /** 하나만 고르는 질문: 선택을 보여 준 뒤 잠깐 있다가 넘어간다 */
  const pick = (patch: Partial<Answers>) => {
    const a = { ...answers, ...patch };
    setAnswers(a);
    clearTimeout(advanceTimer.current);
    // 마지막 질문(재산)은 광고 안내가 붙은 버튼으로 넘어간다 — 고르자마자 광고가 나오지 않게
    if (stepsFor(a).indexOf(id) === stepsFor(a).length - 1 && !a.noIncome) return;
    advanceTimer.current = setTimeout(() => next(a), 220);
  };

  const ready = stepReady(id, answers);
  const progress = ((step + 1) / steps.length) * 100;
  const showCta = !['who', 'spouse', 'children'].includes(id);
  const finalCta = isLast && !answers.noIncome;

  return (
    <div className="page">
      <div className="progress" aria-hidden>
        <i style={{ width: `${progress}%` }} />
      </div>
      <div className="content" key={id}>
        <Step id={id} answers={answers} setAnswers={setAnswers} pick={pick} incomeYear={incomeYear} />
      </div>
      {showCta && (
        <div className="cta">
          {finalCta && adNotice && <p className="notice">📺 버튼을 누르면 결과를 보기 전 잠깐 광고가 나와요</p>}
          <button className="btn" disabled={!ready} onClick={() => next()}>
            {finalCta ? (adNotice ? '광고 보고 결과 보기' : '결과 보기') : '다음'}
          </button>
        </div>
      )}
    </div>
  );
}

interface StepProps {
  id: StepId;
  answers: Answers;
  setAnswers: (a: Answers) => void;
  pick: (patch: Partial<Answers>) => void;
  incomeYear: number;
}

function Step({ id, answers: a, setAnswers, pick, incomeYear }: StepProps) {
  const couple = a.who === 'spouse' && a.spouseWorks;
  switch (id) {
    case 'who':
      return (
        <>
          <p className="eyebrow">가구 유형</p>
          <h1 className="q-title">누구와 함께 살고 있나요?</h1>
          <p className="q-desc">{`${incomeYear}년 12월 31일 기준으로 골라 주세요`}</p>
          <div className="options">
            <Option emoji="🙋" title="혼자 살아요" desc="배우자·자녀·70세 이상 부모님이 없어요" on={a.who === 'alone'} onClick={() => pick({ who: 'alone', spouseWorks: undefined, children: 0 })} />
            <Option emoji="💑" title="배우자가 있어요" desc="자녀가 있어도 여기를 골라요" on={a.who === 'spouse'} onClick={() => pick({ who: 'spouse' })} />
            <Option emoji="👨‍👧" title="배우자 없이 가족과 살아요" desc="18세 미만 자녀나 70세 이상 부모님(소득 100만원 이하)과 함께 살아요" on={a.who === 'family'} onClick={() => pick({ who: 'family', spouseWorks: undefined })} />
          </div>
        </>
      );
    case 'spouse':
      return (
        <>
          <p className="eyebrow">가구 유형</p>
          <h1 className="q-title">{`배우자도 ${incomeYear}년에\n300만원 이상 벌었나요?`}</h1>
          <p className="q-desc">월급·사업소득을 합친 금액이에요. 이걸로 홑벌이·맞벌이가 갈려요.</p>
          <div className="options">
            <Option emoji="👫" title="네, 300만원 이상 벌었어요" desc="맞벌이가구 · 최대 330만원" on={a.spouseWorks === true} onClick={() => pick({ spouseWorks: true })} />
            <Option emoji="🏠" title="아니요, 300만원보다 적어요" desc="홑벌이가구 · 최대 285만원" on={a.spouseWorks === false} onClick={() => pick({ spouseWorks: false })} />
          </div>
        </>
      );
    case 'children':
      return (
        <>
          <p className="eyebrow">자녀장려금</p>
          <h1 className="q-title">18세 미만 자녀가 몇 명인가요?</h1>
          <p className="q-desc">{'자녀 1명당 최대 100만원 자녀장려금도\n함께 계산해 드려요'}</p>
          <div className="chips">
            {[0, 1, 2, 3, 4].map((n) => (
              <button key={n} className={`chip${a.children === n ? ' on' : ''}`} onClick={() => pick({ children: n })}>
                {n === 0 ? '없음' : n === 4 ? '4명+' : `${n}명`}
              </button>
            ))}
          </div>
          {a.who === 'family' && <p className="hint" style={{ marginTop: 16 }}>70세 이상 부모님만 계시면 ‘없음’을 골라요</p>}
        </>
      );
    case 'kinds': {
      const toggle = (k: IncomeKind) => {
        const kinds = a.kinds.includes(k) ? a.kinds.filter((x) => x !== k) : [...a.kinds, k];
        setAnswers({ ...a, kinds, noIncome: false });
      };
      return (
        <>
          <p className="eyebrow">소득</p>
          <h1 className="q-title">{`${incomeYear}년에 어떤 일로\n돈을 벌었나요?`}</h1>
          <p className="q-desc">{couple ? '본인과 배우자 소득을 모두 골라요 · 여러 개 골라도 돼요' : '여러 개 골라도 돼요'}</p>
          <div className="options">
            <Option multi emoji="🏢" title="회사에서 월급을 받았어요" desc="아르바이트·일용직 포함" on={a.kinds.includes('wage')} onClick={() => toggle('wage')} />
            <Option multi emoji="🛵" title="장사·프리랜서로 벌었어요" desc="배달·대리운전·가게·3.3% 떼는 일" on={a.kinds.includes('business')} onClick={() => toggle('business')} />
            <Option multi emoji="⛪" title="종교단체에서 받았어요" desc="종교인소득" on={a.kinds.includes('religious')} onClick={() => toggle('religious')} />
            <Option emoji="🙅" title="일해서 번 돈이 없어요" on={Boolean(a.noIncome)} onClick={() => pick({ kinds: [], noIncome: true })} />
          </div>
        </>
      );
    }
    case 'wage':
      return <WageStep a={a} setAnswers={setAnswers} incomeYear={incomeYear} couple={Boolean(couple)} />;
    case 'business':
      return <BusinessStep a={a} setAnswers={setAnswers} incomeYear={incomeYear} couple={Boolean(couple)} />;
    case 'religious':
      return (
        <>
          <p className="eyebrow">종교인소득</p>
          <h1 className="q-title">{`${incomeYear}년에 받은\n종교인소득은 얼마인가요?`}</h1>
          <MoneyField label="1년 합계(세전)" value={a.religious} onChange={(v) => setAnswers({ ...a, religious: v })} />
        </>
      );
    case 'assets':
      return (
        <>
          <p className="eyebrow">재산</p>
          <h1 className="q-title">{`가구원 재산을 모두 더하면\n얼마쯤인가요?`}</h1>
          <p className="q-desc">{`집·땅(공시가격), 전세보증금, 자동차, 예금·적금·주식을 더해요. 대출은 빼지 않아요. (${incomeYear}년 6월 1일 기준)`}</p>
          <div className="options">
            {(
              [
                ['low', '🌱', '1억 7천만원보다 적어요', '장려금을 전부 받아요'],
                ['mid', '🏡', '1억 7천만원 ~ 2억 4천만원', '장려금이 절반으로 줄어요'],
                ['high', '🏢', '2억 4천만원 이상이에요', '장려금을 받을 수 없어요'],
              ] as [Assets, string, string, string][]
            ).map(([v, e, t, d]) => (
              <Option key={v} emoji={e} title={t} desc={d} on={a.assets === v} onClick={() => pick({ assets: v })} />
            ))}
          </div>
        </>
      );
  }
}

function WageStep({ a, setAnswers, incomeYear, couple }: { a: Answers; setAnswers: (a: Answers) => void; incomeYear: number; couple: boolean }) {
  const year = a.wageMode === 'month' ? parseAmountInput(a.wageMonthly) * Math.min(12, parseAmountInput(a.wageMonths)) : 0;
  return (
    <>
      <p className="eyebrow">근로소득</p>
      <h1 className="q-title">{`${incomeYear}년에 받은 월급은\n모두 얼마인가요?`}</h1>
      <p className="q-desc">{couple ? '부부 두 사람 것을 더해 주세요 · 세금 떼기 전 금액' : '세금 떼기 전 금액이에요'}</p>
      <div className="toggle" role="tablist">
        <button className={a.wageMode === 'year' ? 'on' : ''} onClick={() => setAnswers({ ...a, wageMode: 'year' })}>1년 합계로</button>
        <button className={a.wageMode === 'month' ? 'on' : ''} onClick={() => setAnswers({ ...a, wageMode: 'month' })}>월급 × 개월로</button>
      </div>
      {a.wageMode === 'year' ? (
        <>
          <MoneyField label="1년 총급여" value={a.wageYear} onChange={(v) => setAnswers({ ...a, wageYear: v })} />
          <p className="hint">연말정산 원천징수영수증의 ‘총급여’를 넣으면 가장 정확해요. 식대 등 비과세는 빼요.</p>
        </>
      ) : (
        <>
          <MoneyField label="한 달 평균 월급(세전)" value={a.wageMonthly} onChange={(v) => setAnswers({ ...a, wageMonthly: v })} />
          <div className="field" style={{ marginTop: 20 }}>
            <label>일한 개월 수</label>
            <div className="chips" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 4 }}>
              {[3, 6, 9, 10, 11, 12].map((m) => (
                <button key={m} className={`chip${parseAmountInput(a.wageMonths) === m ? ' on' : ''}`} style={{ height: 48, fontSize: 16 }} onClick={() => setAnswers({ ...a, wageMonths: String(m) })}>
                  {m}개월
                </button>
              ))}
            </div>
          </div>
          {year > 0 && (
            <p className="hint">
              1년 합계 <b>{manwon(year)}</b>으로 계산해요
            </p>
          )}
        </>
      )}
    </>
  );
}

function BusinessStep({ a, setAnswers, incomeYear, couple }: { a: Answers; setAnswers: (a: Answers) => void; incomeYear: number; couple: boolean }) {
  const [sheet, setSheet] = useState(false);
  const ind = INDUSTRIES.find((i) => i.id === a.industryId) ?? INDUSTRIES[0];
  const sales = parseAmountInput(a.business);
  return (
    <>
      <p className="eyebrow">사업소득</p>
      <h1 className="q-title">{`${incomeYear}년 사업 매출은\n얼마인가요?`}</h1>
      <p className="q-desc">{`경비를 빼기 전 들어온 돈 전부예요${couple ? ' · 부부 합산' : ''}. 업종에 따라 정해진 비율만 소득으로 쳐요.`}</p>
      <button className="select-row" onClick={() => setSheet(true)}>
        <div>
          <div className="t">{ind.label}</div>
          <div className="d">{`${ind.example} · 매출의 ${Math.round(ind.rate * 100)}%`}</div>
        </div>
        <span className="arrow">›</span>
      </button>
      <MoneyField label="1년 매출(총수입금액)" value={a.business} onChange={(v) => setAnswers({ ...a, business: v })} />
      {sales > 0 && (
        <p className="hint">
          소득으로 치는 금액 <b>{manwon(Math.round(sales * ind.rate))}</b> (매출 × {Math.round(ind.rate * 100)}%)
        </p>
      )}
      {sheet && (
        <>
          <div className="sheet-dim" onClick={() => setSheet(false)} />
          <div className="sheet" role="dialog" aria-label="업종 고르기">
            <div className="grab" />
            <h3>어떤 일을 했나요?</h3>
            <p>업종마다 매출 중 소득으로 치는 비율이 달라요</p>
            {INDUSTRIES.map((i) => (
              <button
                key={i.id}
                className="row"
                onClick={() => {
                  setAnswers({ ...a, industryId: i.id });
                  setSheet(false);
                }}
              >
                <div>
                  <div className="t" style={i.id === a.industryId ? { color: 'var(--blue)' } : undefined}>{i.label}</div>
                  <div className="d">{i.example}</div>
                </div>
                <span className="r">{Math.round(i.rate * 100)}%</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function MoneyField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const n = parseAmountInput(value);
  return (
    <div className="field">
      <label>{label}</label>
      <div className="money">
        <input inputMode="numeric" placeholder="0" value={formatAmountInput(value)} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <span>원</span>
      </div>
      {n > 0 && <p className="hint">{manwon(n)}</p>}
      <div className="quick">
        {[1_000_000, 5_000_000, 10_000_000].map((d) => (
          <button key={d} onClick={() => onChange(String(n + d))}>
            +{manwon(d)}
          </button>
        ))}
        {n > 0 && <button onClick={() => onChange('')}>지우기</button>}
      </div>
    </div>
  );
}

function Option({ emoji, title, desc, on, onClick, multi }: { emoji: string; title: string; desc?: string; on: boolean; onClick: () => void; multi?: boolean }) {
  return (
    <button className={`option${on ? ' on' : ''}`} onClick={onClick} aria-pressed={on}>
      <span className="emoji" aria-hidden>
        {emoji}
      </span>
      <span className="txt">
        <span className="t" style={{ display: 'block' }}>{title}</span>
        {desc && <span className="d" style={{ display: 'block' }}>{desc}</span>}
      </span>
      {multi && <span className="check">{on ? '✓' : ''}</span>}
    </button>
  );
}
