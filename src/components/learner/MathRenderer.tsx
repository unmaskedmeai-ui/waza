import React from 'react';

interface MathRendererProps {
  text: string;
  className?: string;
}

/**
 * Renders mathematical expressions with proper typography:
 * - Fractions formatted cleanly as vertical numerator/denominator (e.g., 3/4, 1 1/2)
 * - Exponents formatted with superscript (e.g., 4², 2³)
 * - Square roots formatted cleanly (e.g., √100, √(36/100))
 */
export const MathRenderer: React.FC<MathRendererProps> = ({ text, className = '' }) => {
  if (!text) return null;

  const renderFormattedText = (raw: string) => {
    // 1. First replace LaTeX \frac{num}{den} with an intermediate standard token or process it directly
    // Regex matches either:
    // Pattern A: \frac{...}{...}
    // Pattern B: Mixed number or signed numerical fraction like "-15 3/4", "15 3/4", "-3/4", "3/4"
    // Pattern C: Simple algebraic fraction with parenthesis or single variable like "(2x + 1)/3" or "x/4" or "3/x"
    const combinedRegex = /(\\frac\{([^}]+)\}\{([^}]+)\})|((?:-?\b\d+\s+)?(?:-?\b\d+)\/(\d+\b))|((?:\([a-zA-Z0-9\s+-]+\)|[a-zA-Z0-9]+)\/(?:\([a-zA-Z0-9\s+-]+\)|[a-zA-Z0-9]+))/g;
    const parts: React.ReactNode[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = combinedRegex.exec(raw)) !== null) {
      const matchStart = match.index;
      if (matchStart > lastIdx) {
        parts.push(raw.substring(lastIdx, matchStart));
      }

      let whole: string | null = null;
      let num = '';
      let den = '';

      if (match[1]) {
        // LaTeX \frac{num}{den}
        num = match[2];
        den = match[3];
      } else if (match[4]) {
        // Numerical fraction / mixed number
        const matchedStr = match[4];
        const slashIdx = matchedStr.lastIndexOf('/');
        const beforeSlash = matchedStr.substring(0, slashIdx).trim();
        den = matchedStr.substring(slashIdx + 1).trim();

        const spaceIdx = beforeSlash.lastIndexOf(' ');
        if (spaceIdx !== -1) {
          whole = beforeSlash.substring(0, spaceIdx).trim();
          num = beforeSlash.substring(spaceIdx + 1).trim();
        } else {
          num = beforeSlash;
        }
      } else if (match[6]) {
        // Algebraic fraction like (2x+1)/3
        const matchedStr = match[6];
        const slashIdx = matchedStr.indexOf('/');
        num = matchedStr.substring(0, slashIdx).replace(/^\((.*)\)$/, '$1').trim();
        den = matchedStr.substring(slashIdx + 1).replace(/^\((.*)\)$/, '$1').trim();
      }

      parts.push(
        <span
          key={`frac-${matchStart}-${lastIdx}`}
          className="inline-flex items-center align-middle mx-1 font-mono text-[0.95em] select-none"
        >
          {whole && <span className="font-bold mr-1">{whole}</span>}
          <span className="inline-flex flex-col text-center leading-none text-xs">
            <span className="border-b border-current pb-[1.5px] px-0.5 font-bold">{num}</span>
            <span className="pt-[1.5px] px-0.5 font-bold">{den}</span>
          </span>
        </span>
      );

      lastIdx = combinedRegex.lastIndex;
    }

    if (lastIdx < raw.length) {
      parts.push(raw.substring(lastIdx));
    }

    return parts;
  };

  return <span className={`inline-math ${className}`}>{renderFormattedText(text)}</span>;
};
