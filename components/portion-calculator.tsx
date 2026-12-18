"use client";

import { useRef, useState } from "react";

import type { PortionCalculatorCopy } from "@/lib/guides";

type Row = { id: number; name: string; energy: string; weight: string };

function readAmount(input: string) {
  const raw = input.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return NaN;
  return Number(raw);
}

export default function PortionCalculator({ copy, locale }: { copy: PortionCalculatorCopy; locale: string }) {
  const [rows, setRows] = useState<Row[]>([
    { id: 1, name: copy.yogurt, energy: "60", weight: "150" },
    { id: 2, name: copy.oats, energy: "380", weight: "40" },
  ]);
  const nextId = useRef(3);
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const total = rows.reduce((sum, row) => sum + readAmount(row.energy) * readAmount(row.weight) / 100, 0);
  const fieldClass = "mt-1 w-full rounded-lg border border-white/30 bg-[#17151e] px-3 py-2 text-base text-white";

  function update(id: number, field: "name" | "energy" | "weight", value: string) {
    setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
  }

  function addRow() {
    const row = { id: nextId.current++, name: "", energy: "", weight: "" };
    setRows(current => [...current, row]);
  }

  return (
    <section id="portion-calculator" aria-labelledby="portion-heading" className="mt-10 scroll-mt-6 rounded-2xl border border-white/15 p-5 sm:p-7">
      <h2 id="portion-heading" className="text-2xl font-bold">{copy.heading}</h2>
      <p className="mt-3 leading-7 text-white/80">{copy.formula}</p>
      <p className="mt-2 text-sm leading-6 text-white/70">{copy.example}</p>
      <noscript><p className="mt-3">{copy.noScript}</p></noscript>
      <div className="mt-5 space-y-4 [@media(scripting:none)]:hidden">
        {rows.map((row, index) => (
          <fieldset key={row.id} className="grid gap-3 border-t border-white/15 pt-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <legend className="sr-only">{copy.ingredient} {index + 1}</legend>
            <label className="min-w-0 text-sm">{copy.ingredient}
              <input className={fieldClass} value={row.name} onChange={event => update(row.id, "name", event.target.value)} />
            </label>
            <label className="min-w-0 text-sm">{copy.energy}
              <input className={fieldClass} inputMode="decimal" value={row.energy} onChange={event => update(row.id, "energy", event.target.value)} />
            </label>
            <label className="min-w-0 text-sm">{copy.weight}
              <input className={fieldClass} inputMode="decimal" value={row.weight} onChange={event => update(row.id, "weight", event.target.value)} />
            </label>
            <button type="button" disabled={rows.length === 1} aria-label={`${copy.remove} · ${row.name || index + 1}`}
              onClick={() => setRows(current => current.filter(item => item.id !== row.id))}
              className="justify-self-start py-2 text-sm text-white/70 underline disabled:opacity-40">{copy.remove}</button>
          </fieldset>
        ))}
        <button type="button" onClick={addRow} className="rounded-lg border border-[#B9A1FF] px-4 py-2 text-sm font-semibold text-[#D4C6FF]">{copy.add}</button>
        <p className="border-t border-white/15 pt-4 font-semibold" aria-live="polite" aria-atomic="true">
          {Number.isFinite(total) ? `${copy.total} · ${format.format(total)} kcal` : copy.incomplete}
        </p>
      </div>
    </section>
  );
}
