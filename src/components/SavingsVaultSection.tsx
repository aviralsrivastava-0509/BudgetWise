import React, { useState } from "react";
import { PiggyBank, Plus, ArrowDownRight, ArrowUpRight, ShieldCheck, TrendingUp, Sparkles, Trophy, X, HelpCircle } from "lucide-react";
import { SavingsGoal, GoalHistoryItem } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface SavingsVaultSectionProps {
  goals: SavingsGoal[];
  onAddGoal: (name: string, target: number, initialDeposit: number) => void;
  onUpdateGoalBalance: (goalId: string, type: "deposit" | "withdrawal", amount: number, notes?: string) => void;
  onDeleteGoal: (goalId: string) => void;
  currency: string;
}

export default function SavingsVaultSection({
  goals,
  onAddGoal,
  onUpdateGoalBalance,
  onDeleteGoal,
  currency
}: SavingsVaultSectionProps) {
  const [showNewGoalForm, setShowNewGoalForm] = useState(false);
  const [newGoalName, setNewGoalName] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState("");
  const [newGoalInitial, setNewGoalInitial] = useState("");

  // Deposit / Withdraw Popup Control state
  const [activeTransactionGoal, setActiveTransactionGoal] = useState<SavingsGoal | null>(null);
  const [transactionType, setTransactionType] = useState<"deposit" | "withdrawal">("deposit");
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionNotes, setTransactionNotes] = useState("");

  // Overall statistics math
  const totalSaved = goals.reduce((acc, g) => acc + g.current, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.target, 0);
  const overallPercentage = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  // New goal submission
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalName.trim() || !newGoalTarget) return;

    const targetNum = parseFloat(newGoalTarget);
    const initialDepositNum = newGoalInitial ? parseFloat(newGoalInitial) : 0;

    onAddGoal(newGoalName.trim(), targetNum, initialDepositNum);
    
    // Reset inputs
    setNewGoalName("");
    setNewGoalTarget("");
    setNewGoalInitial("");
    setShowNewGoalForm(false);
  };

  // Deposit/Withdraw transaction action submission
  const handleBalanceTransactionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTransactionGoal || !transactionAmount) return;

    const amt = parseFloat(transactionAmount);
    if (isNaN(amt) || amt <= 0) return;

    // Safety checks for excessive withdrawal
    if (transactionType === "withdrawal" && amt > activeTransactionGoal.current) {
      alert("Insufficient Vault Reserves: You cannot withdraw more than this goals stored amount.");
      return;
    }

    onUpdateGoalBalance(activeTransactionGoal.id, transactionType, amt, transactionNotes.trim() || undefined);

    // reset
    setTransactionAmount("");
    setTransactionNotes("");
    setActiveTransactionGoal(null);
  };

  return (
    <div className="rounded-2xl border border-amber-500/20 dark:border-amber-500/30 bg-gradient-to-b from-amber-500/5 dark:from-amber-950/10 to-white/0 dark:to-slate-900 p-5 shadow-sm transition-colors duration-200">
      
      {/* 1. Header with Lock Vault Gold Icon */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-white shadow-lg shadow-amber-500/30">
            <PiggyBank className="h-6 w-6 stroke-[2.25]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="vault-section-title" className="font-sans text-lg font-bold text-slate-800 dark:text-slate-100">
                Golden Savings Vault
              </h2>
              <span className="flex items-center gap-0.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 font-mono text-[9px] font-extrabold text-amber-700 dark:text-amber-400 tracking-wider">
                <ShieldCheck className="h-3 w-3" /> DIRECT SECURE
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Emotional lockboxes completely separate from operational cash checking flow balance
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNewGoalForm(!showNewGoalForm)}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600 focus:outline-none cursor-pointer self-start shadow-md shadow-amber-500/15"
        >
          <Plus className="h-4 w-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* 2. Overall Vault Progress KPIs Block */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3 border border-amber-500/15 dark:border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20 rounded-2xl p-4">
        <div className="flex flex-col">
          <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Total Vault Reserves
          </span>
          <p className="font-mono text-2xl font-black text-amber-600 dark:text-amber-500">
            {currency}{totalSaved.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="flex flex-col">
          <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Combined Target Goal
          </span>
          <p className="font-mono text-2xl font-black text-slate-700 dark:text-slate-300">
            {currency}{totalTarget.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Fulfillment Status
            </span>
            <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-500">
              {overallPercentage.toFixed(1)}%
            </span>
          </div>
          {/* ProgressBar */}
          <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-950 rounded-lg overflow-hidden p-0.5 border border-slate-200 dark:border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-sm transition-all duration-500"
              style={{ width: `${Math.min(100, overallPercentage)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. New Goal Inline sliding Form */}
      <AnimatePresence>
        {showNewGoalForm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="mb-6 rounded-2xl border border-amber-500/20 dark:border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/10 p-4"
          >
            <div className="flex items-center justify-between border-b pb-2 mb-3 border-amber-100/40 dark:border-amber-900/40">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Allocate Safe Deposit Target
              </span>
              <button
                type="button"
                onClick={() => setShowNewGoalForm(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Goal Label / Asset Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., MacBook M4, Goa Staycation"
                  value={newGoalName}
                  onChange={(e) => setNewGoalName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Target Amount ({currency})</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="2500"
                  value={newGoalTarget}
                  onChange={(e) => setNewGoalTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Initial Deposit Stack (Optional)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={newGoalInitial}
                  onChange={(e) => setNewGoalInitial(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="md:col-span-3 flex justify-end gap-2.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewGoalForm(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer shadow-sm shadow-amber-500/10"
                >
                  Spawn Goal
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Vault Grid goals items */}
      {goals.length === 0 ? (
        <div className="flex h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-amber-200 dark:border-amber-900 bg-amber-50/5 dark:bg-amber-950/5 text-slate-500">
          <PiggyBank className="h-8 w-8 text-amber-400 animate-bounce mb-2" />
          <p className="font-sans text-xs font-bold text-slate-700 dark:text-slate-300">All Lock Safes empty.</p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">Launch a new custom goal to safehouses your cash reserves!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {goals.map((goal) => {
            const pct = goal.target > 0 ? (goal.current / goal.target) * 100 : 0;
            const isCompleted = goal.current >= goal.target;

            return (
              <div
                key={goal.id}
                className={`relative flex flex-col justify-between rounded-2xl border bg-white dark:bg-slate-900 p-4.5 shadow-sm transition hover:shadow-md ${
                  isCompleted 
                    ? "border-emerald-250 dark:border-emerald-900 bg-gradient-to-b from-emerald-50/10 dark:from-emerald-950/25 to-white dark:to-slate-900" 
                    : "border-slate-100 dark:border-slate-800/80"
                }`}
              >
                {/* Visual Lock/Complete indicators */}
                {isCompleted && (
                  <div className="absolute top-3.5 right-3.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-400">
                    <Trophy className="h-3 w-3 stroke-[2.5]" />
                  </div>
                )}

                <div>
                  <div className="mb-1 flex items-baseline justify-between pr-5">
                    <h3 className="font-sans text-xs font-extrabold text-slate-800 dark:text-slate-100 tracking-wide truncate">
                      {goal.name}
                    </h3>
                  </div>

                  {/* Financial Values display */}
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <div>
                      <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">
                        {currency}{goal.current.toLocaleString()}
                      </span>
                      <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500 font-bold block">
                        Saved Target: {currency}{goal.target.toLocaleString()}
                      </span>
                    </div>
                    <span className={`font-mono text-xs font-black ${isCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400'}`}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  {/* Vault goal progress line */}
                  <div className="mb-4 h-2 w-full roned-lg bg-slate-100 dark:bg-slate-950 rounded-md overflow-hidden border border-slate-200 dark:border-slate-800/80 p-0.5">
                    <div
                      className={`h-full rounded-xs transition-all duration-300 ${
                        isCompleted ? "bg-emerald-500" : "bg-gradient-to-r from-yellow-400 to-amber-500"
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                {/* Micro Actions panel */}
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-1.5 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTransactionType("withdrawal");
                      setActiveTransactionGoal(goal);
                    }}
                    disabled={goal.current <= 0}
                    className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850 text-[10px] font-bold text-slate-600 dark:text-slate-400 py-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowDownRight className="h-3 w-3 text-rose-500" />
                    <span>Withdraw</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTransactionType("deposit");
                      setActiveTransactionGoal(goal);
                    }}
                    className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 hover:bg-amber-500 text-[10px] font-extrabold text-amber-700 dark:text-amber-400 hover:text-white dark:hover:text-white py-1.5 cursor-pointer transition"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    <span>Deposit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Remove savings goal "${goal.name}"? Vault progress will be returned.`)) {
                        onDeleteGoal(goal.id);
                      }
                    }}
                    className="text-slate-300 dark:text-slate-600 hover:text-rose-500 p-1 rounded transition cursor-pointer"
                    title="Remove goal"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* 5. Deposit / Withdrawal Floating Transaction Dialog Modals */}
      <AnimatePresence>
        {activeTransactionGoal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl text-slate-800 dark:text-slate-100"
            >
              <div className="flex items-center justify-between border-b pb-3 mb-4 border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Vault Safe: {transactionType === "deposit" ? "Deposit Reserves" : "Withdraw Cash"}
                  </h3>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase font-mono mt-0.5">
                    Target: {activeTransactionGoal.name}
                  </p>
                </div>
                <button
                  onClick={() => setActiveTransactionGoal(null)}
                  className="rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <form onSubmit={handleBalanceTransactionSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Reserve Value ({currency})
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-bold text-slate-400 dark:text-slate-600">
                      {currency}
                    </span>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      placeholder="50.00"
                      value={transactionAmount}
                      onChange={(e) => setTransactionAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2.5 pl-7 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-905 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Transaction Stamp Note / Motivation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., allocation from Freelance bonus, rent money pull"
                    value={transactionNotes}
                    onChange={(e) => setTransactionNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-905 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-650"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTransactionGoal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel Action
                  </button>
                  <button
                    type="submit"
                    className={`rounded-xl px-5 py-2 text-xs font-semibold text-white shadow-md cursor-pointer ${
                      transactionType === "deposit"
                        ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/10"
                        : "bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-500 shadow-purple-600/10"
                    }`}
                  >
                    Authenticate {transactionType === "deposit" ? "Deposit" : "Withdrawal"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
