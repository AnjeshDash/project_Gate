"use client";
import { useState, useCallback, useEffect } from "react";
import { cn } from "@/components/ui";

type CalcMode = "basic" | "scientific";

interface HistoryEntry {
  expression: string;
  result: string;
}

export function Calculator({ onClose }: { onClose: () => void }) {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [memory, setMemory] = useState(0);
  const [mode, setMode] = useState<CalcMode>("scientific");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isNewNumber, setIsNewNumber] = useState(true);
  const [isDeg, setIsDeg] = useState(true);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const toRad = (x: number) => isDeg ? x * Math.PI / 180 : x;

  const handleNumber = (n: string) => {
    if (isNewNumber) {
      setDisplay(n === "." ? "0." : n);
      setIsNewNumber(false);
    } else {
      if (n === "." && display.includes(".")) return;
      setDisplay(display === "0" && n !== "." ? n : display + n);
    }
  };

  const handleOperator = (op: string) => {
    setExpression(display + " " + op + " ");
    setIsNewNumber(true);
    setLastResult(null);
  };

  const handleScientific = (fn: string) => {
    const val = parseFloat(display);
    let result: number;
    try {
      switch (fn) {
        case "sin": result = Math.sin(toRad(val)); break;
        case "cos": result = Math.cos(toRad(val)); break;
        case "tan": result = Math.tan(toRad(val)); break;
        case "asin": result = isDeg ? Math.asin(val) * 180 / Math.PI : Math.asin(val); break;
        case "acos": result = isDeg ? Math.acos(val) * 180 / Math.PI : Math.acos(val); break;
        case "atan": result = isDeg ? Math.atan(val) * 180 / Math.PI : Math.atan(val); break;
        case "ln": result = Math.log(val); break;
        case "log": result = Math.log10(val); break;
        case "sqrt": result = Math.sqrt(val); break;
        case "cbrt": result = Math.cbrt(val); break;
        case "sq": result = val * val; break;
        case "cube": result = val * val * val; break;
        case "inv": result = 1 / val; break;
        case "abs": result = Math.abs(val); break;
        case "exp": result = Math.exp(val); break;
        case "fact": {
          let f = 1;
          for (let i = 2; i <= Math.round(val); i++) f *= i;
          result = f;
          break;
        }
        case "pi": result = Math.PI; break;
        case "e": result = Math.E; break;
        case "neg": result = -val; break;
        default: return;
      }
      const res = formatResult(result);
      setHistory(h => [{ expression: `${fn}(${display})`, result: res }, ...h.slice(0, 9)]);
      setDisplay(res);
      setIsNewNumber(true);
      setLastResult(res);
    } catch {
      setDisplay("Error");
      setIsNewNumber(true);
    }
  };

  const formatResult = (n: number): string => {
    if (!isFinite(n)) return "Error";
    if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
    const str = n.toPrecision(10);
    return parseFloat(str).toString();
  };

  const handleEquals = () => {
    if (!expression) return;
    try {
      const parts = expression.trim().split(" ");
      const left = parseFloat(parts[0]);
      const op = parts[1];
      const right = parseFloat(display);
      let result: number;
      switch (op) {
        case "+": result = left + right; break;
        case "−": result = left - right; break;
        case "×": result = left * right; break;
        case "÷": result = left / right; break;
        case "^": result = Math.pow(left, right); break;
        case "%": result = left % right; break;
        default: return;
      }
      const res = formatResult(result);
      setHistory(h => [{ expression: expression + display, result: res }, ...h.slice(0, 9)]);
      setDisplay(res);
      setExpression("");
      setIsNewNumber(true);
      setLastResult(res);
    } catch {
      setDisplay("Error");
      setExpression("");
      setIsNewNumber(true);
    }
  };

  const handleClear = () => {
    setDisplay("0");
    setExpression("");
    setIsNewNumber(true);
    setLastResult(null);
  };

  const handleBackspace = () => {
    if (isNewNumber || display.length <= 1) {
      setDisplay("0");
      setIsNewNumber(true);
    } else {
      setDisplay(display.slice(0, -1) || "0");
    }
  };

  const handleMemory = (action: string) => {
    const val = parseFloat(display);
    switch (action) {
      case "MC": setMemory(0); break;
      case "MR": setDisplay(formatResult(memory)); setIsNewNumber(true); break;
      case "M+": setMemory(m => m + val); break;
      case "M-": setMemory(m => m - val); break;
      case "MS": setMemory(val); break;
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") handleNumber(e.key);
      else if (e.key === ".") handleNumber(".");
      else if (e.key === "+") handleOperator("+");
      else if (e.key === "-") handleOperator("−");
      else if (e.key === "*") handleOperator("×");
      else if (e.key === "/") { e.preventDefault(); handleOperator("÷"); }
      else if (e.key === "Enter" || e.key === "=") handleEquals();
      else if (e.key === "Backspace") handleBackspace();
      else if (e.key === "Escape") handleClear();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const CalcBtn = ({ label, onClick, className, small }: { label: string; onClick: () => void; className?: string; small?: boolean }) => (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-center rounded-lg font-medium transition-all active:scale-95",
        small ? "text-xs h-9 px-1" : "text-sm h-10",
        className || "bg-gray-700 hover:bg-gray-600 text-gray-200"
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed bottom-4 right-4 z-50 select-none" style={{ width: 320 }}>
      <div className="bg-gray-900 border border-gray-600 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700">
          <div className="flex gap-2">
            <button onClick={() => setMode("basic")} className={cn("text-xs px-2 py-1 rounded", mode === "basic" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white")}>Basic</button>
            <button onClick={() => setMode("scientific")} className={cn("text-xs px-2 py-1 rounded", mode === "scientific" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white")}>Scientific</button>
            {mode === "scientific" && (
              <button onClick={() => setIsDeg(d => !d)} className="text-xs px-2 py-1 rounded bg-gray-700 text-amber-400">{isDeg ? "DEG" : "RAD"}</button>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg leading-none px-1">×</button>
        </div>

        {/* Display */}
        <div className="px-3 pt-3 pb-1">
          <div className="bg-gray-950 rounded-lg px-3 py-2 min-h-[64px] flex flex-col justify-end">
            <div className="text-gray-500 text-xs truncate h-4">{expression || " "}</div>
            <div className="text-white text-2xl font-mono text-right truncate">{display}</div>
          </div>
          {memory !== 0 && <div className="text-xs text-indigo-400 text-right mt-1">M: {formatResult(memory)}</div>}
        </div>

        {/* Memory row */}
        <div className="px-3 pb-1 grid grid-cols-5 gap-1">
          {["MC","MR","MS","M+","M-"].map(m => (
            <CalcBtn key={m} label={m} onClick={() => handleMemory(m)} className="bg-gray-800 hover:bg-gray-700 text-blue-400 text-xs h-8" small />
          ))}
        </div>

        {/* Scientific buttons */}
        {mode === "scientific" && (
          <div className="px-3 pb-1 grid grid-cols-5 gap-1">
            {[
              { l: "sin", f: "sin" }, { l: "cos", f: "cos" }, { l: "tan", f: "tan" }, { l: "ln", f: "ln" }, { l: "log", f: "log" },
              { l: "sin⁻¹", f: "asin" }, { l: "cos⁻¹", f: "acos" }, { l: "tan⁻¹", f: "atan" }, { l: "√", f: "sqrt" }, { l: "∛", f: "cbrt" },
              { l: "x²", f: "sq" }, { l: "x³", f: "cube" }, { l: "1/x", f: "inv" }, { l: "|x|", f: "abs" }, { l: "eˣ", f: "exp" },
              { l: "π", f: "pi" }, { l: "e", f: "e" }, { l: "n!", f: "fact" }, { l: "xʸ", f: "pow" }, { l: "+/−", f: "neg" },
            ].map(({ l, f }) => (
              <CalcBtn key={l} label={l} small onClick={() => f === "pow" ? handleOperator("^") : handleScientific(f)} className="bg-gray-800 hover:bg-gray-700 text-emerald-400" />
            ))}
          </div>
        )}

        {/* Main keypad */}
        <div className="px-3 pb-3 grid grid-cols-4 gap-1.5">
          <CalcBtn label="AC" onClick={handleClear} className="bg-red-900/60 hover:bg-red-800 text-red-300 col-span-1" />
          <CalcBtn label="⌫" onClick={handleBackspace} className="bg-gray-700 hover:bg-gray-600 text-amber-400" />
          <CalcBtn label="%" onClick={() => handleOperator("%")} className="bg-gray-700 hover:bg-gray-600 text-amber-400" />
          <CalcBtn label="÷" onClick={() => handleOperator("÷")} className="bg-indigo-700 hover:bg-indigo-600 text-white" />

          {["7","8","9"].map(n => <CalcBtn key={n} label={n} onClick={() => handleNumber(n)} />)}
          <CalcBtn label="×" onClick={() => handleOperator("×")} className="bg-indigo-700 hover:bg-indigo-600 text-white" />

          {["4","5","6"].map(n => <CalcBtn key={n} label={n} onClick={() => handleNumber(n)} />)}
          <CalcBtn label="−" onClick={() => handleOperator("−")} className="bg-indigo-700 hover:bg-indigo-600 text-white" />

          {["1","2","3"].map(n => <CalcBtn key={n} label={n} onClick={() => handleNumber(n)} />)}
          <CalcBtn label="+" onClick={() => handleOperator("+")} className="bg-indigo-700 hover:bg-indigo-600 text-white" />

          <CalcBtn label="0" onClick={() => handleNumber("0")} className="col-span-2 bg-gray-700 hover:bg-gray-600" />
          <CalcBtn label="." onClick={() => handleNumber(".")} />
          <CalcBtn label="=" onClick={handleEquals} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold" />
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="px-3 pb-3 border-t border-gray-800">
            <div className="text-xs text-gray-500 mt-2 mb-1">History</div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {history.map((h, i) => (
                <button key={i} onClick={() => { setDisplay(h.result); setIsNewNumber(true); }} className="w-full text-right text-xs text-gray-400 hover:text-white flex justify-between px-1">
                  <span className="text-gray-600 truncate">{h.expression}</span>
                  <span className="text-indigo-400 ml-2">{h.result}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
