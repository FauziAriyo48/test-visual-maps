"use client";

import { useEffect, useState } from "react";

type Operator = "+" | "-" | "x" | "/";

const keys = ["C", "⌫", "%", "/", "7", "8", "9", "x", "4", "5", "6", "-", "1", "2", "3", "+", "±", "0", ",", "="];

const parseDisplay = (value: string) => Number(value.replace(",", "."));
const formatDisplay = (value: number) => String(Number(value.toPrecision(12))).replace(".", ",");

function calculate(left: number, right: number, operator: Operator) {
  switch (operator) {
    case "+": return left + right;
    case "-": return left - right;
    case "x": return left * right;
    case "/": return right === 0 ? null : left / right;
  }
}

export default function QuickCalculator() {
  const [open, setOpen] = useState(false);
  const [display, setDisplay] = useState("0");
  const [storedValue, setStoredValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [startNewNumber, setStartNewNumber] = useState(false);

  function press(key: string) {
    if (/^\d$/.test(key)) {
      setDisplay((current) => startNewNumber || current === "0" || current === "Error" ? key : current.length < 14 ? current + key : current);
      setStartNewNumber(false);
      return;
    }
    if (key === ",") {
      setDisplay((current) => startNewNumber || current === "Error" ? "0," : current.includes(",") ? current : current + ",");
      setStartNewNumber(false);
      return;
    }
    if (key === "C") {
      setDisplay("0"); setStoredValue(null); setOperator(null); setStartNewNumber(false);
      return;
    }
    if (key === "⌫") {
      setDisplay((current) => startNewNumber || current === "Error" ? "0" : current.length <= 1 || (current.length === 2 && current.startsWith("-")) ? "0" : current.slice(0, -1));
      setStartNewNumber(false);
      return;
    }
    if (key === "±") {
      setDisplay((current) => current === "0" || current === "Error" ? current : current.startsWith("-") ? current.slice(1) : `-${current}`);
      return;
    }
    if (key === "%") {
      const value = parseDisplay(display);
      setDisplay(Number.isFinite(value) ? formatDisplay(value / 100) : "Error");
      setStartNewNumber(true);
      return;
    }
    if (["+", "-", "x", "/"].includes(key)) {
      const nextOperator = key as Operator;
      const currentValue = parseDisplay(display);
      if (operator && storedValue !== null && !startNewNumber) {
        const result = calculate(storedValue, currentValue, operator);
        if (result === null || !Number.isFinite(result)) { setDisplay("Error"); setStoredValue(null); setOperator(null); setStartNewNumber(true); return; }
        setDisplay(formatDisplay(result));
        setStoredValue(result);
      } else {
        setStoredValue(currentValue);
      }
      setOperator(nextOperator);
      setStartNewNumber(true);
      return;
    }
    if (key === "=" && operator && storedValue !== null) {
      const result = calculate(storedValue, parseDisplay(display), operator);
      setDisplay(result === null || !Number.isFinite(result) ? "Error" : formatDisplay(result));
      setStoredValue(null); setOperator(null); setStartNewNumber(true);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === "." || event.key === ",") press(",");
      else if (event.key === "Backspace") press("⌫");
      else if (event.key === "Escape") setOpen(false);
      else if (event.key === "Enter" || event.key === "=") press("=");
      else if (event.key === "+") press("+");
      else if (event.key === "-") press("-");
      else if (event.key === "*" || event.key.toLowerCase() === "x") press("x");
      else if (event.key === "/") { event.preventDefault(); press("/"); }
      else if (event.key === "%") press("%");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <aside className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3">
      {open && (
        <section aria-label="Kalkulator" className="w-72 rounded-2xl border border-white/15 bg-[#101411] p-4 shadow-2xl shadow-black/50">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Kalkulator</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup kalkulator" className="rounded-md px-2 py-1 text-white/60 hover:bg-white/10">×</button>
          </div>
          <div className="mb-3 overflow-hidden rounded-xl bg-white/5 px-3 py-3 text-right">
            <p aria-live="polite" className="min-h-5 text-sm text-white/45 tabular-nums">
              {operator && storedValue !== null ? `${formatDisplay(storedValue)} ${operator}` : ""}
            </p>
            <output aria-live="polite" className="block truncate pt-1 text-3xl tabular-nums">{display}</output>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {keys.map((key) => (
              <button key={key} type="button" onClick={() => press(key)} className={`h-12 rounded-xl font-medium transition hover:brightness-110 ${key === "=" ? "bg-lime-300 text-black" : ["/", "x", "-", "+", "%", "C", "⌫", "±"].includes(key) ? "bg-white/15" : "bg-white/8 hover:bg-white/15"}`}>
                {key}
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-[10px] text-white/40">Ketik angka atau gunakan tombol di atas</p>
        </section>
      )}
      <button type="button" aria-expanded={open} aria-label={open ? "Tutup kalkulator" : "Buka kalkulator"} onClick={() => setOpen((value) => !value)} className="flex h-12 items-center gap-2 rounded-full border border-lime-200/30 bg-lime-300 px-5 font-semibold text-black shadow-lg shadow-black/30 transition hover:scale-105">
        <span aria-hidden="true">{open ? "×" : "▦"}</span>{open ? "Tutup" : "Kalkulator"}
      </button>
    </aside>
  );
}