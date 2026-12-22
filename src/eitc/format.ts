export function formatWon(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

/** 숫자 입력창의 원문자열(콤마 포함 가능)을 정수로 변환한다. 빈 값/비숫자는 0. */
export function parseAmountInput(raw: string): number {
  const digitsOnly = raw.replace(/[^0-9]/g, '');
  if (!digitsOnly) return 0;
  return parseInt(digitsOnly, 10);
}

/** 숫자 입력창에 표시할 3자리 콤마 포맷 문자열 */
export function formatAmountInput(raw: string): string {
  const n = parseAmountInput(raw);
  return n === 0 ? '' : n.toLocaleString('ko-KR');
}
