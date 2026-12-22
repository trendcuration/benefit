import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdNoticePage } from '../pages/AdNoticePage';
import { adsSupported, shouldShowInterstitial } from '../lib/ads';
import { logClick } from '../lib/analytics';
import { pushBackHandler } from '../lib/backStack';
import { EMPTY_ANSWERS, toInput, type Answers } from './answers';
import { calculate, type EitcInput, type EitcResult } from './eitc';
import { FunnelPage } from './FunnelPage';
import { ResultPage } from './ResultPage';
import { scheduleState } from './schedule';
import './eitc.css';

type View = 'funnel' | 'ad' | 'result';

/**
 * 근로·자녀장려금 예상 금액 계산(내 근로장려금 계산 앱의 계산기를 이 앱 안에 넣은 것).
 * 지금 화면 위에 덧씌우고, 시스템 뒤로가기는 결과 → 닫기, 질문 → 이전 질문 → 닫기 순서로 받는다.
 * 산식·일정을 고칠 때는 eitc-calc 저장소의 lib와 같이 고친다.
 */
export function EitcCalc({ from, onClose }: { from: 'detail' | 'home' | 'results'; onClose: () => void }) {
  const base = useMemo(() => scheduleState(), []);
  const [view, setView] = useState<View>('funnel');
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState<{ input: EitcInput; result: EitcResult; noIncome: boolean } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const toTop = useCallback(() => rootRef.current?.scrollTo(0, 0), []);

  useEffect(() => logClick('eitc_open', { from }), [from]);

  const stateRef = useRef({ view, step, onClose });
  stateRef.current = { view, step, onClose };
  useEffect(
    () =>
      pushBackHandler(() => {
        const { view: v, step: st, onClose: close } = stateRef.current;
        if (v === 'ad') return;
        if (v === 'funnel' && st > 0) setStep(st - 1);
        else close();
      }),
    []
  );

  const finish = () => {
    const input = toInput(answers, base.late);
    const noIncome = Boolean(answers.noIncome);
    setRun({ input, result: calculate(input), noIncome });
    // 소득이 없으면 0원 안내뿐이라 광고 없이 바로 보여준다
    setView(!noIncome && shouldShowInterstitial() ? 'ad' : 'result');
    toTop();
  };
  const showResult = useCallback(() => setView('result'), []);

  return (
    <div className="eitc" ref={rootRef} role="dialog" aria-label="근로장려금 예상 금액 계산">
      {view === 'funnel' && (
        <FunnelPage
          answers={answers}
          setAnswers={setAnswers}
          step={step}
          setStep={setStep}
          incomeYear={base.incomeYear}
          adNotice={adsSupported()}
          onFinish={finish}
          onStepShown={toTop}
        />
      )}
      {view === 'ad' && <AdNoticePage what="예상 장려금" onDone={showResult} />}
      {view === 'result' && run && (
        <ResultPage
          input={run.input}
          result={run.result}
          noIncome={run.noIncome}
          schedule={scheduleState(undefined, run.input.business === 0 && run.input.religious === 0)}
          onRestart={() => {
            setAnswers(EMPTY_ANSWERS);
            setStep(0);
            setView('funnel');
          }}
          onClose={onClose}
        />
      )}
    </div>
  );
}
