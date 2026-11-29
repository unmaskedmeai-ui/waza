import React from 'react';

interface SourceFigureProps {
  spec: string;
  page?: number;
}

type FigureKind = 'angle' | 'triangle' | 'circle' | 'cuboid' | 'rectangle' | 'number-line' | 'chart' | 'generic';

function kindFor(spec: string): FigureKind {
  const text = spec.toLowerCase();
  if (/number line/.test(text)) return 'number-line';
  if (/circle|circumference|radius|diameter/.test(text)) return 'circle';
  if (/cuboid|rectangular prism|cube/.test(text)) return 'cuboid';
  if (/right.?angled triangle|triangle|hypotenuse/.test(text)) return 'triangle';
  if (/bar chart|pie chart|graph|plot the/.test(text)) return 'chart';
  if (/angle|straight line|transversal|parallel lines|supplementary/.test(text)) return 'angle';
  if (/rectangle|parallelogram|quadrilateral|polygon|square/.test(text)) return 'rectangle';
  return 'generic';
}

/**
 * This is deliberately labelled schematic: the original written specification is
 * kept alongside it and the preview never claims to reproduce textbook scale.
 */
export const SourceFigure: React.FC<SourceFigureProps> = ({ spec, page }) => {
  const kind = kindFor(spec);
  return (
    <figure className="my-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-blue-900">Textbook figure · schematic preview</span>
        {page ? <span className="text-[10px] font-mono text-blue-800">p. {page}</span> : null}
      </div>
      <div className="overflow-x-auto rounded-lg border border-blue-100 bg-white p-2">
        <svg viewBox="0 0 320 150" role="img" aria-label={`Schematic preview for: ${spec}`} className="mx-auto w-full max-w-md" xmlns="http://www.w3.org/2000/svg">
          <g fill="none" stroke="#1d4ed8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {kind === 'angle' && <>
              <path d="M45 118 H280" />
              <path d="M155 118 L235 30" />
              <path d="M155 118 L80 45" />
              <path d="M190 118 A35 35 0 0 0 179 94" stroke="#ea580c" />
              <circle cx="155" cy="118" r="3.5" fill="#1d4ed8" />
            </>}
            {kind === 'triangle' && <>
              <path d="M65 122 L250 122 L190 28 Z" />
              {/right.?angle|90°|90 degrees/i.test(spec) ? <path d="M228 122 L228 100 L250 100" stroke="#ea580c" /> : null}
              <circle cx="65" cy="122" r="3" fill="#1d4ed8" />
              <circle cx="250" cy="122" r="3" fill="#1d4ed8" />
              <circle cx="190" cy="28" r="3" fill="#1d4ed8" />
            </>}
            {kind === 'circle' && <>
              <circle cx="160" cy="76" r="48" />
              <path d="M112 76 H208" strokeDasharray="5 4" />
              <path d="M160 76 L195 42" stroke="#ea580c" />
              <circle cx="160" cy="76" r="3" fill="#1d4ed8" />
            </>}
            {kind === 'cuboid' && <>
              <path d="M60 55 L190 55 L250 30 L120 30 Z M60 55 V118 L190 118 V55 M190 118 L250 90 V30 M60 118 L120 90 L250 90 M120 30 V90" />
            </>}
            {kind === 'rectangle' && <>
              <path d="M70 36 H250 V116 H70 Z" />
              <path d="M70 36 L250 116" strokeDasharray="5 4" stroke="#ea580c" />
            </>}
            {kind === 'number-line' && <>
              <path d="M32 82 H287 M32 82 L44 75 M32 82 L44 89 M287 82 L275 75 M287 82 L275 89" />
              {[70,110,150,190,230,270].map((x) => <path key={x} d={`M${x} 72 V92`} />)}
            </>}
            {kind === 'chart' && <>
              <path d="M48 20 V122 H282" />
              <path d="M85 122 V78 H121 V122 M145 122 V48 H181 V122 M205 122 V64 H241 V122" fill="#93c5fd" />
            </>}
            {kind === 'generic' && <>
              <path d="M72 112 L115 35 L164 112 Z M164 112 L210 38 L258 112 Z" />
              <path d="M45 127 H276" strokeDasharray="4 5" stroke="#94a3b8" />
            </>}
          </g>
          <g fill="#1e3a8a" fontSize="10" fontWeight="600">
            {kind === 'angle' && <><text x="40" y="132">A</text><text x="282" y="132">B</text><text x="159" y="133">O</text><text x="239" y="26">C</text></>}
            {kind === 'triangle' && <><text x="50" y="137">A</text><text x="253" y="137">B</text><text x="192" y="21">C</text></>}
            {kind === 'circle' && <><text x="164" y="70">O</text><text x="210" y="42">r</text></>}
            {kind === 'number-line' && <><text x="68" y="108">1</text><text x="108" y="108">2</text><text x="148" y="108">3</text><text x="188" y="108">4</text><text x="228" y="108">5</text></>}
          </g>
        </svg>
      </div>
      <figcaption className="mt-2 space-y-1">
        <p className="text-[10px] font-bold text-blue-900">Source specification (kept verbatim)</p>
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{spec}</p>
        <p className="text-[10px] italic text-slate-500">The preview is illustrative, not to scale. Use the written specification for exact labels and measurements.</p>
      </figcaption>
    </figure>
  );
};

interface SourceTablesProps {
  tables?: string[];
}

export const SourceTables: React.FC<SourceTablesProps> = ({ tables = [] }) => {
  if (tables.length === 0) return null;
  return (
    <div className="my-3 space-y-3">
      {tables.map((table, tableIndex) => {
        const rows = table.split(/\r?\n/).map((line) => line.split('|').map((cell) => cell.trim()));
        const renderable = rows.length > 0 && rows.some((row) => row.length > 1);
        return (
          <div key={tableIndex} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {renderable ? (
              <table className="min-w-full border-collapse text-xs">
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className={rowIndex === 0 ? 'bg-slate-100 font-bold text-slate-900' : 'text-slate-700'}>
                      {row.map((cell, cellIndex) => {
                        const Cell = rowIndex === 0 ? 'th' : 'td';
                        return <Cell key={cellIndex} className="border border-slate-200 px-2.5 py-2 text-left">{cell}</Cell>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <pre className="whitespace-pre-wrap p-3 text-xs text-slate-700">{table}</pre>}
          </div>
        );
      })}
    </div>
  );
};
