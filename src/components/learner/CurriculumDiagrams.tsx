import React from 'react';

interface DiagramProps {
  type: string;
  data?: any;
  className?: string;
}

export const CurriculumDiagram: React.FC<DiagramProps> = ({ type, data, className = '' }) => {
  switch (type) {
    case 'place-value-chart-coffee':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl overflow-x-auto ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
            📊 Place Value Chart: Coffee Cooperative Deliveries (kg)
          </div>
          <table className="w-full text-center text-xs border-collapse min-w-[550px] bg-white rounded-xl overflow-hidden shadow-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-mono text-[10px] uppercase">
                <th className="p-2 border border-slate-700">Delivery Period</th>
                <th className="p-2 border border-slate-700">H-Millions (HM)</th>
                <th className="p-2 border border-slate-700">T-Millions (TM)</th>
                <th className="p-2 border border-slate-700">Millions (M)</th>
                <th className="p-2 border border-slate-700">H-Thousands (HT)</th>
                <th className="p-2 border border-slate-700">T-Thousands (TT)</th>
                <th className="p-2 border border-slate-700">Thousands (Th)</th>
                <th className="p-2 border border-slate-700">Hundreds (H)</th>
                <th className="p-2 border border-slate-700">Tens (T)</th>
                <th className="p-2 border border-slate-700">Ones (O)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono font-bold text-slate-800">
              <tr className="hover:bg-amber-50/50">
                <td className="p-2 text-left font-sans text-xs font-bold text-slate-700 bg-slate-50">1st Half (38,412,000 kg)</td>
                <td className="p-2 text-slate-300">-</td>
                <td className="p-2 text-amber-700 bg-amber-50">3</td>
                <td className="p-2 text-amber-700 bg-amber-50">8</td>
                <td className="p-2">4</td>
                <td className="p-2">1</td>
                <td className="p-2">2</td>
                <td className="p-2 text-slate-400">0</td>
                <td className="p-2 text-slate-400">0</td>
                <td className="p-2 text-slate-400">0</td>
              </tr>
              <tr className="hover:bg-amber-50/50">
                <td className="p-2 text-left font-sans text-xs font-bold text-slate-700 bg-slate-50">2nd Half (105,674,390 kg)</td>
                <td className="p-2 text-blue-700 bg-blue-50">1</td>
                <td className="p-2 text-slate-400">0</td>
                <td className="p-2 text-blue-700 bg-blue-50">5</td>
                <td className="p-2">6</td>
                <td className="p-2">7</td>
                <td className="p-2">4</td>
                <td className="p-2">3</td>
                <td className="p-2">9</td>
                <td className="p-2 text-slate-400">0</td>
              </tr>
            </tbody>
          </table>
        </div>
      );

    case 'decimals-place-value-table':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl overflow-x-auto ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
            📊 Place Value Chart for Decimals: 534.16814
          </div>
          <table className="w-full text-center text-xs border-collapse min-w-[500px] bg-white rounded-xl overflow-hidden shadow-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-mono text-[10px] uppercase">
                <th className="p-2 border border-slate-700">Hundreds (100)</th>
                <th className="p-2 border border-slate-700">Tens (10)</th>
                <th className="p-2 border border-slate-700">Ones (1)</th>
                <th className="p-2 border border-slate-700 bg-amber-500 text-slate-950 font-black">.</th>
                <th className="p-2 border border-slate-700">Tenths (1/10)</th>
                <th className="p-2 border border-slate-700">Hundredths (1/100)</th>
                <th className="p-2 border border-slate-700">Thousandths (1/1000)</th>
                <th className="p-2 border border-slate-700">Ten-thousandths (1/10000)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono font-bold text-slate-800 text-sm">
              <tr>
                <td className="p-2.5">5</td>
                <td className="p-2.5">3</td>
                <td className="p-2.5">4</td>
                <td className="p-2.5 bg-amber-100 font-black text-amber-900">.</td>
                <td className="p-2.5 text-blue-700 bg-blue-50">1</td>
                <td className="p-2.5 text-blue-700 bg-blue-50">6</td>
                <td className="p-2.5 text-blue-700 bg-blue-50">8</td>
                <td className="p-2.5 text-blue-700 bg-blue-50">1</td>
              </tr>
            </tbody>
          </table>
        </div>
      );

    case 'square-grid-8x8':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800">
            🟦 Square Grid: 8 units × 8 units = 64 square units (8² = 64)
          </div>
          <div className="inline-block p-2 bg-white rounded-xl border border-slate-300 shadow-xs">
            <div className="grid grid-cols-8 gap-1 w-48 h-48 sm:w-56 sm:h-56 mx-auto">
              {Array.from({ length: 64 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-amber-300 hover:bg-amber-400 border border-amber-400 rounded-sm flex items-center justify-center text-[8px] font-mono font-bold text-amber-900 transition-colors"
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono font-bold text-slate-600">
            Side = 8 units ➔ Area = 8 × 8 = 64 square units
          </div>
        </div>
      );

    case 'factor-tree-30':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800">
            🌳 Factor Tree: Prime Factorization of 30
          </div>
          <svg viewBox="0 0 300 160" className="w-full max-w-xs mx-auto">
            {/* Lines */}
            <line x1="150" y1="30" x2="90" y2="75" stroke="#64748b" strokeWidth="2.5" />
            <line x1="150" y1="30" x2="210" y2="75" stroke="#64748b" strokeWidth="2.5" />
            <line x1="210" y1="95" x2="175" y2="135" stroke="#64748b" strokeWidth="2.5" />
            <line x1="210" y1="95" x2="245" y2="135" stroke="#64748b" strokeWidth="2.5" />

            {/* Root: 30 */}
            <circle cx="150" cy="25" r="18" fill="#0f172a" />
            <text x="150" y="30" textAnchor="middle" fill="#ffffff" fontWeight="bold" fontSize="13" fontFamily="monospace">
              30
            </text>

            {/* Prime 2 */}
            <circle cx="90" cy="80" r="16" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <text x="90" y="85" textAnchor="middle" fill="#0f172a" fontWeight="bold" fontSize="13" fontFamily="monospace">
              2
            </text>

            {/* Composite 15 */}
            <circle cx="210" cy="80" r="16" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
            <text x="210" y="85" textAnchor="middle" fill="#1e293b" fontWeight="bold" fontSize="13" fontFamily="monospace">
              15
            </text>

            {/* Prime 3 */}
            <circle cx="175" cy="140" r="16" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <text x="175" y="145" textAnchor="middle" fill="#0f172a" fontWeight="bold" fontSize="13" fontFamily="monospace">
              3
            </text>

            {/* Prime 5 */}
            <circle cx="245" cy="140" r="16" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <text x="245" y="145" textAnchor="middle" fill="#0f172a" fontWeight="bold" fontSize="13" fontFamily="monospace">
              5
            </text>
          </svg>
          <div className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-200 inline-block">
            30 = 2 × 3 × 5
          </div>
        </div>
      );

    case 'crates-pattern-sequence':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800">
            📦 Orange Crates Decreasing Pattern
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-2">
            {[
              { label: 'Crate 1', val: 120, diff: '-21' },
              { label: 'Crate 2', val: 99, diff: '-19' },
              { label: 'Crate 3', val: 80, diff: '-17' },
              { label: 'Crate 4', val: 63, diff: '-15' },
              { label: 'Crate 5 (Next)', val: 48, diff: 'Ans: 48', highlight: true },
            ].map((c, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <div
                  className={`p-2.5 rounded-xl border text-center shadow-xs min-w-[70px] ${
                    c.highlight
                      ? 'bg-amber-300 border-amber-500 ring-2 ring-amber-400'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="text-[10px] text-slate-500 font-bold">{c.label}</div>
                  <div className="text-lg font-black font-mono text-slate-900">{c.val}</div>
                  <div className={`text-[9px] font-bold ${c.highlight ? 'text-amber-950 font-black' : 'text-rose-600'}`}>
                    {c.diff}
                  </div>
                </div>
                {i < 4 && <span className="text-slate-400 font-bold">➔</span>}
              </div>
            ))}
          </div>
          <div className="text-xs text-slate-600">
            Pattern rule: consecutive differences decrease by 2 each time (-21, -19, -17, -15). Therefore: 63 − 15 = <span className="font-bold text-slate-900">48</span>.
          </div>
        </div>
      );

    case 'fraction-bar-comparison':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            📏 Comparing Fractions: 2/3 vs 3/4 (Using Common Denominator 12)
          </div>
          <div className="space-y-3 max-w-md mx-auto font-mono text-xs">
            {/* 2/3 = 8/12 */}
            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>2/3 = 8/12</span>
                <span className="text-slate-500">66.7%</span>
              </div>
              <div className="h-6 w-full bg-slate-200 rounded-lg overflow-hidden flex border border-slate-300">
                <div className="h-full bg-blue-500 w-[66.7%]" />
                <div className="h-full bg-slate-200 w-[33.3%]" />
              </div>
            </div>

            {/* 3/4 = 9/12 */}
            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>3/4 = 9/12 (Greater)</span>
                <span className="text-amber-700 font-black">75.0%</span>
              </div>
              <div className="h-6 w-full bg-slate-200 rounded-lg overflow-hidden flex border border-slate-300">
                <div className="h-full bg-amber-400 w-[75%]" />
                <div className="h-full bg-slate-200 w-[25%]" />
              </div>
            </div>
          </div>
          <div className="text-xs text-center font-bold text-emerald-700 bg-emerald-50 py-1.5 rounded-lg border border-emerald-200">
            9/12 &gt; 8/12, so 3/4 is greater than 2/3.
          </div>
        </div>
      );

    case 'triangle-pqr-perimeter':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            📐 Triangle PQR with Algebraic Side Lengths
          </div>
          <div className="flex justify-center py-2">
            <svg width="280" height="190" viewBox="0 0 280 190" className="overflow-visible">
              {/* Triangle polygon */}
              <polygon
                points="140,25 35,165 245,165"
                fill="#fef3c7"
                stroke="#1e293b"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Vertices labels */}
              <text x="140" y="15" textAnchor="middle" className="font-mono font-bold text-sm fill-slate-900">P</text>
              <text x="20" y="175" textAnchor="middle" className="font-mono font-bold text-sm fill-slate-900">Q</text>
              <text x="260" y="175" textAnchor="middle" className="font-mono font-bold text-sm fill-slate-900">R</text>

              {/* Side lengths labels */}
              {/* PQ side: (2x + 1) cm */}
              <text
                x="70"
                y="95"
                textAnchor="middle"
                transform="rotate(-53, 70, 95)"
                className="font-mono font-bold text-xs fill-amber-900 bg-white"
              >
                PQ = (2x + 1) cm
              </text>

              {/* PR side: (3x - 4) cm */}
              <text
                x="210"
                y="95"
                textAnchor="middle"
                transform="rotate(53, 210, 95)"
                className="font-mono font-bold text-xs fill-amber-900"
              >
                PR = (3x - 4) cm
              </text>

              {/* QR base: (x + 7) cm */}
              <text
                x="140"
                y="185"
                textAnchor="middle"
                className="font-mono font-bold text-xs fill-blue-900"
              >
                QR = (x + 7) cm
              </text>
            </svg>
          </div>
          <div className="text-xs text-center font-bold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
            Perimeter = (2x + 1) + (3x − 4) + (x + 7) = <span className="text-emerald-700 font-mono font-black">6x + 4 cm</span>
          </div>
        </div>
      );

    case 'number-line-inequality-3':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            📍 Number Line Representation: x ≥ 3 (Inclusive Solid Circle)
          </div>
          <div className="flex justify-center py-3 overflow-x-auto">
            <svg width="340" height="75" viewBox="0 0 340 75" className="overflow-visible">
              {/* Number line axis */}
              <line x1="20" y1="45" x2="320" y2="45" stroke="#334155" strokeWidth="2.5" />
              {/* Arrows at ends */}
              <polygon points="15,45 25,40 25,50" fill="#334155" />
              <polygon points="325,45 315,40 315,50" fill="#334155" />

              {/* Ticks and numbers: -1, 0, 1, 2, 3, 4, 5, 6 */}
              {[
                { val: -1, x: 40 },
                { val: 0, x: 80 },
                { val: 1, x: 120 },
                { val: 2, x: 160 },
                { val: 3, x: 200 },
                { val: 4, x: 240 },
                { val: 5, x: 280 },
              ].map((tick) => (
                <g key={tick.val}>
                  <line x1={tick.x} y1="40" x2={tick.x} y2="50" stroke="#64748b" strokeWidth="2" />
                  <text x={tick.x} y="66" textAnchor="middle" className="font-mono text-xs fill-slate-700 font-bold">
                    {tick.val}
                  </text>
                </g>
              ))}

              {/* Ray for x >= 3 */}
              <line x1="200" y1="28" x2="315" y2="28" stroke="#16a34a" strokeWidth="3.5" />
              <polygon points="320,28 310,23 310,33" fill="#16a34a" />

              {/* Solid filled circle at x = 3 */}
              <circle cx="200" cy="28" r="6" fill="#16a34a" stroke="#14532d" strokeWidth="1.5" />
              <line x1="200" y1="34" x2="200" y2="45" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="2,2" />
            </svg>
          </div>
          <div className="text-xs text-center font-bold text-emerald-800 bg-emerald-50 py-1.5 rounded-lg border border-emerald-200">
            Solid circle at 3 indicates 3 is included in the solution set (x ∈ &#123;3, 4, 5, ...&#125;).
          </div>
        </div>
      );

    case 'number-line-inequality-less5':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            📍 Number Line Representation: x &lt; 5 (Strict Open Circle)
          </div>
          <div className="flex justify-center py-3 overflow-x-auto">
            <svg width="340" height="75" viewBox="0 0 340 75" className="overflow-visible">
              <line x1="20" y1="45" x2="320" y2="45" stroke="#334155" strokeWidth="2.5" />
              <polygon points="15,45 25,40 25,50" fill="#334155" />
              <polygon points="325,45 315,40 315,50" fill="#334155" />

              {[
                { val: 1, x: 50 },
                { val: 2, x: 95 },
                { val: 3, x: 140 },
                { val: 4, x: 185 },
                { val: 5, x: 230 },
                { val: 6, x: 275 },
              ].map((tick) => (
                <g key={tick.val}>
                  <line x1={tick.x} y1="40" x2={tick.x} y2="50" stroke="#64748b" strokeWidth="2" />
                  <text x={tick.x} y="66" textAnchor="middle" className="font-mono text-xs fill-slate-700 font-bold">
                    {tick.val}
                  </text>
                </g>
              ))}

              {/* Ray for x < 5 pointing left */}
              <line x1="230" y1="28" x2="25" y2="28" stroke="#dc2626" strokeWidth="3.5" />
              <polygon points="20,28 30,23 30,33" fill="#dc2626" />

              {/* Open circle at x = 5 */}
              <circle cx="230" cy="28" r="6" fill="#ffffff" stroke="#dc2626" strokeWidth="2.5" />
              <line x1="230" y1="34" x2="230" y2="45" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="2,2" />
            </svg>
          </div>
          <div className="text-xs text-center font-bold text-rose-800 bg-rose-50 py-1.5 rounded-lg border border-rose-200">
            Open circle at 5 indicates 5 is excluded from the solution set (strictly less than 5).
          </div>
        </div>
      );

    case 'cement-sand-ratio-diagram':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            🏗️ Construction Site Inequality: Cement (c) &amp; Sand (s) Constraints
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto font-mono text-xs">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-300 text-center">
              <div className="text-[10px] text-amber-800 font-bold uppercase">Constraint 1</div>
              <div className="text-base font-black text-slate-900 mt-1">c + s ≤ 50</div>
              <div className="text-[10px] text-slate-600 mt-0.5">Maximum lorry load</div>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-300 text-center">
              <div className="text-[10px] text-blue-800 font-bold uppercase">Constraint 2</div>
              <div className="text-base font-black text-slate-900 mt-1">s ≥ 2c</div>
              <div className="text-[10px] text-slate-600 mt-0.5">At least 2:1 sand-cement mix</div>
            </div>
          </div>
          <div className="text-xs text-center text-slate-600">
            Linear inequalities govern resource allocation and construction mixtures in Kenyan building codes.
          </div>
        </div>
      );

    case 'balance-scale-equation':
      return (
        <div className={`p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 ${className}`}>
          <div className="text-xs font-black uppercase tracking-wider text-slate-800 text-center">
            ⚖️ Balanced Scale Model: 3x + 7 = 22
          </div>
          <div className="flex justify-center py-2">
            <svg width="260" height="110" viewBox="0 0 260 110">
              {/* Fulcrum and base */}
              <polygon points="130,55 118,95 142,95" fill="#475569" />
              <rect x="95" y="95" width="70" height="8" rx="3" fill="#334155" />

              {/* Horizontal balance beam */}
              <line x1="30" y1="55" x2="230" y2="55" stroke="#1e293b" strokeWidth="4" />

              {/* Left pan strings and pan */}
              <line x1="60" y1="55" x2="40" y2="78" stroke="#64748b" strokeWidth="1.5" />
              <line x1="60" y1="55" x2="80" y2="78" stroke="#64748b" strokeWidth="1.5" />
              <path d="M 35 78 Q 60 88 85 78 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
              <text x="60" y="73" textAnchor="middle" className="font-mono font-bold text-xs fill-amber-900">
                3x + 7
              </text>

              {/* Right pan strings and pan */}
              <line x1="200" y1="55" x2="180" y2="78" stroke="#64748b" strokeWidth="1.5" />
              <line x1="200" y1="55" x2="220" y2="78" stroke="#64748b" strokeWidth="1.5" />
              <path d="M 175 78 Q 200 88 225 78 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
              <text x="200" y="73" textAnchor="middle" className="font-mono font-bold text-xs fill-blue-900">
                22
              </text>
            </svg>
          </div>
          <div className="text-xs text-center font-bold text-slate-700 bg-white p-2 rounded-xl border border-slate-200">
            Subtract 7 from both pans: 3x = 15 ➔ Divide both pans by 3: <span className="text-emerald-700 font-mono font-black">x = 5</span>
          </div>
        </div>
      );

    default:
      return null;
  }
};
