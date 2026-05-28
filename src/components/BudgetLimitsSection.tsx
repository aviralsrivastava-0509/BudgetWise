import React, { useState, useMemo } from "react";
import { BudgetLimit, Transaction, CustomCategory } from "../types";
import { ShieldAlert, AlertTriangle, CheckCircle, Flame, Plus, X, Pencil, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface BudgetLimitsSectionProps {
  limits: BudgetLimit[];
  transactions: Transaction[];
  categories: CustomCategory[];
  currency: string;
  onSetLimit: (category: string, limit: number) => void;
  onRemoveLimit: (category: string) => void;
}

export default function BudgetLimitsSection({
  limits,
  transactions,
  categories,
  currency,
  onSetLimit,
  onRemoveLimit
}: BudgetLimitsSectionProps) {
  const [showAddLimitForm, setShowAddLimitForm] = useState(false);
  const [limitCategory, setLimitCategory] = useState("");
  const [limitValue, setLimitValue] = useState("");

  // 1. CALCULATE ACTUAL SPENDING BY CATEGORY FOR THE CURRENT MONTH ONLY
  const currentMonthExpenses = useMemo(() => {
    const expenseMap: { [category: string]: number } = {};
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth(); // 0-11

    transactions.forEach((tx) => {
      if (tx.type !== "expense") return;

      const txDate = new Date(tx.date + "T00:00:00");
      if (txDate.getFullYear() === curYear && txDate.getMonth() === curMonth) {
        if (!expenseMap[tx.category]) {
          expenseMap[tx.category] = 0;
        }
        expenseMap[tx.category] += tx.amount;
      }
    });

    return expenseMap;
  }, [transactions]);

  // Handle budget goal submission
  const handleSubmitLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!limitCategory || !limitValue) return;

    const limitNum = parseFloat(limitValue);
    if (isNaN(limitNum) || limitNum <= 0) return;

    onSetLimit(limitCategory, limitNum);
    
    // reset
    setLimitValue("");
    setShowAddLimitForm(false);
  };

  // List of expense category names that do not already have limits configured
  const expandableCategories = categories
    .filter((c) => c.type === "expense")
    .map((c) => c.name)
    .filter((name) => !limits.some((l) => l.category.toLowerCase() === name.toLowerCase()));

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors duration-200">
      
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 id="budget-limits-title" className="font-sans text-base font-bold text-slate-800 dark:text-slate-100">
            Category Budget Limits & Alerts
          </h2>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Track active limits for the current calendar month. Alerts trigger dynamically based on actual spend.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddLimitForm(!showAddLimitForm)}
          className="flex items-center gap-1 self-start rounded-lg bg-purple-600 hover:bg-purple-700 px-3.5 py-1.5 text-xs font-bold text-white transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Configure Budget</span>
        </button>
      </div>

      {/* Slide-out limits form */}
      <AnimatePresence>
        {showAddLimitForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-5 overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200/60 dark:border-slate-800"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 mb-3">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-purple-500 h-3.5 w-3.5 animate-pulse" /> Apply Spending Budgets
              </span>
              <button onClick={() => setShowAddLimitForm(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitLimit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Target Expense Category</label>
                <select
                  required
                  value={limitCategory}
                  onChange={(e) => setLimitCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                >
                  <option value="" disabled>-- Select Category --</option>
                  {categories.filter(c => c.type === "expense").map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} {limits.some(l => l.category === c.name) ? "(Edit budget)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Monthly Spending Limit ({currency})</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 500"
                  value={limitValue}
                  onChange={(e) => setLimitValue(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-end justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddLimitForm(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-purple-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-purple-700 cursor-pointer shadow-sm transition"
                >
                  Apply Limit
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live budgets monitor rows */}
      {limits.length === 0 ? (
        <div className="flex h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/50 dark:bg-slate-950/20">
          <CheckCircle className="h-7 w-7 text-emerald-500 dark:text-emerald-400 mb-1.5" />
          <p className="font-sans text-xs font-bold text-slate-700 dark:text-slate-300">No category limits set.</p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">Add spending thresholds to monitor category spikes!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {limits.map((lim) => {
            const actual = currentMonthExpenses[lim.category] || 0;
            const pct = lim.limit > 0 ? (actual / lim.limit) * 100 : 0;
            
            // Determine Alert level states
            let alertState: "normal" | "warning" | "alert" = "normal";
            if (pct >= 100) {
              alertState = "alert";
            } else if (pct >= 80) {
              alertState = "warning";
            }

            return (
              <div key={lim.category} className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-4 transition-all duration-200 hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950/40">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {/* Bullet representation */}
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: categories.find(c => c.name === lim.category)?.color || "#94a3b8" }} />
                    <span className="font-sans font-bold text-xs text-slate-800 dark:text-slate-200">{lim.category}</span>
                  </div>

                  {/* Actions (Edit / Delete) */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLimitCategory(lim.category);
                        setLimitValue(lim.limit.toString());
                        setShowAddLimitForm(true);
                      }}
                      className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 p-1 rounded transition cursor-pointer"
                      title="Edit threshold"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveLimit(lim.category)}
                      className="text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 p-1 rounded transition cursor-pointer"
                      title="Remove threshold"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress parameters */}
                <div className="flex items-baseline justify-between mb-1.5 font-sans">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Spent <strong className="font-mono text-slate-800 dark:text-slate-200">{currency}{Math.round(actual)}</strong> of {currency}{lim.limit}
                  </div>
                  <span className={`font-mono text-xs font-black ${
                    alertState === "alert" ? "text-rose-600 dark:text-rose-400 animate-pulse" : alertState === "warning" ? "text-amber-500 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}>
                    {Math.round(pct)}% Used
                  </span>
                </div>

                {/* Main Progress Bar */}
                <div className="relative h-2.5 w-full bg-slate-100 dark:bg-slate-950 rounded-lg overflow-hidden border border-slate-200/50 dark:border-slate-800">
                  <div
                    className={`h-full rounded-xs transition-all duration-300 ${
                      alertState === "alert"
                        ? "bg-rose-500"
                        : alertState === "warning"
                        ? "bg-amber-400"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>

                {/* Dynamic alert notices */}
                <AnimatePresence>
                  {alertState === "alert" && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40 px-3 py-1.5 text-[10px] font-semibold"
                    >
                      <Flame className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                      <span>RED ALERT: Budget overdrawn by {currency}{Math.round(actual - lim.limit)} on {lim.category}! Cool down spending.</span>
                    </motion.div>
                  )}
                  {alertState === "warning" && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40 px-3 py-1.5 text-[10px] font-semibold"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 fill-amber-500 animate-bounce" />
                      <span>CAUTION WARNING: Spending exceeds 80% on {lim.category}. Available: {currency}{Math.round(lim.limit - actual)}.</span>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
