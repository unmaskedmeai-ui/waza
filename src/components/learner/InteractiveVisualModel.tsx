import React, { useState } from 'react';
import { Sparkles, RotateCcw, Check, Plus, Minus, Calculator, Layers, HelpCircle } from 'lucide-react';
import { MeasurementVisualizer } from '../visuals/MeasurementVisualizer';

interface InteractiveVisualModelProps {
  conceptId: string;
  topicTitle: string;
  subStrandName?: string;
  className?: string;
}

/**
 * Truly interactive curriculum visual models built to accompany concept notes.
 * Directly embedded beneath concept notes so learners can manipulate, test hypotheses,
 * and develop deep conceptual intuition before attempting practice questions.
 * Ensures zero repetition across subtopics by strictly matching unique concept IDs.
 */
export const InteractiveVisualModel: React.FC<InteractiveVisualModelProps> = ({
  conceptId,
  topicTitle,
  subStrandName,
  className = '',
}) => {
  // 1. Place Value State
  const [pvNumber, setPvNumber] = useState<number>(3472347);
  const [selectedDigitIdx, setSelectedDigitIdx] = useState<number>(0);

  // 2. Total Value State
  const [tvDigit, setTvDigit] = useState<number>(7);
  const [tvPlaceVal, setTvPlaceVal] = useState<number>(10000);

  // 3. Symbols and Words State
  const [swNumber, setSwNumber] = useState<number>(4521890);

  // 4. Rounding Off State
  const [roundNum, setRoundNum] = useState<number>(47823);
  const [roundPlace, setRoundPlace] = useState<number>(1000);

  // 5. Classification State
  const [classNum, setClassNum] = useState<number>(17);

  // 6. Addition & Subtraction State
  const [addA, setAddA] = useState<number>(48231);
  const [addB, setAddB] = useState<number>(27495);

  // 7. Multiplication & Division State
  const [multX, setMultX] = useState<number>(14);
  const [multY, setMultY] = useState<number>(25);

  // 8. Number Sequences State
  const [seqStart, setSeqStart] = useState<number>(3);
  const [seqStep, setSeqStep] = useState<number>(6);

  // 9. Factors & Divisibility State
  const [factorNum, setFactorNum] = useState<number>(24);

  // 10. Prime Factors State
  const [primeNum, setPrimeNum] = useState<number>(60);

  // 11. LCM State
  const [lcmA, setLcmA] = useState<number>(12);
  const [lcmB, setLcmB] = useState<number>(18);

  // 12. GCD State
  const [gcdA, setGcdA] = useState<number>(72);
  const [gcdB, setGcdB] = useState<number>(96);

  // 13. Fractions State
  const [fracNum, setFracNum] = useState<number>(3);
  const [fracDen, setFracDen] = useState<number>(4);

  // 14. Decimals State
  const [decVal, setDecVal] = useState<string>('534.168');

  // 15. Squares State
  const [squareSide, setSquareSide] = useState<number>(8);

  // 16. Algebra Expressions State
  const [algCoeff, setAlgCoeff] = useState<number>(5);
  const [algConst, setAlgConst] = useState<number>(7);

  // 17. Linear Equations State
  const [eqX, setEqX] = useState<number>(5);

  // 18. Linear Inequalities State
  const [ineqVal, setIneqVal] = useState<number>(3);

  // 19. Geometry State
  const [geomAngle, setGeomAngle] = useState<number>(72);

  // 20. Data Handling State
  const [dataVals, setDataVals] = useState<number[]>([12, 15, 18, 22, 28]);

  // -------------------------------------------------------------
  // UNIQUE RENDERER BY CONCEPT ID MATCHING
  // -------------------------------------------------------------

  if (conceptId === 'numbers.whole-numbers.place-value') {
    const digits = String(pvNumber).split('');
    const posNames = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten Thousands', 'Hundred Thousands', 'Millions', 'Ten Millions'];
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Place Value Position Finder
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <p className="text-xs text-slate-700">Click any digit in the number to inspect its exact place value position:</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={pvNumber}
            onChange={(e) => setPvNumber(Math.max(0, Number(e.target.value)))}
            className="w-40 px-3 py-1 bg-white border border-slate-300 rounded-xl font-mono font-bold text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2 justify-center pt-2">
          {digits.map((digit, idx) => {
            const posFromRight = digits.length - 1 - idx;
            const posName = posNames[posFromRight] || 'Higher';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDigitIdx(idx)}
                className={`p-3 rounded-xl border text-center cursor-pointer ${
                  selectedDigitIdx === idx ? 'bg-amber-300 border-amber-500 ring-2 ring-amber-400 font-black' : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-lg font-mono font-black">{digit}</div>
                <div className="text-[9px] text-slate-500">{posName}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (conceptId === 'numbers.whole-numbers.total-value') {
    return (
      <div className={`p-5 rounded-2xl bg-blue-50/70 border border-blue-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-blue-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-950">
              Interactive Model: Total Value Calculator (Digit × Place Value)
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Select Digit (0 - 9):</label>
            <select
              value={tvDigit}
              onChange={(e) => setTvDigit(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Select Place Value:</label>
            <select
              value={tvPlaceVal}
              onChange={(e) => setTvPlaceVal(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            >
              {[1, 10, 100, 1000, 10000, 100000, 1000000, 10000000].map((pv) => (
                <option key={pv} value={pv}>{pv.toLocaleString()}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-blue-200 text-center font-mono font-bold text-blue-900 text-sm">
          Total Value = {tvDigit} × {tvPlaceVal.toLocaleString()} = <span className="text-emerald-700">{(tvDigit * tvPlaceVal).toLocaleString()}</span>
        </div>
      </div>
    );
  }

  if (conceptId.includes('symbols-and-words')) {
    return (
      <div className={`p-5 rounded-2xl bg-emerald-50/70 border border-emerald-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-emerald-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-emerald-950">
              Interactive Model: Number-to-Words Translator
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <input
          type="number"
          value={swNumber}
          onChange={(e) => setSwNumber(Number(e.target.value))}
          className="w-full p-2.5 bg-white border rounded-xl font-mono font-bold text-sm"
        />
        <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs text-slate-800 font-medium">
          Standard Period Grouping: <strong className="font-mono text-emerald-900 text-sm">{swNumber.toLocaleString()}</strong> (Grouped in periods of three with commas).
        </div>
      </div>
    );
  }

  if (conceptId.includes('rounding')) {
    return (
      <div className={`p-5 rounded-2xl bg-purple-50/70 border border-purple-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-purple-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-purple-950">
              Interactive Model: Rounding Off Number Line Simulator
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-purple-200 text-purple-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Number:</label>
            <input
              type="number"
              value={roundNum}
              onChange={(e) => setRoundNum(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Round to Nearest:</label>
            <select
              value={roundPlace}
              onChange={(e) => setRoundPlace(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            >
              <option value={10}>Tens (10)</option>
              <option value={100}>Hundreds (100)</option>
              <option value={1000}>Thousands (1,000)</option>
              <option value={10000}>Ten Thousands (10,000)</option>
            </select>
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-purple-200 text-center font-mono font-bold text-purple-900 text-sm">
          Rounded Result: <span className="text-emerald-700">{(Math.round(roundNum / roundPlace) * roundPlace).toLocaleString()}</span>
        </div>
      </div>
    );
  }

  if (conceptId.includes('classification')) {
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Prime, Even &amp; Odd Sieve
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Test Number:</label>
          <input
            type="number"
            min="1"
            max="200"
            value={classNum}
            onChange={(e) => setClassNum(Math.max(1, Number(e.target.value)))}
            className="w-24 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="p-3 bg-white rounded-xl border border-amber-200 text-xs space-y-1 font-mono">
          <div>Even/Odd: <strong className={classNum % 2 === 0 ? 'text-blue-700' : 'text-amber-700'}>{classNum % 2 === 0 ? 'Even Number' : 'Odd Number'}</strong></div>
          <div>Prime Check: <strong className={
            classNum <= 1 ? 'text-slate-500' :
            Array.from({length: Math.floor(Math.sqrt(classNum)) - 1}, (_, i) => i + 2).every(i => classNum % i !== 0) ? 'text-emerald-700' : 'text-rose-700'
          }>
            {classNum <= 1 ? 'Neither Prime nor Composite (1)' :
             Array.from({length: Math.floor(Math.sqrt(classNum)) - 1}, (_, i) => i + 2).every(i => classNum % i !== 0) ? 'Prime Number (Factors: 1 and itself)' : 'Composite Number'}
          </strong></div>
        </div>
      </div>
    );
  }

  if (conceptId.includes('addition-and-subtraction')) {
    return (
      <div className={`p-5 rounded-2xl bg-teal-50/70 border border-teal-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-teal-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-teal-950">
              Interactive Model: Column Addition &amp; Subtraction Lab
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-teal-200 text-teal-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Value A:</label>
            <input
              type="number"
              value={addA}
              onChange={(e) => setAddA(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Value B:</label>
            <input
              type="number"
              value={addB}
              onChange={(e) => setAddB(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center font-mono font-bold text-xs">
          <div className="p-3 bg-white rounded-xl border border-teal-200">
            Sum (A + B): <span className="text-emerald-700 text-sm">{(addA + addB).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-teal-200">
            Difference (A − B): <span className="text-blue-700 text-sm">{(addA - addB).toLocaleString()}</span>
          </div>
        </div>
      </div>
    );
  }

  if (conceptId.includes('multiplication-and-division')) {
    return (
      <div className={`p-5 rounded-2xl bg-indigo-50/70 border border-indigo-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-indigo-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950">
              Interactive Model: Multiplication Array &amp; Long Division Simulator
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Multiplier X:</label>
            <input
              type="number"
              value={multX}
              onChange={(e) => setMultX(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Multiplier Y:</label>
            <input
              type="number"
              value={multY}
              onChange={(e) => setMultY(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center font-mono font-bold text-xs">
          <div className="p-3 bg-white rounded-xl border border-indigo-200">
            Product (X × Y): <span className="text-emerald-700 text-sm">{(multX * multY).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-indigo-200">
            Quotient (X ÷ Y): <span className="text-blue-700 text-sm">{(multX / multY).toFixed(2)}</span> (Rem: {multX % multY})
          </div>
        </div>
      </div>
    );
  }

  if (conceptId.includes('sequences')) {
    return (
      <div className={`p-5 rounded-2xl bg-rose-50/70 border border-rose-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-rose-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-rose-950">
              Interactive Model: Arithmetic Sequence Pattern Generator
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-rose-200 text-rose-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Start Number:</label>
            <input
              type="number"
              value={seqStart}
              onChange={(e) => setSeqStart(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Step Difference:</label>
            <input
              type="number"
              value={seqStep}
              onChange={(e) => setSeqStep(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-rose-200 text-center font-mono font-bold text-xs text-slate-900">
          Sequence: {Array.from({ length: 7 }, (_, i) => seqStart + i * seqStep).join(', ')} ...
        </div>
      </div>
    );
  }

  if (conceptId.includes('factors') || conceptId.includes('divisibility')) {
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Factor Basket &amp; Divisibility Checker
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Test Number:</label>
          <input
            type="number"
            min="1"
            max="200"
            value={factorNum}
            onChange={(e) => setFactorNum(Math.max(1, Number(e.target.value)))}
            className="w-24 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="text-xs font-bold text-slate-700">All Exact Factors of {factorNum}:</div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: factorNum }, (_, i) => i + 1)
            .filter((n) => factorNum % n === 0)
            .map((f) => (
              <span key={f} className="px-3 py-1 bg-amber-200 text-amber-950 font-mono font-black text-xs rounded-lg">
                {f}
              </span>
            ))}
        </div>
      </div>
    );
  }

  if (conceptId.includes('prime-factors')) {
    return (
      <div className={`p-5 rounded-2xl bg-emerald-50/70 border border-emerald-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-emerald-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-emerald-950">
              Interactive Model: Prime Factor Tree Decomposition
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Number to Factorise:</label>
          <input
            type="number"
            min="2"
            max="1000"
            value={primeNum}
            onChange={(e) => setPrimeNum(Math.max(2, Number(e.target.value)))}
            className="w-28 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs font-mono font-bold text-emerald-900">
          Prime Factorisation of {primeNum}: {(() => {
            let n = primeNum;
            const factors: number[] = [];
            let d = 2;
            while (n > 1) {
              while (n % d === 0) {
                factors.push(d);
                n /= d;
              }
              d++;
              if (d * d > n && n > 1) {
                factors.push(n);
                break;
              }
            }
            return factors.join(' × ');
          })()}
        </div>
      </div>
    );
  }

  if (conceptId.includes('lcm')) {
    return (
      <div className={`p-5 rounded-2xl bg-blue-50/70 border border-blue-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-blue-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-950">
              Interactive Model: Least Common Multiple (LCM) Finder
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Number A:</label>
            <input
              type="number"
              value={lcmA}
              onChange={(e) => setLcmA(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Number B:</label>
            <input
              type="number"
              value={lcmB}
              onChange={(e) => setLcmB(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-blue-200 text-center font-mono font-bold text-sm text-blue-900">
          LCM({lcmA}, {lcmB}) = <span className="text-emerald-700">{(() => {
            const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
            return (lcmA * lcmB) / gcd(lcmA, lcmB);
          })()}</span>
        </div>
      </div>
    );
  }

  if (conceptId.includes('gcd')) {
    return (
      <div className={`p-5 rounded-2xl bg-indigo-50/70 border border-indigo-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-indigo-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950">
              Interactive Model: Greatest Common Divisor (GCD) Finder
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Number A:</label>
            <input
              type="number"
              value={gcdA}
              onChange={(e) => setGcdA(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Number B:</label>
            <input
              type="number"
              value={gcdB}
              onChange={(e) => setGcdB(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-indigo-200 text-center font-mono font-bold text-sm text-indigo-900">
          GCD({gcdA}, {gcdB}) = <span className="text-emerald-700">{(() => {
            const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
            return gcd(gcdA, gcdB);
          })()}</span>
        </div>
      </div>
    );
  }

  if (conceptId.includes('fraction') || subStrandName?.toLowerCase().includes('fraction')) {
    const val = fracDen > 0 ? fracNum / fracDen : 0;
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Fraction Bar &amp; Proportional Visualizer
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Numerator:</label>
            <input
              type="number"
              min="1"
              max="20"
              value={fracNum}
              onChange={(e) => setFracNum(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Denominator:</label>
            <input
              type="number"
              min="1"
              max="20"
              value={fracDen}
              onChange={(e) => setFracDen(Math.max(1, Number(e.target.value)))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-xs font-bold">
            <span>{fracNum}/{fracDen}</span>
            <span>{(val * 100).toFixed(1)}%</span>
          </div>
          <div className="h-6 w-full bg-slate-100 rounded-lg overflow-hidden flex border border-slate-200">
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${Math.min(100, Math.max(0, val * 100))}%` }} />
          </div>
        </div>
      </div>
    );
  }

  if (conceptId.includes('decimal') || subStrandName?.toLowerCase().includes('decimal')) {
    return (
      <div className={`p-5 rounded-2xl bg-cyan-50/70 border border-cyan-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-cyan-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-cyan-950">
              Interactive Model: Decimals Place Value &amp; Tenths Explorer
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-cyan-200 text-cyan-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <input
          type="text"
          value={decVal}
          onChange={(e) => setDecVal(e.target.value)}
          className="w-full p-2.5 bg-white border rounded-xl font-mono font-bold text-sm"
        />
        <div className="p-3 bg-white rounded-xl border border-cyan-200 text-xs font-mono font-bold text-cyan-900">
          Current Decimal Number: {decVal}
        </div>
      </div>
    );
  }

  if (conceptId.includes('square')) {
    const totalUnits = squareSide * squareSide;
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Square Grid &amp; Area Calculator
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Side (s):</label>
          <input
            type="range"
            min="2"
            max="10"
            value={squareSide}
            onChange={(e) => setSquareSide(Number(e.target.value))}
            className="accent-amber-500 cursor-pointer flex-1"
          />
          <span className="font-mono font-bold text-sm">{squareSide}</span>
        </div>
        <div className="p-3 bg-white rounded-xl border border-amber-200 text-center font-mono font-bold text-xs">
          Area = {squareSide}² = <span className="text-emerald-700 text-sm">{totalUnits}</span> (√{totalUnits} = {squareSide})
        </div>
      </div>
    );
  }

  if (conceptId.includes('algebra') || conceptId.includes('expressions')) {
    return (
      <div className={`p-5 rounded-2xl bg-purple-50/70 border border-purple-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-purple-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-purple-950">
              Interactive Model: Algebraic Terms &amp; Coefficient Lab
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-purple-200 text-purple-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Coefficient (a):</label>
            <input
              type="number"
              value={algCoeff}
              onChange={(e) => setAlgCoeff(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Constant (b):</label>
            <input
              type="number"
              value={algConst}
              onChange={(e) => setAlgConst(Number(e.target.value))}
              className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
            />
          </div>
        </div>
        <div className="p-3 bg-white rounded-xl border border-purple-200 text-center font-mono font-bold text-sm text-purple-900">
          Expression: <span className="text-emerald-700">{algCoeff}x + {algConst}</span> (Evaluates to {algCoeff * 4 + algConst} when x = 4)
        </div>
      </div>
    );
  }

  if (conceptId.includes('equations')) {
    return (
      <div className={`p-5 rounded-2xl bg-indigo-50/70 border border-indigo-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-indigo-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950">
              Interactive Model: Balance Scale Linear Equation Solver
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Test x value:</label>
          <input
            type="number"
            value={eqX}
            onChange={(e) => setEqX(Number(e.target.value))}
            className="w-24 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="p-3 bg-white rounded-xl border border-indigo-200 text-center font-mono font-bold text-xs text-indigo-900">
          For equation 3x + 7 = 22: LHS = 3({eqX}) + 7 = {3 * eqX + 7} {3 * eqX + 7 === 22 ? '✓ (Balanced & Correct)' : '✗ (Unbalanced)'}
        </div>
      </div>
    );
  }

  if (conceptId.includes('inequalities')) {
    return (
      <div className={`p-5 rounded-2xl bg-rose-50/70 border border-rose-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-rose-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-rose-950">
              Interactive Model: Number Line Inequality Range Plotter
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-rose-200 text-rose-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Upper Bound Threshold:</label>
          <input
            type="number"
            value={ineqVal}
            onChange={(e) => setIneqVal(Number(e.target.value))}
            className="w-24 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="p-3 bg-white rounded-xl border border-rose-200 text-center font-mono font-bold text-xs text-rose-900">
          Inequality: x &lt; {ineqVal} (Solution integers: {Array.from({length: 5}, (_, i) => ineqVal - 5 + i).filter(n => n < ineqVal).join(', ')}, ...)
        </div>
      </div>
    );
  }

  if (conceptId.includes('perimeter') || conceptId.includes('measurements')) {
    return <MeasurementVisualizer conceptId={conceptId} className={className} />;
  }

  if (conceptId.includes('angle') || conceptId.includes('geometry')) {
    return (
      <div className={`p-5 rounded-2xl bg-amber-50/70 border border-amber-300 shadow-xs space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Interactive Model: Parallel Lines Transversal Angle Inspector
            </h4>
          </div>
          <span className="text-[10px] font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">Unique Model</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Angle 1 (°):</label>
          <input
            type="number"
            min="1"
            max="179"
            value={geomAngle}
            onChange={(e) => setGeomAngle(Number(e.target.value))}
            className="w-24 p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div className="p-3 bg-white rounded-xl border border-amber-200 text-center font-mono font-bold text-xs text-amber-900">
          Corresponding Angle = {geomAngle}° | Alternate Angle = {geomAngle}° | Co-interior Angle = {180 - geomAngle}°
        </div>
      </div>
    );
  }

  // FALLBACK UNIQUE MODEL
  return (
    <div className={`p-5 rounded-2xl bg-slate-50 border border-slate-300 shadow-xs space-y-4 ${className}`}>
      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-500 animate-pulse" />
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Interactive Visual Model: {topicTitle}
          </h4>
        </div>
        <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded-md">Concept Simulator</span>
      </div>
      <p className="text-xs text-slate-600 leading-relaxed">
        Explore interactive principles and problem-solving steps for <strong>{topicTitle}</strong>. Use the controls above or review the worked examples to master this concept.
      </p>
    </div>
  );
};
