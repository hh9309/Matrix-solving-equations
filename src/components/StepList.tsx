import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "../lib/utils";
import { Step } from "../lib/solvers";
import { formatTextWithFractions } from "../lib/mathUtils";

interface Props {
  steps: Step[];
  currentIndex: number;
  onSelectStep: (index: number) => void;
  isFractionMode?: boolean;
}

export default function StepList({ steps, currentIndex, onSelectStep, isFractionMode = false }: Props) {
  return (
    <div className="space-y-1">
      {steps.map((step, index) => (
        <button
          key={index}
          onClick={() => onSelectStep(index)}
          className={cn(
            "w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all group",
            currentIndex === index ? "bg-black text-white shadow-md shadow-black/10" : "hover:bg-gray-100"
          )}
        >
          <div className={cn(
            "mt-1 shrink-0",
            index < currentIndex ? "text-green-500" : 
            index === currentIndex ? "text-white" : "text-gray-300"
          )}>
            {index < currentIndex ? <CheckCircle2 size={16} /> : <Circle size={16} />}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-4 mb-0.5">
              <span className={cn(
                "text-[10px] font-bold uppercase tracking-wider",
                currentIndex === index ? "text-white/60" : "text-gray-400"
              )}>
                Step {index + 1}
              </span>
              {step.label && (
                <span className={cn(
                  "text-[9px] px-1.5 py-0.5 rounded border leading-none font-bold",
                  currentIndex === index ? "bg-white/10 border-white/20 text-white" : "bg-gray-100 border-gray-200 text-gray-500"
                )}>
                  {step.label}
                </span>
              )}
            </div>
            <p className={cn(
              "text-xs line-clamp-2 leading-relaxed",
              currentIndex === index ? "text-white" : "text-gray-600"
            )}>
              {formatTextWithFractions(step.description, isFractionMode)}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
