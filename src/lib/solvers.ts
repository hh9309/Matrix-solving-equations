/**
 * Matrix Solver Engine with Step-by-Step Reporting
 * This library provides functions to solve linear equations and track each operation.
 */

export interface Step {
  description: string;
  formula?: string;
  matrix: number[][];
  label?: string;
  pivot?: [number, number];
  highlightRows?: number[];
  elementaryMatrix?: number[][];
}

export interface SolveResult {
  steps: Step[];
  solution?: number[];
  type: 'unique' | 'infinite' | 'none';
  rank: number;
}

export function formatMatrix(matrix: number[][]): number[][] {
  return matrix.map(row => row.map(val => Number(val)));
}

export function identity(n: number): number[][] {
  return Array.from({ length: n }, (_, i) => 
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

export function gaussianElimination(inputA: number[][], inputB: number[]): SolveResult {
  const n = inputA.length;
  const m = inputA[0].length;
  const augmented: number[][] = inputA.map((row, i) => [...row, inputB[i]]);
  const steps: Step[] = [];

  steps.push({
    description: "构建增广矩阵 [A|b]",
    matrix: formatMatrix(augmented),
    label: "初始状态",
    elementaryMatrix: identity(n)
  });

  let r = 0;
  for (let c = 0; c < m && r < n; c++) {
    // Pivot selection
    let max = r;
    for (let i = r + 1; i < n; i++) {
      if (Math.abs(augmented[i][c]) > Math.abs(augmented[max][c])) {
        max = i;
      }
    }

    if (Math.abs(augmented[max][c]) < 1e-10) {
      continue;
    }

    if (max !== r) {
      [augmented[r], augmented[max]] = [augmented[max], augmented[r]];
      const E = identity(n);
      [E[r], E[max]] = [E[max], E[r]];
      steps.push({
        description: `交换第 ${r + 1} 行与第 ${max + 1} 行，使主元最大化。`,
        formula: `R${r + 1} ↔ R${max + 1}`,
        matrix: formatMatrix(augmented),
        highlightRows: [r, max],
        elementaryMatrix: formatMatrix(E)
      });
    }

    // Pivot normalization
    const pivotVal = augmented[r][c];
    if (Math.abs(pivotVal - 1) > 1e-10) {
      for (let j = c; j <= m; j++) {
        augmented[r][j] /= pivotVal;
      }
      const E = identity(n);
      E[r][r] = 1 / pivotVal;
      steps.push({
        description: `将第 ${r + 1} 行除以 ${pivotVal.toFixed(8)}，使主元为 1。`,
        formula: `R${r + 1} ← R${r + 1} / ${pivotVal.toFixed(8)}`,
        matrix: formatMatrix(augmented),
        pivot: [r, c],
        elementaryMatrix: formatMatrix(E)
      });
    }

    // Elimination
    for (let i = 0; i < n; i++) {
      if (i !== r) {
        const factor = augmented[i][c];
        if (Math.abs(factor) > 1e-10) {
          for (let j = c; j <= m; j++) {
            augmented[i][j] -= factor * augmented[r][j];
          }
          const E = identity(n);
          E[i][r] = -factor;
          steps.push({
            description: `第 ${i + 1} 行减去 ${factor.toFixed(8)} 倍的第 ${r + 1} 行。`,
            formula: `R${i + 1} ← R${i + 1} ${factor > 0 ? '-' : '+'} ${Math.abs(factor).toFixed(8)}R${r + 1}`,
            matrix: formatMatrix(augmented),
            highlightRows: [i],
            elementaryMatrix: formatMatrix(E)
          });
        }
      }
    }
    r++;
  }

  // Analyze result
  let rankA = 0;
  let rankAb = 0;
  for (let i = 0; i < n; i++) {
    let rowAEmpty = true;
    for (let j = 0; j < m; j++) {
      if (Math.abs(augmented[i][j]) > 1e-10) {
          rowAEmpty = false;
          break;
      }
    }
    if (!rowAEmpty) rankA++;
    
    let rowAbEmpty = true;
    for (let j = 0; j <= m; j++) {
       if (Math.abs(augmented[i][j]) > 1e-10) {
           rowAbEmpty = false;
           break;
       }
    }
    if (!rowAbEmpty) rankAb++;
  }

  if (rankA < rankAb) {
    return { steps, type: 'none', rank: rankA };
  } else if (rankA < m) {
    return { steps, type: 'infinite', rank: rankA };
  } else {
    // Back substitution (already in Reduced Row Echelon Form because we eliminated both up and down)
    const solution = augmented.slice(0, m).map(row => Number(row[m]));
    return { steps, solution, type: 'unique', rank: rankA };
  }
}

export function determinant(matrix: number[][]): number {
  const n = matrix.length;
  if (n === 1) return matrix[0][0];
  if (n === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  
  let det = 0;
  for (let j = 0; j < n; j++) {
    const subMatrix = matrix.slice(1).map(row => row.filter((_, colIdx) => colIdx !== j));
    det += (j % 2 === 0 ? 1 : -1) * matrix[0][j] * determinant(subMatrix);
  }
  return det;
}

export function luDecomposition(matrix: number[][]): { L: number[][], U: number[][] } | null {
  const n = matrix.length;
  if (n !== matrix[0].length) return null;

  const L = identity(n);
  const U = matrix.map(row => [...row]);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(U[i][i]) < 1e-10) return null; // Simple LU doesn't handle zero pivots without pivoting
      const factor = U[j][i] / U[i][i];
      L[j][i] = factor;
      for (let k = i; k < n; k++) {
        U[j][k] -= factor * U[i][k];
      }
    }
  }

  return { L: formatMatrix(L), U: formatMatrix(U) };
}

export function cramerRule(matrixA: number[][], matrixB: number[]): { detA: number, dets: number[], solutions: (number | null)[] } {
  const n = matrixA.length;
  const detA = determinant(matrixA);
  const dets: number[] = [];
  const solutions: (number | null)[] = [];

  if (Math.abs(detA) < 1e-10) {
    return { detA, dets, solutions: Array(n).fill(null) };
  }

  for (let i = 0; i < n; i++) {
    const tempA = matrixA.map(row => [...row]);
    for (let j = 0; j < n; j++) {
      tempA[j][i] = matrixB[j];
    }
    const detI = determinant(tempA);
    dets.push(detI);
    solutions.push(detI / detA);
  }

  return { detA, dets, solutions };
}
