import { CLEAN, LOST, MARKED, TRIMMED } from './colors';

export type Mark = 'clean' | 'marked' | 'trimmed' | 'lost';
export const MARKS: Mark[] = ['clean', 'marked', 'trimmed', 'lost'];
export const MARK_NAMES: Record<Mark, string> = { clean: 'clean', marked: 'marked', trimmed: 'came back empty', lost: 'never came back' };
export const markOf = (kind: number): Mark => MARKS[kind];

/** One of the four symbols, centred on (x, y) inside an SVG. */
export function Shape({ mark, x, y, r = 6 }: { mark: Mark; x: number; y: number; r?: number }) {
  if (mark === 'clean') return <circle cx={x} cy={y} r={r} fill={CLEAN} />;
  if (mark === 'marked') return <path d={`M${x} ${y - r * 1.15}L${x + r * 1.15} ${y + r}L${x - r * 1.15} ${y + r}Z`} fill={MARKED} />;
  if (mark === 'trimmed') return <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke={TRIMMED} strokeWidth={r / 2} />;
  return <path d={`M${x - r} ${y}H${x + r}`} stroke={LOST} strokeWidth={r / 2.2} />;
}

export const Symbol = ({ mark, size = 14 }: { mark: Mark; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><Shape mark={mark} x={8} y={8} r={5.8} /></svg>
);

export const Key = ({ marks = MARKS }: { marks?: Mark[] }) => (
  <ul className="key" aria-label="Symbols">
    {marks.map((m) => <li key={m}><Symbol mark={m} />{MARK_NAMES[m]}</li>)}
  </ul>
);

/** What one sender hears: one row per card, time running right. An empty row means that card never came back. */
export function Wall({ rows, columns, label, names = true, step = 20, rowHeight = 21, empty = false }: { rows: Mark[][]; columns: number; label: string; names?: boolean; step?: number; rowHeight?: number; /** Leave rows without reports blank, instead of showing them as silent. */ empty?: boolean }) {
  const left = names ? 58 : 2, width = left + columns * step, height = rows.length * rowHeight;
  const r = Math.min(step, rowHeight) * 0.29;
  return (
    <svg className="wall" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={label}>
      {rows.map((row, i) => {
        const y = (i + 0.5) * rowHeight;
        const shown = row.length || empty ? row.slice(0, columns) : Array<Mark>(columns).fill('lost');
        return (
          <g key={i}>
            {names && <text x={0} y={y + 4.5} fontSize={13} fill="#535b6b">card {i + 1}</text>}
            {shown.map((mark, j) => <Shape key={j} mark={mark} x={left + (j + 0.5) * step} y={y} r={r} />)}
          </g>
        );
      })}
    </svg>
  );
}
