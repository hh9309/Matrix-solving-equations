import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Bot,
  Beaker,
  Activity,
  AlertTriangle,
  Layout,
  HelpCircle,
  RotateCcw,
  ArrowUpDown,
  Maximize2,
  PlusSquare
} from "lucide-react";
import { gaussianElimination, SolveResult } from "./lib/solvers";
import { cn } from "./lib/utils";
import EquationInput from "./components/EquationInput";
import MatrixDisplay from "./components/MatrixDisplay";
import StepList from "./components/StepList";
import AIChat from "./components/AIChat";
import Visualizer from "./components/Visualizer";

import { cramerRule, determinant } from "./lib/solvers";
import { decimalToFraction, formatTextWithFractions } from "./lib/mathUtils";

const Tooltip = ({ text, children }: { text: string; children: React.ReactNode }) => (
  <div className="group relative inline-block">
    {children}
    <div className="absolute z-[100] bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 px-3 py-2 bg-slate-900 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 shadow-xl border border-white/10 translate-y-1 group-hover:translate-y-0">
      {text}
      <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-900"></div>
    </div>
  </div>
);

export default function App() {
  const [matrixA, setMatrixA] = useState<number[][]>([[1, 1, 1], [2, -1, 1], [1, 2, -1]]);
  const [matrixB, setMatrixB] = useState<number[]>([6, 3, 2]);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'gauss' | 'cramer' | 'lab' | 'knowledge'>('gauss');
  const [isFractionMode, setIsFractionMode] = useState(false);

  const solve = useCallback(() => {
    const res = gaussianElimination(matrixA, matrixB);
    setResult(res);
    setCurrentStepIndex(0);
  }, [matrixA, matrixB]);

  useEffect(() => {
    solve();
  }, [solve]);

  // Auto-play logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && result) {
      interval = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev < result.steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, result, activeTab]); // Added activeTab to Reset on tab change if needed

  const reset = () => {
    setMatrixA([[1, 1, 1], [2, -1, 1], [1, 2, -1]]);
    setMatrixB([6, 3, 2]);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setIsFractionMode(false);
    setActiveTab('gauss');
  };

  const resetSteps = () => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const nextStep = () => {
    setIsPlaying(false);
    if (result && currentStepIndex < result.steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const renderGauss = () => (
    <div className="flex-2 bg-white/40 border border-slate-200 rounded-[2rem] p-8 flex flex-col items-center justify-center relative glass shadow-xl">
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <div className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-bold shadow-sm text-slate-500">
          步骤 {currentStepIndex + 1} / {result?.steps.length || 0}
        </div>
        <div className="px-3 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-full text-[10px] font-bold">
          {result?.type === 'unique' ? "正在消元" : "分析中"}
        </div>
      </div>

      <div className="flex-1 w-full flex items-center justify-center scale-110 gap-8">
        {result && result.steps[currentStepIndex] && (
          <>
            {/* Elementary Matrix E */}
            {result.steps[currentStepIndex].elementaryMatrix && (
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">初等矩阵 E</span>
                <MatrixDisplay 
                  matrix={result.steps[currentStepIndex].elementaryMatrix} 
                  type="standard"
                  size="sm"
                  isFractionMode={isFractionMode}
                />
              </div>
            )}
            
            {/* Multiplication Symbol */}
            {currentStepIndex > 0 && (
              <div className="flex items-center text-slate-300 font-bold text-xl mt-4">
                ×
              </div>
            )}

            {/* Previous State Matrix */}
            {currentStepIndex > 0 && result.steps[currentStepIndex - 1] && (
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">上一步矩阵</span>
                <MatrixDisplay 
                  matrix={result.steps[currentStepIndex - 1].matrix} 
                  type="augmented"
                  size="sm"
                  isFractionMode={isFractionMode}
                />
              </div>
            )}

            {/* Equals Symbol */}
            {currentStepIndex > 0 && (
              <div className="flex items-center text-slate-300 font-bold text-xl mt-4">
                =
              </div>
            )}

            {/* Current State Result */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                {currentStepIndex === 0 ? "初始增广矩阵" : "当前增广矩阵"}
              </span>
              <MatrixDisplay 
                matrix={result.steps[currentStepIndex].matrix} 
                pivot={result.steps[currentStepIndex].pivot}
                highlightRows={result.steps[currentStepIndex].highlightRows}
                type="augmented"
                size={currentStepIndex === 0 ? "md" : "sm"}
                isFractionMode={isFractionMode}
              />
            </div>
          </>
        )}
      </div>

      <div className="mt-8 text-center">
        <div className="inline-block px-6 py-2 bg-slate-800 text-white rounded-full font-mono text-sm tracking-widest shadow-lg">
          {formatTextWithFractions(result?.steps[currentStepIndex]?.formula || "INITIAL STATE", isFractionMode)}
        </div>
      </div>
    </div>
  );

  const renderCramer = () => {
    const cramer = cramerRule(matrixA, matrixB);
    const detA = cramer.detA;
    return (
      <div className="flex-2 bg-white/40 border border-slate-200 rounded-[2rem] p-8 flex flex-col items-center justify-center relative glass shadow-xl overflow-y-auto custom-scrollbar">
        <h2 className="absolute top-6 left-8 text-sm font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
          克拉默法则 (Cramer's Rule)
        </h2>
        
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          <div className="space-y-6">
            <div className="bg-white/80 p-4 rounded-xl border border-slate-100 shadow-sm">
              <h3 className="text-xs font-bold text-slate-600 mb-2">系数矩阵行列式 |A|</h3>
              <div className="flex items-center gap-4">
                <MatrixDisplay matrix={matrixA} type="standard" size="sm" isFractionMode={isFractionMode} />
                <div className="text-lg font-bold text-blue-600">det(A) = {isFractionMode ? decimalToFraction(detA) : detA.toFixed(2)}</div>
              </div>
            </div>

            {Math.abs(detA) > 1e-10 && (
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <p className="text-[11px] text-emerald-700 font-medium">
                  因为 |A| ≠ 0，该方程组有唯一解。每个分量 xᵢ = det(Aᵢ) / det(A)。
                </p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {cramer.dets.map((detI, idx) => (
              <div key={idx} className="flex items-center justify-between bg-white/80 p-3 rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-slate-100 px-2 py-1 rounded font-bold">D{idx+1}</span>
                  <span className="text-xs text-slate-500">det(A{idx+1}) = {isFractionMode ? decimalToFraction(detI) : detI.toFixed(2)}</span>
                </div>
                <div className="text-sm font-bold text-slate-800">
                  x{idx+1} = {detA !== 0 ? (isFractionMode ? decimalToFraction(detI / detA) : (detI / detA).toFixed(2)) : "N/A"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderKnowledge = () => {
    const detA = determinant(matrixA);
    return (
      <div className="flex-2 bg-white/40 border border-slate-200 rounded-[2rem] p-8 flex flex-col items-start relative glass shadow-xl overflow-y-auto custom-scrollbar">
        <h2 className="absolute top-6 left-8 text-sm font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
          线性代数核心知识库
        </h2>

        <div className="w-full mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Section 1: Dashboard Stats */}
          <div className="space-y-6">
            <section className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">当前矩阵特征指标</h3>
                <Tooltip text="这些指标基于当前输入的 A 矩阵实时计算，反映了方程组解的本质特征。">
                  <HelpCircle size={12} className="text-slate-300 hover:text-blue-500 cursor-help" />
                </Tooltip>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                  <span className="text-xs text-slate-500">行列式 det(A)</span>
                  <span className={cn("text-xs font-bold font-mono", Math.abs(detA) < 1e-10 ? "text-red-500" : "text-emerald-600")}>
                    {isFractionMode ? decimalToFraction(detA) : detA.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                  <span className="text-xs text-slate-500">矩阵秩 Rank(A)</span>
                  <span className="text-xs font-bold font-mono text-slate-700">{result?.rank}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                  <span className="text-xs text-slate-500">自由变量</span>
                  <span className="text-xs font-bold font-mono text-slate-700">{matrixA[0].length - (result?.rank || 0)}</span>
                </div>
                <div className="mt-2 py-2 px-3 bg-slate-50 rounded-lg">
                  <p className="text-[10px] text-slate-400 leading-tight">
                    {Math.abs(detA) > 1e-10 ? "矩阵是非奇异的，存在逆矩阵且方程组有唯一解。" : "矩阵是奇异的，可能存在无穷多解或无解。"}
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-slate-800 text-white p-5 rounded-2xl shadow-lg">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">三类初等行变换</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3 group">
                  <div className="w-6 h-6 shrink-0 bg-slate-700 rounded-lg flex items-center justify-center text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <ArrowUpDown size={12} />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-200">01 交换两行 (Swap)</h4>
                    <p className="text-[9px] text-slate-400 leading-normal">行顺序改变，矩阵秩与方程解空间<span className="text-blue-400 font-bold ml-1">保持不变</span>。</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 group">
                  <div className="w-6 h-6 shrink-0 bg-slate-700 rounded-lg flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <Maximize2 size={12} />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-200">02 倍乘变换 (Scale)</h4>
                    <p className="text-[9px] text-slate-400 leading-normal">行向量缩放 ($k \neq 0$)，不改变行空间的张成范围，秩与解空间<span className="text-emerald-400 font-bold ml-1">保持不变</span>。</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 group">
                  <div className="w-6 h-6 shrink-0 bg-slate-700 rounded-lg flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                    <PlusSquare size={12} />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-200">03 倍加变换 (Eliminate)</h4>
                    <p className="text-[9px] text-slate-400 leading-normal">消除未知数的核心手段。矩阵行向量线性组合，秩与解空间<span className="text-amber-400 font-bold ml-1">严格守恒</span>。</p>
                  </div>
                </div>
              </div>
              <p className="mt-4 pt-4 border-t border-slate-700/50 text-[9px] text-slate-500 italic">
                本质：初等变换是通过“同解变形”将矩阵转化为阶梯形。
              </p>
            </section>
          </div>

          {/* Section 2: Core Theory */}
          <div className="space-y-6">
            <section className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest mb-4">解的判定准则 (Rouché-Capelli)</h3>
              <div className="space-y-4 text-[11px] text-slate-600">
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                  <span className="font-bold text-blue-700">唯一解：</span>
                  <p>Rank(A) = Rank(A|b) = n (未知数个数)</p>
                </div>
                <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                  <span className="font-bold text-amber-700">无穷多解：</span>
                  <p>Rank(A) = Rank(A|b) &lt; n</p>
                </div>
                <div className="p-3 bg-red-50/50 rounded-lg border border-red-100">
                  <span className="font-bold text-red-700">无解：</span>
                  <p>Rank(A) &lt; Rank(A|b)</p>
                </div>
              </div>
            </section>

            <section className="bg-blue-600 text-white p-5 rounded-2xl shadow-lg shadow-blue-200/50">
              <h3 className="text-[10px] font-bold text-blue-200 uppercase tracking-widest mb-3">阶梯型与基础解系</h3>
              <p className="text-[11px] leading-relaxed">
                基础解系（Fundamental System of Solutions）描述了 Ax=0 的解空间结构。
                在行简化阶梯形（RREF）中，每一行首个非零元素所在的列为<span className="font-bold">主元列</span>，其余为<span className="font-bold">自由列</span>。
              </p>
            </section>
          </div>

          {/* Section 3: Project Context */}
          <div className="space-y-6">
            <section className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm flex-1">
              <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest mb-4">几何意义与拓扑关系</h3>
              <div className="aspect-video bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center mb-4 overflow-hidden relative group">
                 <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent"></div>
                 <div className="text-center p-4">
                    <p className="text-[10px] text-slate-400 font-medium group-hover:text-blue-500 transition-colors">
                      每个线性方程 a₁x + a₂y + a₃z = b <br />
                      在三维空间中代表一个<span className="text-slate-800 font-bold">平面</span>。
                    </p>
                 </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                本系统的“几何可视化”模块通过正交投影展示了这些平面的交汇。
                交于一点即唯一解，交于一轴线即无穷多解，若平面平行不重合则导致无解。
              </p>
            </section>

            <section className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm">
              <h3 className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mb-3">初等矩阵与运算映射</h3>
              <div className="space-y-3 text-[10px] text-emerald-800">
                <p className="leading-relaxed">
                  初等矩阵是单位矩阵 $I$ 经过一次初等变换得到的矩阵。左乘初等矩阵等价于执行对应的行变换：
                </p>
                <div className="space-y-2.5 pl-2 border-l-2 border-emerald-200">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2"><PlusSquare size={10} className="text-emerald-500" /> $E(i, j; k)$ 倍加</span>
                    <span className="font-bold text-[8px] text-emerald-600 opacity-60">ADDITION</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2"><Maximize2 size={10} className="text-emerald-500" /> $E(i; k)$ 倍乘</span>
                    <span className="font-bold text-[8px] text-emerald-600 opacity-60">SCALING</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2"><ArrowUpDown size={10} className="text-emerald-500" /> $E(i, j)$ 互换</span>
                    <span className="font-bold text-[8px] text-emerald-600 opacity-60">SWAPPING</span>
                  </div>
                </div>
                <p className="pt-2 border-t border-emerald-100 text-emerald-600/70 italic leading-snug text-[9px]">
                  $E_n \cdots E_2 E_1 A = R$ (阶梯阵)。初等矩阵的可逆性保证了变换的等价性。
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  };

  const renderLab = () => (
    <div className="flex-2 bg-white/40 border border-slate-200 rounded-[2rem] p-8 flex flex-col items-start relative glass shadow-xl overflow-y-auto custom-scrollbar">
      <h2 className="absolute top-6 left-8 text-sm font-bold text-slate-800 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-purple-500"></span>
        实验指导：交互式教育手册
      </h2>
      
      <div className="w-full mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Exp 1 */}
        <div className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
              <Beaker size={20} />
            </div>
            <Tooltip text="提示：开启左侧侧边栏的‘分数计算模式’，可以精确观察每一项的代数演变。">
              <HelpCircle size={14} className="text-slate-300 hover:text-indigo-500 cursor-help" />
            </Tooltip>
          </div>
          <h3 className="text-sm font-bold text-slate-800 mb-2">实验一：矩阵的“回归单位”</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
            任何可逆矩阵 A 都可以通过一系列初等行变换变为单位矩阵 I。这本质上是在寻找 A 的逆过程。
          </p>
          <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
             <span className="text-[10px] font-bold text-indigo-700 block mb-1">动手操作:</span>
             <p className="text-[10px] text-indigo-600">在“知识切片”中查看初等矩阵定义，然后在高斯消元步骤中，记录每一步对应的 E 矩阵类型，看它们如何协力完成“消元任务”。</p>
          </div>
        </div>

        {/* Exp 2 */}
        <div className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
              <Activity size={20} />
            </div>
            <Tooltip text="技巧：对比高斯消元页签。对于大型方程组，分块计算和缓存技术（如LU分解，虽然目前未展示）是工业核心。">
              <HelpCircle size={14} className="text-slate-300 hover:text-blue-500 cursor-help" />
            </Tooltip>
          </div>
          <h3 className="text-sm font-bold text-slate-800 mb-2">实验二：代数余子式与效率</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
            克拉默法则依赖于行列式的计算。当矩阵规模增大时，计算 $n+1$ 个行列式的成本呈阶乘级 ($n!$) 爆炸式增长。
          </p>
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
             <span className="text-[10px] font-bold text-blue-700 block mb-1">对比分析:</span>
             <p className="text-[10px] text-blue-600">在高斯消元和克拉默页签间切换。思考：对于 10x10 的方程组，为什么工程上绝不使用克拉默法则？</p>
          </div>
        </div>

        {/* Exp 3 */}
        <div className="bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600 mb-4 group-hover:scale-110 transition-transform">
            <AlertTriangle size={20} />
          </div>
          <h3 className="text-sm font-bold text-slate-800 mb-2">实验三：奇异矩阵的陷阱</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
            当矩阵行列式为 0 时，方程组可能无解或有无穷多解。这在几何空间意味着什么？
          </p>
          <div className="bg-red-50 p-3 rounded-lg border border-red-100">
             <span className="text-[10px] font-bold text-red-700 block mb-1">实战演练:</span>
             <p className="text-[10px] text-red-600">输入 [1, 2, 3] 和 [2, 4, 6] 作为两行。观察“矩阵性质”模块的变化及其在几何视图中的体现。</p>
          </div>
        </div>
      </div>
      
      <div className="mt-8 p-6 bg-slate-800 rounded-3xl w-full">
         <h4 className="text-white text-xs font-bold mb-4 flex items-center gap-2">
           <Layout size={14} className="text-blue-400" />
           交互式学习策略建议
         </h4>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
               <div className="flex items-center gap-2">
                  <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-tighter">精确度观察</span>
               </div>
               <p className="text-[10px] text-slate-400 leading-relaxed">
                  开启 <span className="text-blue-400">“分数计算模式”</span>。在纯代数练习中，这能帮助你直接验证教科书答案，捕捉隐藏的有理数关系。
               </p>
            </div>
            <div className="space-y-2">
               <div className="flex items-center gap-2">
                  <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-tighter">变换回溯</span>
               </div>
               <p className="text-[10px] text-slate-400 leading-relaxed">
                  通过左侧 <span className="text-blue-400">“解题步骤”</span> 面板快速跳转。结合初等矩阵 E 的变化，理解如何将复杂的 A 还原为简洁的 I。
               </p>
            </div>
         </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex flex-col font-sans text-slate-800 grid-bg overflow-hidden">
      {/* Header */}
      <header className="h-16 shrink-0 flex items-center justify-between px-8 bg-white border-b border-slate-200 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold shadow-soft">
            Σ
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold tracking-tight text-slate-800">
                矩阵求解线性方程组实验平台
                <span className="text-[10px] font-normal text-slate-400 ml-2 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">v2.4.0</span>
              </h1>
              <button 
                onClick={reset}
                title="重置平台数据"
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-blue-600 transition-colors"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
        
        <nav className="flex items-center gap-8 text-sm font-medium">
          <button 
            onClick={() => setActiveTab('gauss')}
            className={cn("py-5 transition-all outline-none", activeTab === 'gauss' ? "text-blue-600 border-b-2 border-blue-600" : "text-slate-400 hover:text-slate-600")}
          >高斯消元法</button>
          <button 
            onClick={() => setActiveTab('cramer')}
            className={cn("py-5 transition-all outline-none", activeTab === 'cramer' ? "text-blue-600 border-b-2 border-blue-600" : "text-slate-400 hover:text-slate-600")}
          >克拉默法则</button>
          <button 
            onClick={() => setActiveTab('lab')}
            className={cn("py-5 transition-all outline-none", activeTab === 'lab' ? "text-blue-600 border-b-2 border-blue-600" : "text-slate-400 hover:text-slate-600")}
          >实验指导</button>
          <button 
            onClick={() => setActiveTab('knowledge')}
            className={cn(
              "px-4 py-1.5 rounded-md text-xs font-semibold transition-all shadow-sm outline-none",
              activeTab === 'knowledge' ? "bg-blue-600 text-white" : "bg-slate-800 text-white hover:bg-slate-700"
            )}
          >
            矩阵知识
          </button>
        </nav>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 bg-white sidebar-shadow flex flex-col z-10 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
            {/* Input Section */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 block mb-4">参数输入</label>
              <EquationInput 
                matrixA={matrixA} 
                matrixB={matrixB} 
                onChange={(a, b) => {
                  setMatrixA(a);
                  setMatrixB(b);
                }} 
              />
            </div>

            {/* Controls Section */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 block mb-4">控制面板</label>
              
              {/* Fraction Mode Toggle */}
              <div className="flex items-center justify-between mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-700">分数计算模式</span>
                  <span className="text-[9px] text-slate-400">显示精确值 (如 1/3)</span>
                </div>
                <button 
                  onClick={() => setIsFractionMode(!isFractionMode)}
                  className={cn(
                    "w-10 h-5 rounded-full relative transition-all duration-300",
                    isFractionMode ? "bg-blue-600" : "bg-slate-300"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300",
                    isFractionMode ? "left-6" : "left-1"
                  )} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={resetSteps}
                  className="px-3 py-2 bg-blue-50 text-blue-600 rounded text-xs font-bold border border-blue-100 hover:bg-blue-100 transition-all"
                >
                  重置步数
                </button>
                <button 
                  onClick={nextStep}
                  disabled={result && currentStepIndex === result.steps.length - 1}
                  className="px-3 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm"
                >
                  下一步
                </button>
                <button 
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={cn(
                    "px-3 py-2 border rounded text-xs col-span-2 flex items-center justify-center gap-2 transition-all font-semibold",
                    isPlaying ? "bg-red-50 border-red-200 text-red-600 shadow-inner" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                  )}
                >
                  {isPlaying ? "停止演示" : "自动演示"} 
                  <span className={cn(
                    "w-2 h-2 rounded-full",
                    isPlaying ? "bg-red-500 animate-pulse" : "bg-emerald-500 animate-pulse"
                  )}></span>
                </button>
              </div>
            </div>

            {/* Steps Section */}
            <div className="flex-1 flex flex-col min-h-0">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 block mb-4">解题步骤</label>
              <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar bg-slate-50/50 rounded-2xl border border-slate-100">
                <StepList 
                  steps={result?.steps || []} 
                  currentIndex={currentStepIndex} 
                  onSelectStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStepIndex(idx);
                  }}
                  isFractionMode={isFractionMode}
                />
              </div>
            </div>
          </div>

          {/* AI Advisor Card in Sidebar */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
             <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/50 flex items-start gap-3 shadow-inner">
                <div className="w-8 h-8 shrink-0 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                  <Bot size={18} />
                </div>
                <div className="text-[11px] leading-relaxed text-slate-600">
                  <strong>AI 助手:</strong> {formatTextWithFractions(result?.steps[currentStepIndex]?.description || "准备就绪。", isFractionMode)}
                </div>
              </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="flex-1 flex flex-col p-8 gap-8 overflow-auto relative custom-scrollbar">
          {/* Main Visualization Board */}
          {activeTab === 'gauss' && renderGauss()}
          {activeTab === 'cramer' && renderCramer()}
          {activeTab === 'lab' && renderLab()}
          {activeTab === 'knowledge' && renderKnowledge()}

          {/* Bottom Panels */}
          <div className="flex-none md:flex-1 h-auto md:h-64 flex flex-col md:flex-row gap-8 min-h-[300px]">
            {/* Visualizer Panel */}
            <div className="flex-1 bg-white border border-slate-200 rounded-[2rem] p-6 relative overflow-hidden shadow-soft">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-widest border-b border-slate-50 pb-2">几何可视化</h3>
              <div className="w-full h-full pt-2">
                <Visualizer 
                  matrixA={matrixA} 
                  matrixB={matrixB} 
                  solution={result?.solution}
                  type={result?.type}
                  isFractionMode={isFractionMode}
                />
              </div>
            </div>

            {/* Matrix Properties Panel */}
            <div className="w-80 bg-white border border-slate-200 rounded-[2rem] p-6 flex flex-col shadow-soft">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-widest border-b border-slate-50 pb-2">矩阵性质</h3>
              <div className="space-y-4 pt-2">
                <div className="flex justify-between items-baseline group hover:bg-slate-50 p-1 rounded transition-colors">
                  <span className="text-[11px] text-slate-500">矩阵秩 Rank(A)</span>
                  <span className="font-mono font-bold text-slate-800">{result?.rank || "-"}</span>
                </div>
                <div className="flex justify-between items-baseline group hover:bg-slate-50 p-1 rounded transition-colors">
                  <span className="text-[11px] text-slate-500">方程类型</span>
                  <span className="font-mono font-bold text-blue-600">
                    {result?.type === 'unique' ? "唯一解" : result?.type === 'infinite' ? "无穷解" : "无解"}
                  </span>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className={cn(
                    "px-3 py-2 rounded text-[10px] text-center font-bold",
                    result?.type === 'unique' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  )}>
                    {result?.type === 'unique' ? "矩阵满秩：系统稳定性良好" : "矩阵特异：解空间异常"}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Assistant Drawer - Conditional or integrated */}
            <div className="w-96 bg-white border border-slate-200 rounded-[2rem] shadow-soft overflow-hidden hidden xl:block">
               <AIChat context={{ matrixA, matrixB, result, currentStepIndex }} />
            </div>
          </div>
        </section>
      </main>

      <footer className="h-10 shrink-0 bg-slate-900 flex items-center justify-between px-8 text-[10px] text-slate-400 uppercase tracking-[0.3em]">
        <div className="flex gap-6">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            状态: 实时计算中
          </span>
          <span>引擎: GAUSS-SOLVER-V2.4</span>
        </div>
        <div>© 2026 矩阵求解实验平台 - 智慧教育版</div>
      </footer>
    </div>
  );
}
