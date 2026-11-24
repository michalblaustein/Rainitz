import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatMoneyInput, ExtraExpenseRow, ScheduleRow, formatCurrency, parseNum } from "../../lib/dealCalculator";

interface SectionCardProps {
  step: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function SectionCard({ step, title, subtitle, children }: SectionCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-black/8 p-5 sm:p-6 transition-shadow hover:shadow-sm">
      <div className="flex items-start gap-3 mb-4">
        <span className="w-7 h-7 rounded-full bg-babun-accent text-babun-primary font-display font-black text-sm flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
          {step}
        </span>
        <div>
          <h2 className="text-lg sm:text-xl font-display font-extrabold text-babun-primary leading-tight">
            {title}
          </h2>
          <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

interface FieldInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: "money" | "pct" | "int";
  hint?: string;
  placeholder?: string;
}

export function FieldInput({ id, label, value, onChange, type, hint, placeholder }: FieldInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (type === "money") {
      if (raw.trim() === "") {
        onChange("");
      } else {
        onChange(formatMoneyInput(raw));
      }
    } else {
      onChange(raw);
    }
  };

  const suffix = type === "money" ? "₪" : type === "pct" ? "%" : "";

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-sm font-bold text-babun-primary mb-1.5 leading-snug">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          onChange={handleChange}
          className={`w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base font-medium text-babun-primary tabular-nums transition-all focus:outline-none focus:border-babun-primary focus:ring-3 focus:ring-babun-accent/50 ${
            suffix ? "pl-9" : ""
          }`}
        />
        {suffix && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
            {suffix}
          </span>
        )}
      </div>
      {hint && <small className="text-xs text-zinc-500 mt-1.5 leading-snug">{hint}</small>}
    </div>
  );
}

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
  hint?: string;
}

export function SegmentedField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: SegmentedFieldProps<T>) {
  return (
    <div className="flex flex-col">
      <span className="text-sm font-bold text-babun-primary mb-1.5 leading-snug">{label}</span>
      <div className="flex rounded-xl border border-zinc-300 overflow-hidden bg-white p-0.5 gap-0.5">
        {options.map(([optVal, optLabel]) => {
          const isActive = value === optVal;
          return (
            <button
              key={optVal}
              type="button"
              onClick={() => onChange(optVal)}
              className={`flex-1 py-2 px-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-babun-primary text-babun-accent"
                  : "bg-transparent text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              {optLabel}
            </button>
          );
        })}
      </div>
      {hint && <small className="text-xs text-zinc-500 mt-1.5 leading-snug">{hint}</small>}
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
  hint?: string;
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  hint,
}: SelectFieldProps<T>) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-sm font-bold text-babun-primary mb-1.5 leading-snug">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm sm:text-base font-medium text-babun-primary transition-all focus:outline-none focus:border-babun-primary focus:ring-3 focus:ring-babun-accent/50 cursor-pointer"
      >
        {options.map(([optVal, optLabel]) => (
          <option key={optVal} value={optVal}>
            {optLabel}
          </option>
        ))}
      </select>
      {hint && <small className="text-xs text-zinc-500 mt-1.5 leading-snug">{hint}</small>}
    </div>
  );
}

interface ExtraRowsTableProps {
  titleCol: string;
  amountCol: string;
  monthCol?: string;
  rows: ExtraExpenseRow[];
  onChange: (rows: ExtraExpenseRow[]) => void;
  onAdd: () => void;
  addLabel: string;
}

export function ExtraRowsTable({
  titleCol,
  amountCol,
  monthCol,
  rows,
  onChange,
  onAdd,
  addLabel,
}: ExtraRowsTableProps) {
  const updateRow = (id: string, key: keyof ExtraExpenseRow, value: string) => {
    const formatted = key === "amount" && value.trim() !== "" ? formatMoneyInput(value) : value;
    onChange(rows.map((r) => (r.id === id ? { ...r, [key]: formatted } : r)));
  };

  const removeRow = (id: string) => {
    onChange(rows.filter((r) => r.id !== id));
  };

  return (
    <div className="mt-4">
      <div className="overflow-x-auto rounded-xl border border-zinc-200">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-babun-primary text-babun-accent text-right">
              <th className="py-2.5 px-3 font-bold">{titleCol}</th>
              <th className="py-2.5 px-3 font-bold w-32 sm:w-36">{amountCol}</th>
              {monthCol && <th className="py-2.5 px-3 font-bold w-24 sm:w-28">{monthCol}</th>}
              <th className="py-2.5 px-2 w-10" aria-label="מחיקה" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 bg-white">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-zinc-50/60 transition-colors">
                <td className="p-2">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => updateRow(row.id, "label", e.target.value)}
                    placeholder="תיאור..."
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-babun-primary focus:outline-none focus:border-babun-primary focus:ring-2 focus:ring-babun-accent/40"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={row.amount}
                    onChange={(e) => updateRow(row.id, "amount", e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-babun-primary tabular-nums focus:outline-none focus:border-babun-primary focus:ring-2 focus:ring-babun-accent/40"
                  />
                </td>
                {monthCol && (
                  <td className="p-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.month ?? ""}
                      onChange={(e) => updateRow(row.id, "month", e.target.value)}
                      placeholder="0"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-babun-primary tabular-nums focus:outline-none focus:border-babun-primary focus:ring-2 focus:ring-babun-accent/40"
                    />
                  </td>
                )}
                <td className="p-2 text-center">
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="מחיקה"
                    aria-label="מחיקת שורה"
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={monthCol ? 4 : 3}
                  className="py-3 px-3 text-center text-xs text-zinc-400"
                >
                  אין רשומות נוספות כרגע
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-3.5 py-2 text-xs sm:text-sm font-bold text-zinc-700 hover:border-babun-primary hover:text-babun-primary hover:bg-zinc-50 transition-colors cursor-pointer"
      >
        <Plus size={15} />
        <span>{addLabel}</span>
      </button>
    </div>
  );
}

interface ScheduleTableProps {
  rows: ScheduleRow[];
  contractPrice: number;
  onChange: (rows: ScheduleRow[]) => void;
  onAdd: () => void;
}

export function ScheduleTable({ rows, contractPrice, onChange, onAdd }: ScheduleTableProps) {
  const updateRow = (id: string, key: "month" | "pct", value: string) => {
    onChange(rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  };

  const removeRow = (id: string) => {
    onChange(rows.filter((r) => r.id !== id));
  };

  return (
    <div className="mt-4">
      <div className="overflow-x-auto rounded-xl border border-zinc-200">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-babun-primary text-babun-accent text-right">
              <th className="py-2.5 px-3 font-bold">חודש התשלום</th>
              <th className="py-2.5 px-3 font-bold">אחוז מהמחיר</th>
              <th className="py-2.5 px-3 font-bold">סכום</th>
              <th className="py-2.5 px-2 w-10" aria-label="מחיקה" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 bg-white">
            {rows.map((row) => {
              const amount = row.pct.trim() ? (parseNum(row.pct) / 100) * contractPrice : null;
              return (
                <tr key={row.id} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="p-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.month}
                      onChange={(e) => updateRow(row.id, "month", e.target.value)}
                      placeholder="0"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-babun-primary tabular-nums focus:outline-none focus:border-babun-primary focus:ring-2 focus:ring-babun-accent/40"
                    />
                  </td>
                  <td className="p-2">
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={row.pct}
                        onChange={(e) => updateRow(row.id, "pct", e.target.value)}
                        placeholder="0"
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 pl-7 text-sm text-babun-primary tabular-nums focus:outline-none focus:border-babun-primary focus:ring-2 focus:ring-babun-accent/40"
                      />
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                        %
                      </span>
                    </div>
                  </td>
                  <td className="p-2 font-bold text-babun-primary tabular-nums whitespace-nowrap" dir="ltr">
                    <span className="block text-right">
                      {amount !== null ? formatCurrency(amount) : "—"}
                    </span>
                  </td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="מחיקה"
                      aria-label="מחיקת תשלום"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-3 px-3 text-center text-xs text-zinc-400">
                  אין תשלומים בלוח כרגע — לחצו על &quot;עוד תשלום&quot; להוספה
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-3.5 py-2 text-xs sm:text-sm font-bold text-zinc-700 hover:border-babun-primary hover:text-babun-primary hover:bg-zinc-50 transition-colors cursor-pointer"
      >
        <Plus size={15} />
        <span>עוד תשלום</span>
      </button>
    </div>
  );
}

export function InfoCallout({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "warning";
}) {
  const styles =
    variant === "warning"
      ? "bg-red-50 border-red-200 text-red-800"
      : variant === "success"
      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
      : "bg-[#fffce0] border-[#efe27a] text-zinc-800";

  return (
    <div className={`mt-3 rounded-xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${styles}`}>
      {children}
    </div>
  );
}
