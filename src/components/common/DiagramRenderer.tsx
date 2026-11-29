import React from 'react';
import { DiagramData } from '../../types/waza';

interface DiagramRendererProps {
  data?: DiagramData;
  className?: string;
}

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({ data, className = '' }) => {
  if (!data) return null;

  switch (data.type) {
    case 'number_line':
      return renderNumberLine(data);
    case 'fraction_bar':
      return renderFractionBar(data);
    case 'bar_chart':
      return renderBarChart(data);
    case 'pie_chart':
      return renderPieChart(data);
    case 'coordinate_grid':
      return renderCoordinateGrid(data);
    case 'angle':
      return renderAngle(data);
    case 'triangle':
      return renderTriangle(data);
    case 'table':
      return renderTable(data);
    case 'geometry_shape':
      return renderGeometryShape(data);
    case 'cuboid_3d':
      return renderCuboid3D(data);
    case 'probability_scale':
      return renderProbabilityScale(data);
    case 'circuit':
      return renderCircuit(data);
    default:
      return null;
  }
};

function renderNumberLine(data: DiagramData) {
  const min = data.min ?? -5;
  const max = data.max ?? 5;
  const step = data.step ?? 1;
  const highlights = data.highlight ?? [];

  const count = Math.floor((max - min) / step);
  const width = 640;
  const height = 110;
  const paddingX = 40;
  const lineY = 60;
  const usableWidth = width - 2 * paddingX;

  const ticks: { val: number; x: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const val = min + i * step;
    const x = paddingX + (i / count) * usableWidth;
    ticks.push({ val, x });
  }

  return (
    <div className="w-full overflow-x-auto py-2">
      <div className="min-w-[480px] bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
        {data.title && <div className="text-xs font-semibold text-slate-700 mb-2">{data.title}</div>}
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none" aria-label="Structured Number Line Diagram">
          <defs>
            <marker id="arrow-left" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 10 0 L 0 5 L 10 10 z" fill="#2563EB" />
            </marker>
            <marker id="arrow-right" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563EB" />
            </marker>
          </defs>

          {/* Main Axis Line */}
          <line
            x1={paddingX - 15}
            y1={lineY}
            x2={width - paddingX + 15}
            y2={lineY}
            stroke="#2563EB"
            strokeWidth="3"
            markerStart="url(#arrow-left)"
            markerEnd="url(#arrow-right)"
          />

          {/* Ticks and values */}
          {ticks.map((t) => {
            const isHighlighted = highlights.includes(t.val);
            const isZero = t.val === 0;
            return (
              <g key={t.val}>
                <line
                  x1={t.x}
                  y1={lineY - (isZero ? 14 : 9)}
                  x2={t.x}
                  y2={lineY + (isZero ? 14 : 9)}
                  stroke={isHighlighted ? '#DC2626' : isZero ? '#1E3A8A' : '#64748B'}
                  strokeWidth={isHighlighted || isZero ? 2.5 : 1.5}
                />
                <text
                  x={t.x}
                  y={lineY + 28}
                  textAnchor="middle"
                  className={`text-[13px] font-mono tabular-nums ${
                    isHighlighted ? 'fill-red-600 font-bold' : isZero ? 'fill-blue-900 font-bold' : 'fill-slate-600'
                  }`}
                >
                  {t.val > 0 && !isZero ? `+${t.val}` : t.val}
                </text>
                {isHighlighted && (
                  <circle cx={t.x} cy={lineY} r="6" fill="#DC2626" className="animate-pulse" />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function renderFractionBar(data: DiagramData) {
  const num1 = data.numerator ?? 3;
  const den1 = data.denominator ?? 4;
  const num2 = data.comparisonNumerator;
  const den2 = data.comparisonDenominator;

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm space-y-4">
      {data.title && <div className="text-xs font-semibold text-slate-700">{data.title}</div>}
      <div>
        <div className="flex justify-between items-center text-xs font-medium text-slate-600 mb-1.5">
          <span>Fraction: <span className="font-mono text-blue-700 font-bold">{num1}/{den1}</span> ({((num1 / den1) * 100).toFixed(0)}%)</span>
        </div>
        <div className="grid grid-cols-1 gap-1 border-2 border-slate-700 rounded-lg overflow-hidden h-10" style={{ gridTemplateColumns: `repeat(${den1}, 1fr)` }}>
          {Array.from({ length: den1 }).map((_, i) => (
            <div
              key={i}
              className={`h-full flex items-center justify-center border-r last:border-r-0 border-slate-700 text-xs font-mono font-medium ${
                i < num1 ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-400'
              }`}
            >
              1/{den1}
            </div>
          ))}
        </div>
      </div>

      {den2 && num2 !== undefined && (
        <div>
          <div className="flex justify-between items-center text-xs font-medium text-slate-600 mb-1.5">
            <span>Comparison: <span className="font-mono text-indigo-700 font-bold">{num2}/{den2}</span> ({((num2 / den2) * 100).toFixed(0)}%)</span>
          </div>
          <div className="grid grid-cols-1 gap-1 border-2 border-slate-700 rounded-lg overflow-hidden h-10" style={{ gridTemplateColumns: `repeat(${den2}, 1fr)` }}>
            {Array.from({ length: den2 }).map((_, i) => (
              <div
                key={i}
                className={`h-full flex items-center justify-center border-r last:border-r-0 border-slate-700 text-xs font-mono font-medium ${
                  i < num2 ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400'
                }`}
              >
                1/{den2}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function renderBarChart(data: DiagramData) {
  const categories = data.categories ?? ['Jan', 'Feb', 'Mar', 'Apr'];
  const values = data.values ?? [45, 78, 62, 90];
  const maxVal = Math.max(...values, 100);

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
      {data.title && <div className="text-xs font-semibold text-slate-700 mb-3">{data.title}</div>}
      <div className="h-44 flex items-end gap-3 pt-6 pb-2 px-2 border-b border-l border-slate-300">
        {categories.map((cat, i) => {
          const val = values[i] ?? 0;
          const heightPct = Math.round((val / maxVal) * 100);
          return (
            <div key={cat} className="flex-1 flex flex-col items-center gap-1 group">
              <span className="text-[11px] font-mono text-blue-800 font-semibold opacity-80 group-hover:opacity-100 transition-opacity">
                {val}{data.unit ? ` ${data.unit}` : ''}
              </span>
              <div
                className="w-full bg-gradient-to-t from-blue-700 to-blue-500 rounded-t-md transition-all duration-300 group-hover:brightness-110"
                style={{ height: `${heightPct}%` }}
              />
              <span className="text-[11px] text-slate-600 font-medium truncate max-w-full text-center mt-1">
                {cat}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderPieChart(data: DiagramData) {
  const categories = data.categories ?? ['Category A', 'Category B', 'Category C'];
  const values = data.values ?? [50, 30, 20];
  const total = values.reduce((a, b) => a + b, 0);

  const colors = ['#2563EB', '#0D9488', '#F59E0B', '#8B5CF6', '#EC4899'];
  let currentAngle = 0;

  const slices = values.map((val, i) => {
    const sliceAngle = (val / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle += sliceAngle;

    const x1 = 100 + 80 * Math.cos((Math.PI * (startAngle - 90)) / 180);
    const y1 = 100 + 80 * Math.sin((Math.PI * (startAngle - 90)) / 180);
    const x2 = 100 + 80 * Math.cos((Math.PI * (endAngle - 90)) / 180);
    const y2 = 100 + 80 * Math.sin((Math.PI * (endAngle - 90)) / 180);

    const largeArc = sliceAngle > 180 ? 1 : 0;
    const pathData = `M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return { pathData, color: colors[i % colors.length], label: categories[i], val, pct: ((val / total) * 100).toFixed(0) };
  });

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col sm:flex-row items-center gap-6">
      <div className="w-48 h-48 shrink-0">
        <svg viewBox="0 0 200 200" className="w-full h-full">
          {slices.map((s, i) => (
            <path key={i} d={s.pathData} fill={s.color} stroke="#ffffff" strokeWidth="2" className="hover:opacity-90 transition-opacity" />
          ))}
          <circle cx="100" cy="100" r="30" fill="#ffffff" />
        </svg>
      </div>
      <div className="flex-1 space-y-2">
        {data.title && <div className="text-xs font-semibold text-slate-700 mb-2">{data.title}</div>}
        {slices.map((s, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="text-slate-700 font-medium">{s.label}</span>
            </div>
            <span className="font-mono text-slate-500 font-semibold">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function renderCoordinateGrid(data: DiagramData) {
  const points = data.points ?? [
    { x: 2, y: 3, label: 'A (2, 3)' },
    { x: -3, y: 1, label: 'B (-3, 1)' },
    { x: 1, y: -2, label: 'C (1, -2)' },
  ];

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
      {data.title && <div className="text-xs font-semibold text-slate-700 mb-2">{data.title}</div>}
      <div className="w-full max-w-[400px] mx-auto aspect-square">
        <svg viewBox="-5.5 -5.5 11 11" className="w-full h-full select-none">
          {/* Grid lines */}
          {[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((g) => (
            <React.Fragment key={g}>
              <line x1={g} y1="-5" x2={g} y2="5" stroke="#E2E8F0" strokeWidth="0.04" />
              <line x1="-5" y1={g} x2="5" y2={g} stroke="#E2E8F0" strokeWidth="0.04" />
            </React.Fragment>
          ))}
          {/* Main X and Y Axes */}
          <line x1="-5.2" y1="0" x2="5.2" y2="0" stroke="#1E293B" strokeWidth="0.08" />
          <line x1="0" y1="-5.2" x2="0" y2="5.2" stroke="#1E293B" strokeWidth="0.08" />

          {/* Points */}
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={-p.y} r="0.22" fill="#2563EB" stroke="#ffffff" strokeWidth="0.06" />
              {p.label && (
                <text
                  x={p.x + 0.3}
                  y={-p.y - 0.25}
                  fontSize="0.5"
                  fill="#1E40AF"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {p.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function renderAngle(data: DiagramData) {
  const deg = data.angleDegrees ?? 125;
  const rad = (deg * Math.PI) / 180;
  const len = 90;
  const x2 = 140 + len * Math.cos(rad);
  const y2 = 120 - len * Math.sin(rad);

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col items-center">
      {data.title && <div className="text-xs font-semibold text-slate-700 self-start mb-2">{data.title}</div>}
      <div className="w-64 h-48">
        <svg viewBox="0 0 280 180" className="w-full h-full">
          {/* Base ray */}
          <line x1="140" y1="120" x2="250" y2="120" stroke="#1E293B" strokeWidth="3" markerEnd="url(#arrow-right)" />
          {/* Angled ray */}
          <line x1="140" y1="120" x2={x2} y2={y2} stroke="#2563EB" strokeWidth="3" />
          {/* Arc */}
          <path
            d={`M 175 120 A 35 35 0 0 0 ${140 + 35 * Math.cos(rad)} ${120 - 35 * Math.sin(rad)}`}
            fill="none"
            stroke="#DC2626"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          {/* Label */}
          <text x="180" y="105" fill="#DC2626" fontWeight="bold" fontSize="13" fontFamily="monospace">
            {deg}° {data.angleType ? `(${data.angleType})` : ''}
          </text>
          <circle cx="140" cy="120" r="4" fill="#1E293B" />
        </svg>
      </div>
    </div>
  );
}

function renderTriangle(data: DiagramData) {
  const isRight = data.isRightAngled ?? true;
  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col items-center">
      {data.title && <div className="text-xs font-semibold text-slate-700 self-start mb-2">{data.title}</div>}
      <div className="w-64 h-44">
        <svg viewBox="0 0 240 160" className="w-full h-full">
          <polygon points="50,130 190,130 50,30" fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2.5" />
          {isRight && (
            <rect x="50" y="115" width="15" height="15" fill="none" stroke="#1E293B" strokeWidth="1.5" />
          )}
          {/* Side labels */}
          <text x="120" y="148" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E293B">
            Base: {data.sides?.b ?? 8} cm
          </text>
          <text x="32" y="85" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E293B">
            {data.sides?.a ?? 6} cm
          </text>
          <text x="135" y="70" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#DC2626">
            Hypotenuse c = {data.sides?.c ?? 10} cm
          </text>
        </svg>
      </div>
    </div>
  );
}

function renderTable(data: DiagramData) {
  const headers = data.tableHeaders ?? ['Header 1', 'Header 2'];
  const rows = data.tableRows ?? [
    ['Data 1', 'Data 2'],
    ['Data 3', 'Data 4'],
  ];

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-blue-100 bg-white shadow-sm my-2">
      {data.title && <div className="text-xs font-semibold text-slate-700 p-3 pb-1">{data.title}</div>}
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-blue-50/70 border-b border-blue-100">
            {headers.map((h, i) => (
              <th key={i} className="py-2.5 px-3.5 font-semibold text-blue-900 border-r last:border-r-0 border-blue-100">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-blue-50">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-blue-50/30 transition-colors font-mono tabular-nums">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="py-2.5 px-3.5 text-slate-700 border-r last:border-r-0 border-blue-100">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderCircuit(data: DiagramData) {
  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col items-center">
      {data.title && <div className="text-xs font-semibold text-slate-700 self-start mb-2">{data.title}</div>}
      <div className="w-72 h-44">
        <svg viewBox="0 0 280 160" className="w-full h-full">
          {/* Wires */}
          <rect x="40" y="30" width="200" height="100" fill="none" stroke="#2563EB" strokeWidth="2.5" rx="8" />
          {/* Cell Battery at Top */}
          <rect x="120" y="24" width="40" height="12" fill="#fff" />
          <line x1="130" y1="20" x2="130" y2="40" stroke="#1E293B" strokeWidth="3" />
          <line x1="145" y1="26" x2="145" y2="34" stroke="#1E293B" strokeWidth="4" />
          <text x="125" y="16" fontSize="10" fill="#64748B" fontWeight="bold">+ Cell -</text>
          {/* Switch at bottom */}
          <rect x="115" y="124" width="50" height="12" fill="#fff" />
          <circle cx="125" cy="130" r="3" fill="#1E293B" />
          <circle cx="155" cy="130" r="3" fill="#1E293B" />
          <line x1="125" y1="130" x2="152" y2="120" stroke="#DC2626" strokeWidth="2.5" />
          <text x="128" y="152" fontSize="10" fill="#64748B">Switch (Open)</text>
          {/* Bulb on right */}
          <circle cx="240" cy="80" r="14" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
          <path d="M 235 75 L 245 85 M 245 75 L 235 85" stroke="#CA8A04" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}

function renderGeometryShape(data: DiagramData) {
  const shape = data.shapeType || 'rectangle';
  const width = data.width ?? 12;
  const height = data.height ?? 8;
  const radius = data.radius ?? 7;
  const unit = data.unit || 'cm';

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col items-center">
      {data.title && <div className="text-xs font-semibold text-slate-800 self-start mb-2">{data.title}</div>}
      <div className="w-full max-w-xs h-44 flex items-center justify-center">
        {shape === 'circle' ? (
          <svg viewBox="0 0 200 160" className="w-full h-full">
            <circle cx="100" cy="80" r="60" fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2.5" />
            <line x1="100" y1="80" x2="160" y2="80" stroke="#DC2626" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="100" cy="80" r="3.5" fill="#1E293B" />
            <text x="125" y="74" fontSize="12" fontWeight="bold" fill="#DC2626">r = {radius} {unit}</text>
            <text x="100" y="86" fontSize="10" fill="#64748B" textAnchor="middle">Center O</text>
            {data.formula && (
              <text x="100" y="152" fontSize="11" fontWeight="bold" fill="#1E3A8A" textAnchor="middle">{data.formula}</text>
            )}
          </svg>
        ) : shape === 'trapezium' ? (
          <svg viewBox="0 0 240 160" className="w-full h-full">
            <polygon points="60,35 180,35 220,125 20,125" fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2.5" />
            <line x1="60" y1="35" x2="60" y2="125" stroke="#DC2626" strokeWidth="1.5" strokeDasharray="3 2" />
            <rect x="60" y="115" width="10" height="10" fill="none" stroke="#DC2626" strokeWidth="1" />
            <text x="120" y="28" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E293B">a = {width * 0.6} {unit}</text>
            <text x="120" y="142" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E293B">b = {width} {unit}</text>
            <text x="75" y="80" fontSize="11" fontWeight="bold" fill="#DC2626">h = {height} {unit}</text>
            {data.formula && (
              <text x="120" y="156" fontSize="10" fontWeight="bold" fill="#1E3A8A" textAnchor="middle">{data.formula}</text>
            )}
          </svg>
        ) : shape === 'parallelogram' ? (
          <svg viewBox="0 0 240 160" className="w-full h-full">
            <polygon points="50,35 210,35 180,125 20,125" fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2.5" />
            <line x1="50" y1="35" x2="50" y2="125" stroke="#DC2626" strokeWidth="1.5" strokeDasharray="3 2" />
            <text x="130" y="28" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E293B">Base = {width} {unit}</text>
            <text x="100" y="142" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E293B">Base = {width} {unit}</text>
            <text x="65" y="80" fontSize="11" fontWeight="bold" fill="#DC2626">h = {height} {unit}</text>
            {data.formula && (
              <text x="120" y="156" fontSize="10" fontWeight="bold" fill="#1E3A8A" textAnchor="middle">{data.formula}</text>
            )}
          </svg>
        ) : (
          <svg viewBox="0 0 220 150" className="w-full h-full">
            <rect x="30" y="30" width="160" height="90" fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2.5" rx="4" />
            <text x="110" y="22" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E293B">Length = {width} {unit}</text>
            <text x="198" y="80" textAnchor="start" fontSize="12" fontWeight="bold" fill="#1E293B">w = {height} {unit}</text>
            {data.formula && (
              <text x="110" y="142" fontSize="11" fontWeight="bold" fill="#1E3A8A" textAnchor="middle">{data.formula}</text>
            )}
          </svg>
        )}
      </div>
    </div>
  );
}

function renderCuboid3D(data: DiagramData) {
  const l = data.length ?? 10;
  const w = data.width ?? 6;
  const h = data.height ?? 4;
  const unit = data.unit || 'cm';

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col items-center">
      {data.title && <div className="text-xs font-semibold text-slate-800 self-start mb-2">{data.title}</div>}
      <div className="w-72 h-44">
        <svg viewBox="0 0 260 160" className="w-full h-full">
          {/* Front Face */}
          <polygon points="40,60 160,60 160,130 40,130" fill="rgba(37,99,235,0.12)" stroke="#2563EB" strokeWidth="2" />
          {/* Top Face */}
          <polygon points="40,60 90,25 210,25 160,60" fill="rgba(37,99,235,0.2)" stroke="#2563EB" strokeWidth="2" />
          {/* Right Face */}
          <polygon points="160,60 210,25 210,95 160,130" fill="rgba(37,99,235,0.28)" stroke="#2563EB" strokeWidth="2" />
          {/* Dimension Labels */}
          <text x="100" y="145" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1E293B">Length = {l} {unit}</text>
          <text x="25" y="98" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1E293B">Height = {h} {unit}</text>
          <text x="195" y="55" fontSize="11" fontWeight="bold" fill="#DC2626">Width = {w} {unit}</text>
          {data.formula && (
            <text x="130" y="156" fontSize="11" fontWeight="bold" fill="#1E3A8A" textAnchor="middle">{data.formula}</text>
          )}
        </svg>
      </div>
    </div>
  );
}

function renderProbabilityScale(data: DiagramData) {
  const prob = data.probabilityValue ?? 0.5;
  const label = data.probabilityLabel || 'Even Chance';

  return (
    <div className="w-full bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex flex-col">
      {data.title && <div className="text-xs font-semibold text-slate-800 mb-2">{data.title}</div>}
      <div className="w-full py-3">
        <div className="relative w-full h-8 bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 rounded-full shadow-inner flex items-center px-2">
          {/* Marker pointer */}
          <div
            className="absolute -top-3 transform -translate-x-1/2 flex flex-col items-center transition-all duration-500"
            style={{ left: `${Math.min(Math.max(prob * 100, 4), 96)}%` }}
          >
            <div className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono font-bold text-[10px] shadow-md whitespace-nowrap">
              P = {prob} ({label})
            </div>
            <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-slate-900" />
          </div>
        </div>
        <div className="flex justify-between items-center text-[10px] font-bold text-slate-600 mt-2 px-1">
          <div className="text-left"><span className="block text-rose-600">0.0 (0%)</span>Impossible</div>
          <div className="text-center text-slate-400">Unlikely</div>
          <div className="text-center"><span className="block text-amber-600">0.5 (50%)</span>Even Chance</div>
          <div className="text-center text-slate-400">Likely</div>
          <div className="text-right"><span className="block text-emerald-600">1.0 (100%)</span>Certain</div>
        </div>
      </div>
    </div>
  );
}
