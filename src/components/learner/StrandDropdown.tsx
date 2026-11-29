import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Check,
  Layers,
  Calculator,
  Binary,
  Ruler,
  Compass,
  BarChart3,
} from 'lucide-react';
import { CBC_MATHEMATICS_CURRICULUM } from '../../data/cbcMathematicsCurriculum';

interface StrandDropdownProps {
  currentStrandName: string;
  onSelectStrand: (strandId: string) => void;
  variant?: 'pill' | 'heading' | 'compact';
  className?: string;
}

const STRAND_ICONS: Record<string, React.ElementType> = {
  numbers: Calculator,
  algebra: Binary,
  measurements: Ruler,
  geometry: Compass,
  data_handling: BarChart3,
};

export const StrandDropdown: React.FC<StrandDropdownProps> = ({
  currentStrandName,
  onSelectStrand,
  variant = 'pill',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (strandId: string) => {
    onSelectStrand(strandId);
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      {/* TRIGGER BUTTON */}
      {variant === 'pill' && (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer group active:scale-98"
          title="Click to select another curriculum strand"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate max-w-[170px] sm:max-w-none">{currentStrandName}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-amber-300 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {variant === 'heading' && (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="text-sm font-black text-slate-900 flex items-center gap-1.5 hover:text-amber-700 transition-colors cursor-pointer group active:scale-98"
          title="Click to select another curriculum strand"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Layers className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="underline decoration-amber-400 decoration-2 underline-offset-3">
            {currentStrandName}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 group-hover:text-amber-600 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {variant === 'compact' && (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-slate-900 font-bold text-[11px] rounded-lg border border-amber-300 transition-colors cursor-pointer"
          title="Click to select another curriculum strand"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <span className="truncate">{currentStrandName}</span>
          <ChevronDown
            className={`w-3 h-3 text-slate-700 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {/* DROPDOWN MENU POPOVER */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2.5 space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-2 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
              Grade 7 CBC Strands
            </span>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
              5 Strands
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto no-scrollbar space-y-1 pt-1">
            {CBC_MATHEMATICS_CURRICULUM.map((strand) => {
              const isSelected =
                strand.name.toLowerCase() === currentStrandName.toLowerCase() ||
                strand.name.toLowerCase().includes(currentStrandName.toLowerCase()) ||
                currentStrandName.toLowerCase().includes(strand.name.toLowerCase());
              const Icon = STRAND_ICONS[strand.id] || Layers;
              const totalTopics = strand.subStrands.reduce(
                (acc, sub) => acc + sub.topics.length,
                0
              );

              return (
                <button
                  key={strand.id}
                  type="button"
                  onClick={() => handleSelect(strand.id)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-100 text-slate-950 font-black border border-amber-300 shadow-xs ring-1 ring-amber-400/30'
                      : 'hover:bg-slate-100 text-slate-700 font-bold border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isSelected
                          ? 'bg-amber-300 text-slate-950'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="truncate text-xs font-black">{strand.name}</div>
                      <div className="text-[10px] text-slate-500 font-normal truncate">
                        {strand.subStrands.length} Sub-strands · {totalTopics} Topics
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-slate-950 text-white flex items-center justify-center shrink-0 ml-2">
                      <Check className="w-3 h-3 text-amber-400" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
