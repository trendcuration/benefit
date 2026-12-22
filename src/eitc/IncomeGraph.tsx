import { EITC_TABLE, eitcFormula, manwon, type Household, type Stage } from './eitc';

const W = 320;
const H = 150;
const PAD_L = 8;
const PAD_R = 8;
const TOP = 26;
const BASE = 118;

/** 가구 유형의 근로장려금 곡선(사다리꼴)과 내 위치 */
export function IncomeGraph({ household, income, stage }: { household: Household; income: number; stage: Stage }) {
  const b = EITC_TABLE[household];
  const maxX = b.limit * 1.08;
  const x = (v: number) => PAD_L + (Math.min(v, maxX) / maxX) * (W - PAD_L - PAD_R);
  const y = (amt: number) => BASE - (amt / b.max) * (BASE - TOP);
  const pts = [
    [0, 0],
    [b.riseEnd, b.max],
    [b.flatEnd, b.max],
    [b.limit, 0],
    [maxX, 0],
  ];
  const line = pts.map(([v, a], i) => `${i ? 'L' : 'M'}${x(v).toFixed(1)},${y(a).toFixed(1)}`).join(' ');
  const area = `${line} L${x(maxX).toFixed(1)},${BASE} L${x(0).toFixed(1)},${BASE} Z`;
  const me = eitcFormula(household, income).amount;
  const mx = x(income);
  const my = y(stage === 'over' ? 0 : me);
  const ticks = [b.riseEnd, b.flatEnd, b.limit];

  return (
    <svg className="graph" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`내 총급여액 등 ${manwon(income)} 위치`}>
      <path d={area} fill="#E8F3FF" />
      <path d={line} fill="none" stroke="#3182F6" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1={x(0)} x2={x(maxX)} y1={BASE} y2={BASE} stroke="#E5E8EB" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={BASE} y2={BASE + 4} stroke="#B0B8C1" />
          <text x={x(t)} y={BASE + 17} fontSize="10.5" fill="#8B95A1" textAnchor="middle">
            {manwon(t)}
          </text>
        </g>
      ))}
      {stage !== 'flat' && (
      <text x={(x(b.riseEnd) + x(b.flatEnd)) / 2} y={TOP - 9} fontSize="11" fill="#3182F6" fontWeight="700" textAnchor="middle">
        {`최대 ${manwon(b.max)}`}
      </text>
      )}
      <line x1={mx} x2={mx} y1={my} y2={BASE} stroke="#191F28" strokeDasharray="3 3" strokeWidth="1" />
      <circle cx={mx} cy={my} r="7" fill="#fff" stroke="#191F28" strokeWidth="2.5" />
      <text x={Math.min(Math.max(mx, stage === 'flat' ? 50 : 22), W - (stage === 'flat' ? 50 : 22))} y={Math.max(my - 13, 12)} fontSize="11.5" fontWeight="700" fill="#191F28" textAnchor="middle">
        {stage === 'flat' ? `나 · 최대 ${manwon(b.max)}` : '나'}
      </text>
    </svg>
  );
}
