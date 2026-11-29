import React, { useState } from 'react';
import { Printer, Check, FileDown } from 'lucide-react';

export interface PrintReportProps {
  onClick?: () => void;
  label?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  directPrint?: boolean;
  showIconOnlyOnMobile?: boolean;
}

export const PrintReport: React.FC<PrintReportProps> = ({
  onClick,
  label = 'Print Assessment Report',
  variant = 'primary',
  size = 'md',
  className = '',
  directPrint = false,
  showIconOnlyOnMobile = false,
}) => {
  const [isPrinting, setIsPrinting] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    if (onClick) {
      onClick();
    } else if (directPrint) {
      setIsPrinting(true);
      setTimeout(() => {
        window.print();
        setIsPrinting(false);
      }, 150);
    } else {
      window.print();
    }
  };

  const baseStyles =
    'inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 active:scale-95 cursor-pointer rounded-2xl select-none';

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-xs sm:text-sm',
    lg: 'px-6 py-3 text-sm sm:text-base',
  };

  const variantStyles = {
    primary:
      'bg-[#175CD3] hover:bg-[#1553C0] text-white shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30',
    secondary:
      'bg-blue-50 hover:bg-blue-100 text-[#175CD3] border border-blue-200 shadow-xs',
    outline:
      'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-xs hover:border-slate-300',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-700',
    glass:
      'bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 shadow-xs',
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Print Official CBC Assessment Report (Ctrl+P / ⌘P)"
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className} print:hidden`}
    >
      {isPrinting ? (
        <Check className="w-4 h-4 text-emerald-300 animate-bounce" />
      ) : (
        <Printer className="w-4 h-4 shrink-0" />
      )}
      <span className={showIconOnlyOnMobile ? 'hidden sm:inline' : ''}>{label}</span>
    </button>
  );
};

export const PrintReportButton = PrintReport;
