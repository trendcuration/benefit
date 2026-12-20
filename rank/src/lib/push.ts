import { logClick } from './analytics';

/**
 * 매주 일요일 오후 7시 '내 소득 순위' 알림 동의.
 * 콘솔: 알림동의문 145778, 정기 발송 메시지 코드 income-rank-weekly-rank (2026-12-20, MCP로 생성).
 * 발송 메시지가 없으면 동의 화면이 SCHEME_URI_NOT_EXIST 오류를 낸다.
 */
const TEMPLATE_CODE = 'income-rank-weekly-rank';
const AGREED_KEY = 'income-rank-push-agreed';

export type PushOutcome = 'agreed' | 'already' | 'rejected' | 'error';
type AgreementResult = 'newAgreement' | 'alreadyAgreed' | 'agreementRejected' | 'error';

export function isPushAgreed(): boolean {
  try {
    return localStorage.getItem(AGREED_KEY) === 'true';
  } catch {
    return false;
  }
}

function markAgreed() {
  try {
    localStorage.setItem(AGREED_KEY, 'true');
  } catch {
    // 저장이 막힌 환경
  }
}

export async function pushSupported(): Promise<boolean> {
  try {
    const { Notification } = await import('@apps-in-toss/web-framework');
    return Notification.requestAgreement.isSupported();
  } catch {
    return false;
  }
}

function errorName(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as { code?: unknown; message?: unknown };
    return String(e.code ?? e.message ?? 'unknown');
  }
  return String(error);
}

function requestAgreement(): Promise<AgreementResult> {
  return import('@apps-in-toss/web-framework')
    .then(
      ({ Notification }) =>
        new Promise<AgreementResult>((resolve) => {
          let cleanup: (() => void) | undefined;
          try {
            cleanup = Notification.requestAgreement({
              options: { templateCode: TEMPLATE_CODE },
              onEvent: (r) => {
                cleanup?.();
                resolve(r.type);
              },
              onError: (error) => {
                cleanup?.();
                logClick(`push_agree_error_${errorName(error).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40).toLowerCase()}`);
                resolve('error');
              },
            });
          } catch {
            resolve('error');
          }
        })
    )
    .catch(() => 'error' as const);
}

/** 알림 동의 화면을 띄운다. from은 카드가 놓인 자리. */
export async function turnOnPush(from: string): Promise<PushOutcome> {
  logClick('push_cta_click', { from });
  const result = await requestAgreement();
  if (result === 'error') return 'error';
  if (result === 'agreementRejected') {
    logClick('push_agree_rejected', { from });
    return 'rejected';
  }
  markAgreed();
  logClick(result === 'alreadyAgreed' ? 'push_agree_already' : 'push_agree_new', { from });
  return result === 'alreadyAgreed' ? 'already' : 'agreed';
}
