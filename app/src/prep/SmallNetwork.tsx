import type { ReactNode } from 'react';

export const ROADS = 4;
export const roadX = (road: number) => 220 + road * 90;

/** Two racks and four spines. Each highlighted path goes from a sender on the left to a receiver on the right. */
export function SmallNetwork({ paths, label, children }: { paths: { from: number; road: number; color: string; dashed?: boolean }[]; label: string; children?: ReactNode }) {
  const left = 90, right = 620;
  return (
    <svg className="chart" viewBox="0 0 700 250" role="img" aria-label={label}>
      {Array.from({ length: ROADS }, (_, r) => <path key={r} d={`M${left} 150L${roadX(r)} 40L${right} 150`} fill="none" stroke="#d9d6cd" strokeWidth={2} />)}
      {paths.map((p, i) => {
        const shift = paths.length > 1 && paths.every((q) => q.road === p.road) ? (i ? 3.5 : -3.5) : 0;
        return <path key={i} d={`M${left - 40 + p.from * 80} 215L${left + shift} 150L${roadX(p.road)} ${40 + shift}L${right + shift} 150L${right - 40 + p.from * 80} 215`} fill="none" stroke={p.color} strokeWidth={5} strokeLinejoin="round" strokeDasharray={p.dashed ? '10 6' : undefined} />;
      })}
      {Array.from({ length: ROADS }, (_, r) => <g key={r}><rect x={roadX(r) - 32} y={27} width={64} height={26} rx={5} fill="#1d2433" /><text x={roadX(r)} y={45} textAnchor="middle" className="on-dark">road {r + 1}</text></g>)}
      {[left, right].map((x) => <g key={x}><rect x={x - 62} y={138} width={124} height={24} rx={5} fill="#1d2433" /></g>)}
      {[0, 1].flatMap((h) => [left, right].map((x) => <rect key={`${h}${x}`} x={x - 51 + h * 80} y={212} width={22} height={22} fill="#8fa1a8" />))}
      <text x={left + 72} y={232} className="svg-note">senders</text><text x={right - 72} y={232} textAnchor="end" className="svg-note">receivers</text>
      {children}
    </svg>
  );
}
