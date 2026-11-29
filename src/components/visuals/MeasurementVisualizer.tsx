import React, { useState } from 'react';
import { visualModelManagerService } from '../../services/visualModelManagerService';

interface MeasurementVisualizerProps {
  conceptId: string;
  className?: string;
}

export const MeasurementVisualizer: React.FC<MeasurementVisualizerProps> = ({
  conceptId,
  className = '',
}) => {
  const svgPath = visualModelManagerService.resolveSvgPath(conceptId);
  const [measLen, setMeasLen] = useState<number>(12);
  const [measWidth, setMeasWidth] = useState<number>(7);

  // In a real implementation, we would render the SVG or use it as a reference for interactive elements
  // For now, we embed the SVG and add interactive controls.

  return (
    <div className={`p-5 rounded-2xl bg-teal-50/70 border border-teal-300 shadow-xs space-y-4 ${className}`}>
      <div className="flex items-center justify-between border-b border-teal-200 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
          <h4 className="text-xs font-black uppercase tracking-wider text-teal-950">
            Interactive Model: {conceptId.includes('perimeter') ? 'Perimeter' : 'Measurement'} Visualizer
          </h4>
        </div>
        <span className="text-[10px] font-mono font-bold bg-teal-200 text-teal-900 px-2 py-0.5 rounded-md">Unique Model</span>
      </div>
      
      {/* Visual Representation */}
      <div className="flex justify-center p-4">
        <img src={svgPath} alt="Measurement Visual" className="w-48 h-auto" />
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-bold text-slate-700 block mb-1">Length (m):</label>
          <input
            type="number"
            value={measLen}
            onChange={(e) => setMeasLen(Math.max(1, Number(e.target.value)))}
            className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
        <div>
          <label className="font-bold text-slate-700 block mb-1">Width (m):</label>
          <input
            type="number"
            value={measWidth}
            onChange={(e) => setMeasWidth(Math.max(1, Number(e.target.value)))}
            className="w-full p-2 bg-white border rounded-xl font-mono font-bold"
          />
        </div>
      </div>
      <div className="p-3 bg-white rounded-xl border border-teal-200 text-center font-mono font-bold text-sm text-teal-900">
        Perimeter P = 2({measLen} + {measWidth}) = <span className="text-emerald-700">{2 * (measLen + measWidth)} m</span>
      </div>
    </div>
  );
};
