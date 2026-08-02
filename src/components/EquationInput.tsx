import { useState, useEffect } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { cn } from "../lib/utils";

interface Props {
  matrixA: number[][];
  matrixB: number[];
  onChange: (a: number[][], b: number[]) => void;
}

export default function EquationInput({ matrixA, matrixB, onChange }: Props) {
  const [rows, setRows] = useState(matrixA.length);
  const [cols, setCols] = useState(matrixA[0].length);

  // Sync rows and cols when matrixA changes (e.g. on reset)
  useEffect(() => {
    setRows(matrixA.length);
    setCols(matrixA[0].length);
  }, [matrixA]);

  const handleValueChange = (r: number, c: number, val: string) => {
    const newVal = parseFloat(val) || 0;
    const newA = [...matrixA.map(row => [...row])];
    newA[r][c] = newVal;
    onChange(newA, matrixB);
  };

  const handleBChange = (r: number, val: string) => {
    const newVal = parseFloat(val) || 0;
    const newB = [...matrixB];
    newB[r] = newVal;
    onChange(matrixA, newB);
  };

  const addRow = () => {
    const newRows = rows + 1;
    const newA = [...matrixA, new Array(cols).fill(0)];
    const newB = [...matrixB, 0];
    setRows(newRows);
    onChange(newA, newB);
  };

  const removeRow = (r: number) => {
    if (matrixA.length <= 1) return;
    const newA = matrixA.filter((_, idx) => idx !== r);
    const newB = matrixB.filter((_, idx) => idx !== r);
    setRows(newA.length);
    onChange(newA, newB);
  };

  const addCol = () => {
      const newCols = cols + 1;
      const newA = matrixA.map(row => [...row, 0]);
      setCols(newCols);
      onChange(newA, matrixB);
  };

  const removeCol = () => {
    if (cols <= 1) return;
    const newCols = cols - 1;
    const newA = matrixA.map(row => row.slice(0, -1));
    setCols(newCols);
    onChange(newA, matrixB);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-medium">未知数个数 (n)</span>
        <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md p-0.5">
           <button onClick={removeCol} className="w-6 h-6 flex items-center justify-center hover:bg-white rounded transition-all text-slate-400">-</button>
           <span className="w-8 text-center font-mono text-xs font-bold text-blue-600">{cols}</span>
           <button onClick={addCol} className="w-6 h-6 flex items-center justify-center hover:bg-white rounded transition-all text-slate-400">+</button>
        </div>
      </div>

      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
        {matrixA.map((row, r) => (
          <div key={r} className="p-4 bg-slate-50 rounded-xl border border-slate-100 group relative">
            <div className="flex flex-wrap items-center gap-1 font-mono text-[11px] text-slate-500 mb-3">
              <span className="text-blue-600 font-bold underline mr-1">L{r + 1}:</span>
              {row.map((val, c) => (
                <span key={c}>
                  {val >= 0 && c > 0 ? "+ " : ""}
                  <input 
                    type="number"
                    value={val}
                    onChange={(e) => handleValueChange(r, c, e.target.value)}
                    className="w-10 bg-transparent text-slate-800 font-bold focus:outline-none border-b border-transparent focus:border-blue-300 text-center"
                  />
                  x<sub className="text-[9px]">{c + 1}</sub>
                </span>
              ))}
              <span className="mx-1 text-slate-400">=</span>
              <input 
                type="number" 
                value={matrixB[r]}
                onChange={(e) => handleBChange(r, e.target.value)}
                className="w-10 bg-transparent text-blue-600 font-bold focus:outline-none border-b border-transparent focus:border-blue-300 text-center"
              />
            </div>
            
            <button 
              onClick={() => removeRow(r)}
              className="absolute top-2 right-2 p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
      
      <button 
        onClick={addRow}
        className="w-full py-2 border border-dashed border-slate-300 rounded-xl text-slate-400 text-[10px] font-bold hover:bg-slate-50 hover:text-slate-600 transition-all uppercase tracking-widest"
      >
        + 添加方程行
      </button>
    </div>
  );
}
