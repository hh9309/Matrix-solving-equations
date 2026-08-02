import { useMemo, useState } from "react";
import { Layers, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatValue } from "../lib/mathUtils";
import { cn } from "../lib/utils";

interface Props {
  matrixA: number[][];
  matrixB: number[];
  solution?: number[];
  type?: 'unique' | 'infinite' | 'none';
  isFractionMode?: boolean;
}

export default function Visualizer({ matrixA, matrixB, solution, type, isFractionMode = false }: Props) {
  const n = matrixA.length;
  const m = matrixA[0]?.length || 0;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const lines = useMemo(() => {
    if (m !== 2) return []; // Only support 2D lines for now (Ax + By = C)
    
    return matrixA.map((row, i) => {
        const a = row[0];
        const b = row[1];
        const c = matrixB[i];
        
        return { a, b, c, id: i };
    });
  }, [matrixA, matrixB, m]);

  // Viewport setup
  const size = 300;
  const center = size / 2;
  const scale = 20; // 20 pixels per 1 unit

  const renderLine = (a: number, b: number, c: number, color: string, id: number) => {
      const isHovered = hoveredIdx === id;
      
      if (Math.abs(b) > 0.0001) {
          const getY = (x: number) => (c - a * x) / b;
          
          const x1 = -15; // Extend further
          const y1 = getY(x1);
          const x2 = 15;
          const y2 = getY(x2);
          
          const x1p = center + x1 * scale;
          const y1p = center - y1 * scale;
          const x2p = center + x2 * scale;
          const y2p = center - y2 * scale;

          return (
            <g 
                key={`line-group-${id}`} 
                onMouseEnter={() => setHoveredIdx(id)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
            >
                {/* Hit area line (invisible but wide) */}
                <line 
                    x1={x1p} y1={y1p} x2={x2p} y2={y2p} 
                    stroke="transparent" 
                    strokeWidth={15} 
                />
                <line 
                    x1={x1p} y1={y1p} x2={x2p} y2={y2p} 
                    stroke={color} 
                    strokeWidth={isHovered ? 3.5 : 2}
                    className="transition-all duration-300 ease-in-out"
                    strokeDasharray={isHovered ? "0" : (id === 0 ? "0" : "4 2")}
                    style={{ filter: isHovered ? `drop-shadow(0 0 4px ${color}80)` : 'none' }}
                />
            </g>
          );
      } else if (Math.abs(a) > 0.0001) {
          const x = c / a;
          const xp = center + x * scale;
          return (
             <g 
                key={`vline-group-${id}`}
                onMouseEnter={() => setHoveredIdx(id)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
             >
                <line x1={xp} y1={0} x2={xp} y2={size} stroke="transparent" strokeWidth={15} />
                <line 
                    x1={xp} y1={0} x2={xp} y2={size} 
                    stroke={color} 
                    strokeWidth={isHovered ? 3.5 : 2}
                    className="transition-all duration-300 ease-in-out"
                    strokeDasharray={isHovered ? "0" : (id === 0 ? "0" : "4 2")}
                    style={{ filter: isHovered ? `drop-shadow(0 0 4px ${color}80)` : 'none' }}
                />
            </g>
          );
      }
      return null;
  };

  const getEquationText = (a: number, b: number, c: number) => {
    const aStr = a === 1 ? "x" : a === -1 ? "-x" : a === 0 ? "" : `${formatValue(a, isFractionMode)}x`;
    const bStr = b === 1 ? " + y" : b === -1 ? " - y" : b === 0 ? "" : `${b > 0 && a !== 0 ? " + " : ""}${formatValue(b, isFractionMode)}y`;
    return `${aStr}${bStr} = ${formatValue(c, isFractionMode)}`;
  };

  const colors = ["#3B82F6", "#10B981", "#F43F5E", "#F59E0B", "#8B5CF6"];

  const getGeometricStatus = () => {
    if (type === 'unique') {
      return {
        text: "方程组有唯一解：直线束交于一点。",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        border: "border-emerald-100"
      };
    }
    if (type === 'none') {
      return {
        text: "方程组无解：存在相互平行的直线。",
        color: "text-red-600",
        bg: "bg-red-50",
        border: "border-red-100"
      };
    }
    if (type === 'infinite') {
      return {
        text: "方程组有无穷多解：直线重合或交集不唯一。",
        color: "text-amber-600",
        bg: "bg-amber-50",
        border: "border-amber-100"
      };
    }
    return {
      text: "几何拓扑分析中...",
      color: "text-slate-500",
      bg: "bg-slate-50",
      border: "border-slate-100"
    };
  };

  const render3D = () => {
    const project = (x: number, y: number, z: number) => {
      const scale3d = 22; // Further increased scale for maximum visibility
      const px = center + (x - 0.7 * z) * scale3d;
      const py = center - (y - 0.5 * z) * scale3d;
      return { x: px, y: py };
    };

    const L = 6;
    const edges = [
      [[-L, -L, -L], [L, -L, -L]], [[L, -L, -L], [L, L, -L]], [[L, L, -L], [-L, L, -L]], [[-L, L, -L], [-L, -L, -L]],
      [[-L, -L, L], [L, -L, L]], [[L, -L, L], [L, L, L]], [[L, L, L], [-L, L, L]], [[-L, L, L], [-L, -L, L]],
      [[-L, -L, -L], [-L, -L, L]], [[L, -L, -L], [L, -L, L]], [[L, L, -L], [L, L, L]], [[-L, L, -L], [-L, L, L]]
    ];

    const getPlanePolygon = (coeffs: number[], d: number) => {
      const [a, b, c] = coeffs;
      const vertices: {x: number, y: number, z: number}[] = [];
      edges.forEach(([p1, p2]) => {
        const [x1, y1, z1] = p1;
        const [x2, y2, z2] = p2;
        const denom = a * (x2 - x1) + b * (y2 - y1) + c * (z2 - z1);
        if (Math.abs(denom) > 1e-6) {
          const t = (d - (a * x1 + b * y1 + c * z1)) / denom;
          if (t >= 0 && t <= 1) {
            vertices.push({ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), z: z1 + t * (z2 - z1) });
          }
        }
      });
      if (vertices.length < 3) return null;
      const centroid = vertices.reduce((acc, v) => ({ x: acc.x + v.x, y: acc.y + v.y, z: acc.z + v.z }), { x: 0, y: 0, z: 0 });
      centroid.x /= vertices.length; centroid.y /= vertices.length; centroid.z /= vertices.length;
      let v1 = { x: vertices[0].x - centroid.x, y: vertices[0].y - centroid.y, z: vertices[0].z - centroid.z };
      const magV1 = Math.sqrt(v1.x**2 + v1.y**2 + v1.z**2);
      v1 = { x: v1.x / magV1, y: v1.y / magV1, z: v1.z / magV1 };
      const normal = { x: a, y: b, z: c };
      const v2 = {
        x: normal.y * v1.z - normal.z * v1.y,
        y: normal.z * v1.x - normal.x * v1.z,
        z: normal.x * v1.y - normal.y * v1.x
      };
      const sorted = vertices.sort((pA, pB) => {
        const dA = { x: pA.x - centroid.x, y: pA.y - centroid.y, z: pA.z - centroid.z };
        const dB = { x: pB.x - centroid.x, y: pB.y - centroid.y, z: pB.z - centroid.z };
        return Math.atan2(dA.x * v2.x + dA.y * v2.y + dA.z * v2.z, dA.x * v1.x + dA.y * v1.y + dA.z * v1.z) - 
               Math.atan2(dB.x * v2.x + dB.y * v2.y + dB.z * v2.z, dB.x * v1.x + dB.y * v1.y + dB.z * v1.z);
      });
      return sorted.map(v => project(v.x, v.y, v.z));
    };

    const solPoint = type === 'unique' && solution && solution.length === 3 ? project(solution[0], solution[1], solution[2]) : null;

    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-0">
        <div className="absolute top-0 right-0 flex flex-col gap-1 z-10 scale-90 origin-top-right">
            {matrixA.map((_, idx) => (
                <div key={idx} className="flex items-center gap-1.5 bg-white/95 px-2 py-0.5 rounded shadow-sm border border-slate-100 mb-0.5">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                    <span className="text-[8px] text-slate-500 font-bold font-mono">Plane {idx + 1}</span>
                </div>
            ))}
        </div>
        
        <svg width="100%" height="98%" viewBox={`0 0 ${size} ${size}`} className="overflow-visible max-w-full">
          <g opacity="0.05">
             {[-L, -L/2, 0, L/2, L].map(v => (
               <line key={`gx-${v}`} {...project(-L, v, 0)} {...project(L, v, 0)} stroke="#94A3B8" strokeWidth="0.5" />
             ))}
             {[-L, -L/2, 0, L/2, L].map(v => (
               <line key={`gy-${v}`} {...project(v, -L, 0)} {...project(v, L, 0)} stroke="#94A3B8" strokeWidth="0.5" />
             ))}
          </g>
          {solPoint && solution && (
            <g opacity="0.3">
               <line {...project(solution[0], solution[1], solution[2])} {...project(solution[0], 0, 0)} stroke="#3B82F6" strokeWidth="1" strokeDasharray="1 1" />
               <line {...project(solution[0], solution[1], solution[2])} {...project(0, solution[1], 0)} stroke="#10B981" strokeWidth="1" strokeDasharray="1 1" />
               <line {...project(solution[0], solution[1], solution[2])} {...project(0, 0, solution[2])} stroke="#F43F5E" strokeWidth="1" strokeDasharray="1 1" />
            </g>
          )}
          <g>
            <line {...project(-L-0.5, 0, 0)} {...project(L+0.5, 0, 0)} stroke="#94A3B8" strokeWidth={1} />
            <text {...project(L+1, 0, 0)} fontSize="10" fill="#64748B" fontWeight="bold" textAnchor="start" dominantBaseline="middle" className="font-mono italic">x₁</text>
            <line {...project(0, -L-0.5, 0)} {...project(0, L+0.5, 0)} stroke="#94A3B8" strokeWidth={1} />
            <text {...project(0, L+1, 0)} fontSize="10" fill="#64748B" fontWeight="bold" textAnchor="middle" dominantBaseline="auto" className="font-mono italic">x₂</text>
            <line {...project(0, 0, -L-0.5)} {...project(0, 0, L+0.5)} stroke="#94A3B8" strokeWidth={1} />
            <text {...project(0, 0, L+1.2)} fontSize="10" fill="#64748B" fontWeight="bold" textAnchor="end" dominantBaseline="hanging" className="font-mono italic">x₃</text>
          </g>
          {matrixA.map((row, idx) => {
            const poly = getPlanePolygon(row, matrixB[idx]);
            if (!poly) return null;
            return (
              <polygon 
                key={`p-${idx}`} 
                points={poly.map(p => `${p.x},${p.y}`).join(" ")} 
                fill={colors[idx % colors.length]} 
                fillOpacity={0.08} 
                stroke={colors[idx % colors.length]} 
                strokeWidth={0.5} 
                className="transition-all duration-700 ease-in-out"
              />
            );
          })}
          {solPoint && (
            <g>
              <circle cx={solPoint.x} cy={solPoint.y} r={4} fill="white" stroke="#2563EB" strokeWidth={1.5} className="animate-pulse" />
              <circle cx={solPoint.x} cy={solPoint.y} r={1.5} fill="#2563EB" />
              <g transform={`translate(${solPoint.x + 6}, ${solPoint.y - 6})`}>
                 <rect x="0" y="-12" width="70" height="14" rx="2" fill="#2563EB" />
                 <text x="35" y="-2" textAnchor="middle" fontSize="7" fontWeight="bold" fill="white" className="font-mono">
                   [{formatValue(solution![0], isFractionMode)}, {formatValue(solution![1], isFractionMode)}, {formatValue(solution![2], isFractionMode)}]
                 </text>
                 <path d="M 0 0 L 3 -3 L 0 -6 Z" fill="#2563EB" transform="translate(-2, 2) rotate(45)" />
              </g>
            </g>
          )}
        </svg>
        <div className={cn(
          "absolute bottom-2 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full border shadow-sm z-10 transition-all duration-500 flex items-center gap-2",
          status.bg, status.border
        )}>
           <Info size={10} className={status.color} />
           <p className={cn("text-[9px] font-bold tracking-tight whitespace-nowrap", status.color)}>
              {type === 'unique' ? "三维空间唯一解：平面群交于一点" : status.text.replace(/直线/g, "平面")}
           </p>
        </div>
      </div>
    );
  };

  const status = getGeometricStatus();

  return (
    <div className="flex flex-col items-center justify-center h-full relative group/viz">
      {m === 2 ? (
        <div className="relative w-full aspect-square flex items-center justify-center p-4">
            <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="overflow-visible max-w-full max-h-full">
                {/* Grid */}
                {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(v => (
                    <g key={`grid-${v}`} opacity={0.1}>
                        <line x1={0} y1={center + v*scale} x2={size} y2={center + v*scale} stroke="#64748B" strokeWidth={0.5} />
                        <line x1={center + v*scale} y1={0} x2={center + v*scale} y2={size} stroke="#64748B" strokeWidth={0.5} />
                    </g>
                ))}

                {/* Axes */}
                <line x1={0} y1={center} x2={size} y2={center} stroke="#64748B" strokeWidth={1} />
                <line x1={center} y1={0} x2={center} y2={size} stroke="#64748B" strokeWidth={1} />
                
                {/* Ticks & Labels */}
                {[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map(v => (
                    <g key={v} opacity={0.8}>
                        <line x1={center + v*scale} y1={center-3} x2={center + v*scale} y2={center+3} stroke="#64748B" strokeWidth={1} />
                        <line x1={center-3} y1={center - v*scale} x2={center+3} y2={center - v*scale} stroke="#64748B" strokeWidth={1} />
                        {Math.abs(v) % 2 === 0 && (
                          <>
                            <text x={center + v*scale} y={center + 12} fontSize="8" fill="#94A3B8" textAnchor="middle" className="font-mono">{v}</text>
                            <text x={center - 12} y={center - v*scale} fontSize="8" fill="#94A3B8" textAnchor="middle" dominantBaseline="middle" className="font-mono">{v}</text>
                          </>
                        )}
                    </g>
                ))}

                {/* Lines */}
                {lines.map((line, idx) => renderLine(line.a, line.b, line.c, colors[idx % colors.length], idx))}

                {/* Solution Point */}
                {type === 'unique' && solution && solution.length === 2 && (
                  <g>
                    <circle 
                      cx={center + solution[0] * scale} 
                      cy={center - solution[1] * scale} 
                      r={4} 
                      fill="white" 
                      stroke="#2563EB" 
                      strokeWidth={1.5} 
                      className="animate-pulse" 
                    />
                    <circle 
                      cx={center + solution[0] * scale} 
                      cy={center - solution[1] * scale} 
                      r={1.5} 
                      fill="#2563EB" 
                    />
                  </g>
                )}
            </svg>

            {/* Hover Equation Overlay */}
            <AnimatePresence>
              {hoveredIdx !== null && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-16 px-4 py-2 bg-slate-900/90 backdrop-blur-md text-white rounded-xl shadow-xl border border-white/10 z-50 pointer-events-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors[hoveredIdx % colors.length] }} />
                    <span className="text-xs font-bold font-mono tracking-wider">
                      L{hoveredIdx + 1}: {getEquationText(matrixA[hoveredIdx][0], matrixA[hoveredIdx][1], matrixB[hoveredIdx])}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute top-2 right-2 flex flex-col gap-1">
                {lines.map((_, idx) => (
                    <div 
                      key={idx} 
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className={cn(
                        "flex items-center gap-1.5 px-2 py-0.5 rounded shadow-sm border transition-all cursor-crosshair",
                        hoveredIdx === idx ? "bg-white border-blue-200 scale-105" : "bg-white/80 border-slate-100"
                      )}
                    >
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                        <span className="text-[8px] text-slate-500 font-bold font-mono">L{idx + 1}</span>
                    </div>
                ))}
            </div>

            <div className={cn(
              "absolute bottom-2 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full border shadow-sm z-10 transition-all duration-500 flex items-center gap-2",
              status.bg, status.border
            )}>
               <Info size={10} className={status.color} />
               <p className={cn("text-[9px] font-bold tracking-tight whitespace-nowrap", status.color)}>
                 {status.text}
               </p>
            </div>
        </div>
      ) : m === 3 ? (
        render3D()
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 h-full w-full">
           <svg viewBox="0 0 200 200" className="w-24 h-24 stroke-slate-300 fill-none mb-4 opacity-50">
              <path d="M20,100 L180,100 M100,20 L100,180 M40,160 L160,40" strokeWidth="0.5"/>
              <polygon points="50,50 150,70 140,150 40,130" className="fill-blue-500/5 stroke-blue-500/20" strokeWidth="1"/>
              <polygon points="30,80 170,90 160,140 20,130" className="fill-emerald-500/5 stroke-emerald-500/20" strokeWidth="1"/>
           </svg>
           <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-tight">
             多维系统 (n={m})
           </p>
           <p className="text-[9px] text-slate-400 mt-1 max-w-[150px]">
             目前的几何映射引擎仅支持二维或三维系统的拓扑展示。
           </p>
        </div>
      )}
    </div>
  );
}
