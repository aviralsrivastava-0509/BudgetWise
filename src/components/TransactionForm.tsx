import React, { useState } from "react";
import { Plus, Tag, HelpCircle, AlertCircle, Sparkles, Check, X, Palette } from "lucide-react";
import { Transaction, CustomCategory } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface TransactionFormProps {
  categories: CustomCategory[];
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  onAddCustomCategory: (cat: Omit<CustomCategory, "id">) => void;
  currency: string;
  isPro: boolean;
}

const PRESET_HEX_COLORS = [
  "#f97316", "#ef4444", "#f59e0b", "#3b82f6", "#a855f7", "#ec4899", 
  "#06b6d4", "#10b981", "#84cc16", "#0f766e", "#e11d48", "#4f46e5"
];

export default function TransactionForm({
  categories,
  onAddTransaction,
  onAddCustomCategory,
  currency,
  isPro
}: TransactionFormProps) {
  const [activeTab, setActiveTab] = useState<"expense" | "income">("expense");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  
  // Custom category creation sub-state
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("#a855f7");

  // Restrict to last 6 months
  const minDateLimit = React.useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return d.toISOString().split("T")[0];
  }, []);

  // Form submission handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !amount || !category) return;

    onAddTransaction({
      name: name.trim(),
      amount: parseFloat(parseFloat(amount).toFixed(2)),
      type: activeTab,
      category,
      date,
      notes: notes.trim() || undefined
    });

    // Reset fields
    setName("");
    setAmount("");
    setNotes("");
  };

  // Custom Category Submission
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    // Standard business rule check: restrict custom categories to PRO users if doing tiering
    if (!isPro) {
      alert("Custom categories require BudgetWise PRO. Click 'FREE TIER' in the header to activate instantly!");
      return;
    }

    onAddCustomCategory({
      name: newCatName.trim(),
      color: newCatColor,
      iconName: activeTab === "expense" ? "Tag" : "TrendingUp",
      type: activeTab
    });

    // Select the newly added category and close helper
    setCategory(newCatName.trim());
    setNewCatName("");
    setShowAddCategory(false);
  };

  // Filter categories by type
  const activeCategories = categories.filter((c) => c.type === activeTab);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm max-w-full text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <div className="mb-4 flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
        <h2 id="tracker-action-header" className="font-sans text-base font-bold text-slate-800 dark:text-slate-100">
          Book Transaction
        </h2>
        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 font-semibold tracking-wider uppercase">
          Realtime Record
        </span>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex rounded-lg bg-slate-100 dark:bg-slate-950 p-1">
        <button
          type="button"
          onClick={() => {
            setActiveTab("expense");
            setCategory("");
          }}
          className={`flex-1 rounded-md py-1.5 text-center text-xs font-semibold tracking-tight transition cursor-pointer ${
            activeTab === "expense"
              ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          Expense Entry
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("income");
            setCategory("");
          }}
          className={`flex-1 rounded-md py-1.5 text-center text-xs font-semibold tracking-tight transition cursor-pointer ${
            activeTab === "income"
              ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          Income Entry
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name / Payee */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1" htmlFor="tx-name">
            Transaction Name
          </label>
          <input
            id="tx-name"
            type="text"
            required
            placeholder={activeTab === "expense" ? "e.g., Weekly Vegetables" : "e.g., Paycheck Salary"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 transition focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
          />
        </div>

        {/* Row for Amount and Date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1" htmlFor="tx-amount">
              Amount ({currency})
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-xs font-semibold text-slate-400 dark:text-slate-550">
                {currency}
              </span>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="25.50"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 pl-7 pr-3 text-xs text-slate-800 dark:text-slate-100 transition focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1" htmlFor="tx-date">
              Date Record
            </label>
            <input
              id="tx-date"
              type="date"
              required
              min={minDateLimit}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 transition focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Category Selector */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400" htmlFor="tx-category">
              Allocated Category
            </label>
            <button
              type="button"
              onClick={() => setShowAddCategory(!showAddCategory)}
              className="group flex items-center gap-1 font-sans text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 cursor-pointer focus:outline-none"
            >
              <Plus className="h-2.5 w-2.5 group-hover:rotate-90 transition-transform" />
              <span>New Category</span>
            </button>
          </div>

          {/* Sliding sub-form for adding category */}
          <AnimatePresence>
            {showAddCategory && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-3.5 overflow-hidden rounded-xl border border-dashed border-purple-200 dark:border-purple-800 bg-purple-50/10 dark:bg-purple-950/10 p-3 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-purple-100/40 dark:border-purple-900/40 pb-1.5">
                  <div className="flex items-center gap-1">
                    <Palette className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Add Custom Category</span>
                  </div>
                  {!isPro && (
                    <span className="flex items-center gap-0.5 rounded-md bg-purple-500/10 px-1.5 py-0.5 text-[8px] font-extrabold text-purple-700 dark:text-purple-300">
                      PRO ONLY
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    required={showAddCategory}
                    placeholder="e.g., Gym, Pets, Subscriptions"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-purple-500 dark:focus:border-purple-500 focus:outline-none"
                  />
                  
                  {/* Hex choices */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PRESET_HEX_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewCatColor(color)}
                        style={{ backgroundColor: color }}
                        className={`h-5 w-5 rounded-full border-2 transition-transform cursor-pointer ${
                          newCatColor === color ? "border-slate-800 dark:border-slate-200 scale-110" : "border-white dark:border-slate-900"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAddCategory(false)}
                      className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="flex items-center gap-1 rounded-md bg-purple-600 dark:bg-purple-700 px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-purple-700 dark:hover:bg-purple-600 cursor-pointer shadow-sm shadow-purple-500/15"
                    >
                      <Check className="h-2.5 w-2.5" />
                      <span>Create</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <select
            id="tx-category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 transition focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
          >
            <option value="" disabled className="dark:bg-slate-900">-- Select Category --</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.name} className="dark:bg-slate-900">
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1" htmlFor="tx-notes">
            Optional Notes / Description (e.g. store location)
          </label>
          <input
            id="tx-notes"
            type="text"
            placeholder="e.g., purchased at supermarket"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-250 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 transition focus:border-purple-500 dark:focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-650"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className={`w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white transition cursor-pointer shadow-md ${
            activeTab === "expense"
              ? "bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-500 shadow-purple-600/10"
              : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10"
          }`}
        >
          <Plus className="h-4 w-4" />
          <span>Save {activeTab === "expense" ? "Expense" : "Income"} Entry</span>
        </button>
      </form>
    </div>
  );
}
