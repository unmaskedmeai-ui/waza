import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { visualModelManagerService } from '../../services/visualModelManagerService';

interface VisualModelManagerProps {
  conceptId: string;
  topicTitle: string;
  subStrandName?: string;
  className?: string;
}

/**
 * VisualModelManager Component:
 * - Uses VisualModelManagerService to reference SVG files in src/assets/visuals/ directly.
 * - Prevents cross-concept visual model leakage and ensures 1:1 unique rendering per concept.
 */
export const VisualModelManager: React.FC<VisualModelManagerProps> = ({
  conceptId,
  topicTitle,
  subStrandName,
  className = '',
}) => {
  const resolvedSvgPath = useMemo(() => {
    return visualModelManagerService.resolveSvgPath(conceptId);
  }, [conceptId]);

  return (
    <div key={`visual-model-${conceptId}`} className={`p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4 ${className}`}>
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs">
            <Sparkles className="w-3.5 h-3.5 fill-current" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
              Interactive Visual Model: {topicTitle}
            </h4>
            <p className="text-[10px] text-slate-500 font-mono truncate max-w-[280px]">
              Asset Path: {resolvedSvgPath}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 bg-amber-100 text-amber-950 font-mono font-bold text-[10px] rounded-lg">
          Asset Standardized
        </span>
      </div>

      {/* Render SVG Asset */}
      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center overflow-hidden">
        <img
          src={resolvedSvgPath}
          alt={topicTitle}
          className="w-full max-h-[220px] object-contain rounded-xl select-none"
        />
      </div>
    </div>
  );
};
