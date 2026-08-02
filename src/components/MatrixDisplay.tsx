import { cn } from "../lib/utils";
import { formatValue } from "../lib/mathUtils";

interface Props {
  matrix: number[][];
  pivot?: [number, number];
  highlightRows?: number[];
  type?: 'augmented' | 'standard';
  size?: 'sm' | 'md';
  isFractionMode?: boolean;
}

export default function MatrixDisplay({ matrix, pivot, highlightRows, type = 'augmented', size = 'md', isFractionMode = false }: Props) {
  const cellClass = size === 'sm' ? "w-10 h-8 text-[10px]" : "w-16 h-12 text-sm";
  const gapClass = size === 'sm' ? "gap-1.5" : "gap-3";
  const bracketWidth = size === 'sm' ? "w-2" : "w-3";
  const bracketOffset = size === 'sm' ? "-left-4" : "-left-6";
  const rightOffset = size === 'sm' ? "-right-4" : "-right-6";

  return (
    <div className={cn("relative inline-flex items-center group", size === 'md' ? "py-8" : "py-4")}>
      {/* Left Bracket */}
      <div className={cn("absolute top-0 bottom-0 border-l-2 border-t-2 border-b-2 border-slate-800 rounded-l-md", bracketWidth, bracketOffset)} />
      
      <div className={cn("flex flex-col", gapClass)}>
        {matrix.map((row, r) => (
          <div 
            key={r} 
            className={cn(
              "flex items-center transition-all duration-500",
              gapClass,
              highlightRows?.includes(r) ? "scale-[1.02]" : ""
            )}
          >
            {row.map((val, c) => (
              <div 
                key={c}
                className={cn(
                    "flex items-center justify-center font-mono border transition-all duration-300 rounded overflow-hidden p-1",
                    cellClass,
                    // Pivot Style
                    pivot?.[0] === r && pivot?.[1] === c ? "bg-blue-100 border-blue-500 text-blue-700 font-bold shadow-[0_0_0_2px_rgba(59,130,246,0.2)] z-10 scale-110" :
                    // Augmentation Bar handling
                    (type === 'augmented' && c === row.length - 1) ? "text-blue-600 font-bold border-slate-200 bg-white" : 
                    // Normal Cell
                    "bg-white border-slate-200 text-slate-700",
                    // Highlighted Row
                    highlightRows?.includes(r) && !(pivot?.[0] === r && pivot?.[1] === c) ? "border-amber-300 bg-amber-50" : ""
                )}
              >
                <div className="w-full text-center truncate">
                   {formatValue(val, isFractionMode)}
                </div>
                {/* Vertical Divider for augmented column */}
                {type === 'augmented' && c === row.length - 2 && (
                    <div className={cn("absolute bg-slate-300 pointer-events-none", size === 'sm' ? "right-12 h-8 w-px" : "right-[4.5rem] h-12 w-px")} />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Right Bracket */}
      <div className={cn("absolute top-0 bottom-0 border-r-2 border-t-2 border-b-2 border-slate-800 rounded-r-md", bracketWidth, rightOffset)} />
    </div>
  );
}
