import { useEffect, useState, type CSSProperties } from 'react';
import { isPushAgreed, pushSupported, turnOnPush } from '../lib/push';
import { logClick } from '../lib/analytics';

/** 결과 화면의 정기 알림 동의 카드. 이미 켰거나 지원하지 않는 환경이면 보이지 않는다. */
export function PushCard({ from }: { from: string }) {
  const [state, setState] = useState<'hidden' | 'ask' | 'busy' | 'done'>('hidden');

  useEffect(() => {
    void pushSupported().then((ok) => {
      if (!ok || isPushAgreed()) return;
      setState('ask');
      logClick('push_card_view', { from });
    });
  }, [from]);

  if (state === 'hidden') return null;
  if (state === 'done') {
    return (
      <div style={s.card}>
        <p style={s.title}>알림을 켰어요</p>
        <p style={s.desc}>매주 일요일 오후 7시에 알려드릴게요.</p>
      </div>
    );
  }
  return (
    <div style={s.card}>
      <p style={s.title}>매주 일요일, 내 소득 위치 알려드릴까요?</p>
      <p style={s.desc}>월급이나 자산이 바뀌면 순위도 달라져요. 일요일 저녁에 한 번씩 다시 확인하라고 알려드려요.</p>
      <button
        type="button"
        style={s.btn}
        disabled={state === 'busy'}
        onClick={async () => {
          setState('busy');
          const r = await turnOnPush(from);
          setState(r === 'agreed' || r === 'already' ? 'done' : 'ask');
        }}
      >
        알림 받기
      </button>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  card: { background: '#EEF4FF', border: '1px solid #C9DCFF', borderRadius: 16, padding: '16px 18px', margin: '0 0 16px' },
  title: { margin: 0, fontSize: 16, fontWeight: 700, color: '#191F28', wordBreak: 'keep-all' },
  desc: { margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: '#4E5968', wordBreak: 'keep-all' },
  btn: {
    marginTop: 12,
    border: 0,
    borderRadius: 10,
    background: '#3182F6',
    color: '#fff',
    fontSize: 15,
    fontWeight: 700,
    padding: '10px 16px',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
};
