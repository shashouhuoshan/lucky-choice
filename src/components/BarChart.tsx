import { useId, useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  title: string;
  data: BarDatum[];
  valueName: string;
}

const W = 640;
const H = 220;
const PAD = { top: 16, right: 12, bottom: 34, left: 40 };

/** A single-series bar chart with a hover tooltip and a table view. */
export function BarChart({ title, data, valueName }: BarChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const baseId = useId();
  const max = Math.max(1, ...data.map((d) => d.value));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(28, slot * 0.7));
  const ticks = [0, Math.round(max / 2), max];

  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span>{title}</span>
        <button type="button" className="link-btn" onClick={() => setShowTable((s) => !s)}>
          {showTable ? '查看图表' : '查看数据表'}
        </button>
      </figcaption>
      {data.length === 0 ? (
        <p className="muted">暂无数据</p>
      ) : showTable ? (
        <table className="table compact">
          <thead>
            <tr>
              <th>{valueName === '期数' ? '分组' : '号码'}</th>
              <th className="num">{valueName}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{d.label}</td>
                <td className="num">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}：${data.length} 项`}>
          {ticks.map((t) => {
            const y = PAD.top + plotH - (t / max) * plotH;
            return (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="grid" />
                <text x={PAD.left - 8} y={y + 4} className="tick" textAnchor="end">
                  {t}
                </text>
              </g>
            );
          })}
          {data.map((d, i) => {
            const h = (d.value / max) * plotH;
            const x = PAD.left + slot * i + (slot - barW) / 2;
            return (
              <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={plotH} fill="transparent" />
                <rect x={x} y={PAD.top + plotH - h} width={barW} height={Math.max(h, 1)} rx={Math.min(4, barW / 2)} className={`bar${hover === i ? ' is-hover' : ''}`} />
                {data.length <= 40 && (i % Math.ceil(data.length / 20) === 0 || i === data.length - 1) && (
                  <text x={PAD.left + slot * i + slot / 2} y={H - 12} className="tick" textAnchor="middle">
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
          {hover !== null && (
            <g transform={`translate(${Math.min(W - 150, Math.max(0, PAD.left + slot * hover + slot / 2 - 70))}, ${PAD.top})`}>
              <rect width="140" height="44" rx="8" className="tip" />
              <text x="10" y="19" className="tip-text">
                {data[hover].label}
              </text>
              <text x="10" y="36" className="tip-text">
                {valueName} {data[hover].value}
              </text>
            </g>
          )}
          <text id={baseId} className="sr-only">
            {valueName}
          </text>
        </svg>
      )}
    </figure>
  );
}
