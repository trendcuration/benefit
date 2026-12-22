import { useEffect } from 'react';
import { HOUSEHOLD_LABEL, INDUSTRIES, manwon, type EitcInput, type EitcResult, type Stage } from './eitc';
import { formatMd, formatRange, type ScheduleState } from './schedule';
import { formatWon } from './format';
import { logClick } from '../lib/analytics';
import { openExternal } from '../lib/links';
import { IncomeGraph } from './IncomeGraph';

interface Props {
  input: EitcInput;
  result: EitcResult;
  noIncome: boolean;
  schedule: ScheduleState;
  onRestart: () => void;
  onClose: () => void;
}

const STAGE_TEXT: Record<Stage, string> = {
  rise: '버는 만큼 늘어나는 구간',
  flat: '최대 금액을 받는 구간',
  fall: '더 벌수록 줄어드는 구간',
  over: '소득 기준을 넘었어요',
};

const HOMETAX_URL = 'https://hometax.go.kr';

export function ResultPage({ input, result: r, noIncome, schedule, onRestart, onClose }: Props) {
  useEffect(() => {
    // 소득·금액은 기록하지 않는다
    logClick('eitc_result_view', { household: input.household, stage: r.stage, eligible: r.total > 0 });
  }, [input, r]);

  const why = zeroReason(input, r, noIncome);
  const industry = INDUSTRIES.find((i) => i.id === input.industryId);
  const { open, next } = schedule;

  return (
    <div className="page grey">
      <section className="result-top">
        <p className="label">{`${HOUSEHOLD_LABEL[input.household]} · 예상 장려금`}</p>
        <p className={`amount${r.total ? '' : ' zero'}`}>{r.total ? formatWon(r.total) : '받기 어려워요'}</p>
        {r.total > 0 && (
          <div className="split">
            <span>
              근로장려금<b>{formatWon(r.eitc)}</b>
            </span>
            {input.children > 0 && (
              <span>
                자녀장려금<b>{formatWon(r.ctc)}</b>
              </span>
            )}
          </div>
        )}
        {why && <p className="why">{why}</p>}
      </section>

      <div className="result-cards">
        {!noIncome && (
          <section className="card">
            <h4>내 소득은 어느 구간일까요?</h4>
            <span className={`stage-chip ${r.stage}`}>{STAGE_TEXT[r.stage]}</span>
            <IncomeGraph household={input.household} income={r.totalIncome} stage={r.stage} />
            <p className="sub">{stageAdvice(r)}</p>
          </section>
        )}

        {!noIncome && (
          <section className="card">
            <h4>이렇게 계산했어요</h4>
            <div className="rows">
              {input.wage > 0 && <Row k="근로소득" v={formatWon(input.wage)} />}
              {input.business > 0 && (
                <Row k={`사업소득(매출 × ${Math.round((industry?.rate ?? 0.3) * 100)}%)`} v={formatWon(r.businessAdjusted)} />
              )}
              {input.religious > 0 && <Row k="종교인소득" v={formatWon(input.religious)} />}
              <Row k="총급여액 등" v={formatWon(r.totalIncome)} />
              <Row k="근로장려금 산식" v={formatWon(r.eitcBase)} />
              {input.children > 0 && <Row k={`자녀장려금 산식(${input.children}명)`} v={formatWon(r.ctcBase)} />}
              {r.assetsHalf && <Row k="재산 1억 7천만원 이상" v="× 50%" minus />}
              {r.assetsOver && <Row k="재산 2억 4천만원 이상" v="받을 수 없음" minus />}
              {r.lateCut && <Row k="기한 후 신청" v="× 95%" minus />}
              <Row k="예상 장려금" v={formatWon(r.total)} total />
            </div>
          </section>
        )}

        <section className="card">
          <h4>{open ? `${formatMd(open.end)}까지 신청할 수 있어요` : next ? `다음 신청은 ${formatMd(next.start)}부터예요` : '신청 방법'}</h4>
          <p className="sub">
            {open
              ? `지금은 ${open.title} 기간이에요(${formatRange(open)}). ${open.note}.`
              : next
                ? `${next.title} · ${formatRange(next)}. ${next.note}.`
                : ''}
          </p>
          <div className="apply-steps">
            <div>
              <i>1</i>
              <span>홈택스 또는 손택스 앱에 로그인해요</span>
            </div>
            <div>
              <i>2</i>
              <span>‘장려금·연말정산·전자기부금’ → ‘근로·자녀장려금’을 눌러요</span>
            </div>
            <div>
              <i>3</i>
              <span>안내문을 받았다면 ARS 1544-9944로 전화 신청도 돼요</span>
            </div>
          </div>
          <button className="btn weak" onClick={() => {
              logClick('eitc_hometax_click');
              void openExternal(HOMETAX_URL);
            }}>
            홈택스에서 신청하기
          </button>
        </section>

        <p className="fine">
          조세특례제한법 산정식으로 계산한 예상액이에요. 실제 금액은 국세청이 소득·재산·가구원을 확인해 정하고, 산정표 구간에 따라 몇백 원
          차이가 날 수 있어요. 이자·배당·연금 같은 다른 소득이 있으면 소득 기준에 함께 더해지고, 자녀장려금을 받으면 연말정산 자녀세액공제는 그만큼 줄어요.
        </p>
      </div>

      <div className="cta two">
        <button
          className="btn grey"
          onClick={() => {
            logClick('eitc_recalc_click');
            onRestart();
          }}
        >
          다시 계산하기
        </button>
        <button className="btn" onClick={onClose}>
          지원금 더 보기
        </button>
      </div>
    </div>
  );
}

function Row({ k, v, minus, total }: { k: string; v: string; minus?: boolean; total?: boolean }) {
  return (
    <div className={`r${total ? ' total' : ''}`}>
      <span className="k">{k}</span>
      <span className={`v${minus ? ' minus' : ''}`}>{v}</span>
    </div>
  );
}

function zeroReason(input: EitcInput, r: EitcResult, noIncome: boolean): string | null {
  if (r.total > 0) {
    if (r.eitc === 0 && r.ctc > 0) return `근로장려금은 소득 기준(${manwon(r.bracket.limit)} 미만)을 넘었지만, 자녀장려금은 받을 수 있어요.`;
    return null;
  }
  if (noIncome) return '근로장려금은 일해서 번 소득(근로·사업·종교인소득)이 있어야 받을 수 있어요.';
  if (r.assetsOver) return '가구원 재산이 2억 4천만원 이상이면 근로·자녀장려금을 받을 수 없어요.';
  if (r.overLimit) {
    const kid = input.children > 0 ? ' 자녀장려금도 부부 소득 7,000만원 미만일 때만 받아요.' : '';
    return `${HOUSEHOLD_LABEL[input.household]}는 총소득이 ${manwon(r.bracket.limit)} 미만이어야 해요.${kid}`;
  }
  return '계산한 금액이 1만 5천원보다 적으면 지급되지 않아요.';
}

function stageAdvice(r: EitcResult): string {
  const b = r.bracket;
  switch (r.stage) {
    case 'rise':
      return `${manwon(b.riseEnd)}까지는 버는 만큼 장려금도 늘어나요. ${manwon(b.riseEnd)}~${manwon(b.flatEnd)} 사이면 최대 ${manwon(b.max)}을 받아요.`;
    case 'flat':
      return `${manwon(b.riseEnd)}~${manwon(b.flatEnd)} 사이라 최대 금액 구간이에요.`;
    case 'fall':
      return `${manwon(b.flatEnd)}부터는 더 벌수록 조금씩 줄어서 ${manwon(b.limit)}가 되면 0원이 돼요.`;
    case 'over':
      return `${manwon(b.limit)} 이상이면 근로장려금을 받을 수 없어요.`;
  }
}
