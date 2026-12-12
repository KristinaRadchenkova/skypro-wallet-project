import { useEffect, useRef, useState } from 'react';
import { compactAmount, niceMax } from '../utils/dates';
import { formatAmount } from '../data/expenses';
import './SpendChart.css';

const WIDTH = 820;
const HEIGHT = 300;
const PADDING = { top: 20, right: 16, bottom: 36, left: 72 };

// Столбцы и линейный график по готовым бакетам { key, label, total }.
function SpendChart({ buckets, chartType }) {
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);

  const innerWidth = WIDTH - PADDING.left - PADDING.right;
  const innerHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const maxValue = niceMax(Math.max(...buckets.map((bucket) => bucket.total), 1));
  const baseY = PADDING.top + innerHeight;
  const slot = innerWidth / Math.max(buckets.length, 1);
  const barWidth = Math.max(3, Math.min(26, slot * 0.62));
  const xCenter = (index) => PADDING.left + slot * index + slot / 2;
  const yOf = (value) => baseY - (value / maxValue) * innerHeight;
  const labelStep = Math.ceil(buckets.length / 10) || 1;

  const points = buckets.map((bucket, index) => [xCenter(index), yOf(bucket.total)]);
  const linePath = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1][0]} ${baseY} L ${points[0][0]} ${baseY} Z`
    : '';

  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue / 4) * index);

  // Данные пересчитались — старый индекс наведения больше не актуален.
  useEffect(() => {
    setHoverIndex(null);
  }, [buckets, chartType]);

  // Переводим координату курсора в индекс ближайшей точки графика.
  const handleMove = (event) => {
    if (chartType !== 'line' || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0) return;

    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.round((x - PADDING.left - slot / 2) / slot);
    setHoverIndex(Math.max(0, Math.min(buckets.length - 1, index)));
  };

  const handleLeave = () => setHoverIndex(null);

  const hovered = hoverIndex !== null && chartType === 'line' ? buckets[hoverIndex] : null;
  const hoverX = hovered ? xCenter(hoverIndex) : 0;
  const hoverY = hovered ? yOf(hovered.total) : 0;
  const labelAnchor =
    hoverX < PADDING.left + 70 ? 'start' : hoverX > WIDTH - PADDING.right - 70 ? 'end' : 'middle';
  const labelY = Math.max(hoverY - 14, PADDING.top + 10);

  return (
    <svg
      ref={svgRef}
      className="spend-chart"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="График расходов за выбранный период"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <defs>
        <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9F6BFF" />
          <stop offset="100%" stopColor="#7B2FF2" />
        </linearGradient>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(123, 47, 242, 0.28)" />
          <stop offset="100%" stopColor="rgba(123, 47, 242, 0.02)" />
        </linearGradient>
      </defs>

      {ticks.map((value) => (
        <g key={`tick-${value}`}>
          <line
            x1={PADDING.left}
            x2={WIDTH - PADDING.right}
            y1={yOf(value)}
            y2={yOf(value)}
            stroke="#EEEEF2"
            strokeWidth="1"
          />
          <text x={PADDING.left - 12} y={yOf(value) + 4} textAnchor="end" className="chart-axis">
            {compactAmount(value)}
          </text>
        </g>
      ))}

      {chartType === 'bar' ? (
        buckets.map((bucket, index) => {
          const top = yOf(bucket.total);
          const barHeight = Math.max(baseY - top, bucket.total > 0 ? 2 : 0);

          return (
            <rect
              key={bucket.key}
              x={xCenter(index) - barWidth / 2}
              y={baseY - barHeight}
              width={barWidth}
              height={barHeight}
              rx="5"
              fill="url(#barFill)"
            >
              <title>{`${bucket.label}: ${formatAmount(bucket.total)} ₽`}</title>
            </rect>
          );
        })
      ) : (
        <>
          <path d={areaPath} fill="url(#areaFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#7B2FF2"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {points.map(([x, y], index) => (
            <circle
              key={buckets[index].key}
              cx={x}
              cy={y}
              r="3.5"
              fill="#FFFFFF"
              stroke="#7B2FF2"
              strokeWidth="2"
            />
          ))}
        </>
      )}

      {/* Вертикальный маркер при наведении на линейный график */}
      {hovered && (
        <g className="chart-marker" pointerEvents="none" aria-hidden="true">
          <line
            x1={hoverX}
            x2={hoverX}
            y1={PADDING.top}
            y2={baseY}
            stroke="#7B2FF2"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.6"
          />
          <circle cx={hoverX} cy={hoverY} r="5" fill="#7B2FF2" stroke="#FFFFFF" strokeWidth="2" />
          <text x={hoverX} y={labelY} textAnchor={labelAnchor} className="chart-marker-value">
            {`${hovered.label} · ${formatAmount(hovered.total)} ₽`}
          </text>
        </g>
      )}

      <line
        x1={PADDING.left}
        x2={WIDTH - PADDING.right}
        y1={baseY}
        y2={baseY}
        stroke="#D9D9E0"
        strokeWidth="1.5"
      />

      {buckets.map((bucket, index) => {
        if (index % labelStep !== 0 && index !== buckets.length - 1) return null;

        return (
          <text
            key={`label-${bucket.key}`}
            x={xCenter(index)}
            y={baseY + 22}
            textAnchor="middle"
            className="chart-axis"
          >
            {bucket.label}
          </text>
        );
      })}
    </svg>
  );
}

export default SpendChart;
