
/**
 * Utility for robust decimal-to-fraction conversion using continued fractions.
 * Suitable for educational math problems where denominators are usually small.
 */
export function decimalToFraction(num: number, tolerance: number = 1e-8): string {
  if (isNaN(num)) return "NaN";
  if (!isFinite(num)) return num > 0 ? "∞" : "-∞";
  if (Math.abs(num) < tolerance) return "0";
  if (Math.abs(num - Math.round(num)) < tolerance) return Math.round(num).toString();

  const isNegative = num < 0;
  let x = Math.abs(num);
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
  let b = Math.floor(x);
  
  // First iteration before loop to avoid h1/k1 = 1/0
  h1 = b;
  k1 = 1;
  
  while (Math.abs(x - h1 / k1) > tolerance && k1 < 10000) {
    if (Math.abs(x - b) < tolerance) break;
    x = 1 / (x - b);
    b = Math.floor(x);
    
    const tempH = h1;
    h1 = b * h1 + h2;
    h2 = tempH;
    
    const tempK = k1;
    k1 = b * k1 + k2;
    k2 = tempK;
  }

  // Final check for integer
  if (k1 === 1) return (isNegative ? -h1 : h1).toString();
  
  const result = `${isNegative ? "-" : ""}${h1}/${k1}`;
  return result;
}

export function formatTextWithFractions(text: string, isFractionMode: boolean): string {
  // Regex to find decimal numbers. We match numbers with optional decimal point.
  // This helps catch both 0.333333 and 2.000000
  const numberRegex = /-?\d+\.\d+/g;
  
  if (isFractionMode) {
    return text.replace(numberRegex, (match) => {
      const num = parseFloat(match);
      return decimalToFraction(num);
    });
  } else {
    // If not in fraction mode, clean up decimals to 2 places for consistently nice look
    return text.replace(numberRegex, (match) => {
      const num = parseFloat(match);
      if (Math.abs(num - Math.round(num)) < 1e-6) return Math.round(num).toString();
      return Number(num.toFixed(2)).toString();
    });
  }
}

export function formatValue(val: number, isFractionMode: boolean): string {
  if (isNaN(val)) return "NaN";
  if (!isFinite(val)) return "∞";
  
  if (isFractionMode) {
    return decimalToFraction(val);
  }
  
  // Default decimal formatting
  if (val === 0) return "0";
  if (Math.abs(val - Math.round(val)) < 1e-10) return Math.round(val).toString();
  
  // Check if it has many decimals
  const s = val.toString();
  if (s.includes('.') && s.split('.')[1].length > 4) {
    return val.toFixed(4);
  }
  return s;
}
