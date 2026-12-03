import { useState } from 'react';
import type { Metric } from '../data/percentiles';
import { formatManwon, formatPercentile, valueToPercentile } from '../data/rank';
import { estimateAnnualNetIncomeManwon } from '../lib/netIncome';
import { logClick } from '../lib/analytics';
import { card, chip, color, font } from '../lib/ui';

interface WhatIfCardProps {
  metric: Metric;
  /** 판정 금액(만원). 소득은 연 환산 세전 총급여, 순자산은 입력값 */
  value: number;
  /** 지금 전국 기준 상위 % */
  pAll: number;
}

interface Step {
  id: string;
  label: string;
  apply: (v: number) => number;
}

const INCOME_STEPS: Step[] = [
  { id: 'p5', label: '+5%', apply: (v) => v * 1.05 },
  { id: 'p10', label: '+10%', apply: (v) => v * 1.1 },
  { id: 'p20', label: '+20%', apply: (v) => v * 1.2 },
  { id: 'p50', label: '+50%', apply: (v) => v * 1.5 },
];

const ASSET_STEPS: Step[] = [
  { id: 'a1000', label: '+1천만', apply: (v) => v + 1_000 },
  { id: 'a5000', label: '+5천만', apply: (v) => v + 5_000 },
  { id: 'a10000', label: '+1억', apply: (v) => v + 10_000 },
  { id: 'a30000', label: '+3억', apply: (v) => v + 30_000 },
];

/**
 * 결과 화면 "이렇게 되면?" 카드.
 * - 소득: 세금·4대보험을 뗀 월 실수령 근사치 + 연봉이 오르면 순위가 어떻게 바뀌는지
 * - 순자산: 자산이 늘면 순위가 어떻게 바뀌는지
 * 한 번 방문에서 여러 경우를 재 보게 하려는 카드다(광고 없음).
 */
export function WhatIfCard({ metric, value, pAll }: WhatIfCardProps) {
  const isIncome = metric === 'income';
  const steps = isIncome ? INCOME_STEPS : ASSET_STEPS;
  const [picked, setPicked] = useState<Step>(steps[1]);

  const nextValue = Math.round(picked.apply(Math.max(value, 0)));
  const nextP = valueToPercentile(metric, '전체', nextValue);
  const delta = pAll - nextP;

  const netMonthly = isIncome ? Math.round(estimateAnnualNetIncomeManwon(value) / 12) : 0;
  const grossMonthly = isIncome ? Math.round(value / 12) : 0;

  const handlePick = (step: Step) => {
    if (step.id === picked.id) return;
    logClick('whatif_pick', { metric, step: step.id });
    setPicked(step);
  };

  return (
    <div style={card}>
      {isIncome && value > 0 && (
        <>
          <h2 style={font.title}>세금 떼고 나면</h2>
          <div style={s.netBox}>
            <div style={s.netRow}>
              <span style={s.netLabel}>세전 월급</span>
              <span style={s.netGross}>월 {formatManwon(grossMonthly)}</span>
            </div>
            <div style={s.netRow}>
              <span style={s.netLabelStrong}>통장에 들어오는 돈</span>
              <span style={s.netValue}>약 {formatManwon(netMonthly)}</span>
            </div>
          </div>
          <p style={font.caption}>4대보험·소득세를 뺀 근사치예요(본인 1명, 식대 20만원 비과세 기준). 실제 월급과 다를 수 있어요.</p>
          <div style={s.divider} />
        </>
      )}

      <h2 style={font.title}>{isIncome ? '연봉이 오르면?' : '순자산이 늘면?'}</h2>
      <div style={s.stepRow}>
        {steps.map((step) => (
          <button
            key={step.id}
            style={{ ...chip(picked.id === step.id), flex: 1, padding: 0 }}
            onClick={() => handlePick(step)}
            aria-pressed={picked.id === step.id}
          >
            {step.label}
          </button>
        ))}
      </div>
      <div style={s.resultBox}>
        <p style={s.resultSub}>
          {isIncome ? '연 ' : ''}
          {formatManwon(nextValue)}이면
        </p>
        <p style={s.resultMain}>상위 {formatPercentile(nextP)}</p>
        <p style={s.resultDelta}>
          {delta > 0.05 ? `지금보다 ${delta.toFixed(1)}%p 올라가요` : '지금과 거의 같은 순위예요'}
        </p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  netBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '18px 16px',
    borderRadius: '16px',
    backgroundColor: color.bg,
  },
  netRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: '8px',
  },
  netLabel: { fontSize: '15px', fontWeight: 500, color: color.textSub },
  netGross: { fontSize: '17px', fontWeight: 600, color: color.textSub },
  netLabelStrong: { fontSize: '17px', fontWeight: 600, color: color.text },
  netValue: { fontSize: '22px', fontWeight: 800, color: color.text, letterSpacing: '-0.5px' },
  divider: { height: '1px', backgroundColor: color.line, margin: '4px 0' },
  stepRow: { display: 'flex', gap: '8px' },
  resultBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    padding: '20px 16px',
    borderRadius: '16px',
    backgroundColor: color.blueWeak,
  },
  resultSub: { fontSize: '15px', fontWeight: 600, color: color.textSub },
  resultMain: { fontSize: '30px', fontWeight: 800, color: color.blue, letterSpacing: '-0.6px' },
  resultDelta: { fontSize: '15px', fontWeight: 600, color: color.text },
};
