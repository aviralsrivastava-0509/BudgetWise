import React, { useState, useEffect, useMemo } from "react";
import Navbar from "./components/Navbar";
import TransactionForm from "./components/TransactionForm";
import DashboardCharts from "./components/DashboardCharts";
import SavingsVaultSection from "./components/SavingsVaultSection";
import BudgetLimitsSection from "./components/BudgetLimitsSection";
import { Profile, Transaction, SavingsGoal, BudgetLimit, CustomCategory, UserFinancialState, GoalHistoryItem } from "./types";
import { DEFAULT_PROFILES, loadFinancialState, saveFinancialState, exportToCSV, printReportToPDF, DEFAULT_CATEGORIES } from "./utils";
import { 
  DollarSign, TrendingUp, TrendingDown, PiggyBank, Search, 
  Trash2, ShieldAlert, FileSpreadsheet, Printer, Sparkles, LogIn,
  Filter, Calendar, ChevronDown, CheckCircle, Info, Lock, Settings, X, User, History
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Load Customizable single user profile (fallback is linked to 'user-1' for back-compat)
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = localStorage.getItem("budgetwise_user_profile");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved profile", e);
      }
    }
    return {
      id: "user-1",
      name: "Alex Rivera",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Alex",
      currency: "$",
      createdAt: "2026-05-01"
    };
  });

  // Forced Dark Theme - Light theme is removed entirely
  const [theme] = useState<"dark">("dark");

  useEffect(() => {
    document.documentElement.classList.add("dark");
    localStorage.setItem("budgetwise-theme", "dark");
  }, []);

  // Settings Modal State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsActiveTab, setSettingsActiveTab] = useState<"profile" | "history">("profile");

  // Temporary settings edit states
  const [tempProfileName, setTempProfileName] = useState("");
  const [tempProfileCurrency, setTempProfileCurrency] = useState("");
  const [tempAvatarSeed, setTempAvatarSeed] = useState("");

  useEffect(() => {
    if (showSettingsModal) {
      setTempProfileName(profile.name);
      setTempProfileCurrency(profile.currency);
      const urlSeed = profile.avatar.match(/seed=([^&]+)/);
      setTempAvatarSeed(urlSeed ? decodeURIComponent(urlSeed[1]) : profile.name);
    } else {
      setConfirmReset(false);
    }
  }, [showSettingsModal, profile]);

  // Account Reset states & timer
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (confirmReset) {
      const timer = setTimeout(() => {
        setConfirmReset(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmReset]);

  // Entire user state configuration
  const [financialState, setFinancialState] = useState<UserFinancialState>(() => loadFinancialState(profile.id));

  // Loading state when profile switches (no longer needed, kept as placeholder/safety)
  const [switchingProfile, setSwitchingProfile] = useState(false);

  // Filter & Search states for the Transaction List
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "amount-desc" | "amount-asc">("date-desc");

  // Success Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Profile setup handler
  const handleUpdateProfile = (updated: Profile) => {
    setProfile(updated);
    localStorage.setItem("budgetwise_user_profile", JSON.stringify(updated));
    showToast(`Saved profile setup for ${updated.name}`);
  };

  // Master Reset Account Function
  const handleResetAccount = () => {
    // 1. Clear relevant localStorage state
    localStorage.removeItem("budgetwise_user_profile");
    localStorage.removeItem(`budgetwise_state_user-1`);
    localStorage.removeItem(`budgetwise_state_${profile.id}`);
    
    // 2. Clear other budgetwise caches to start 100% fresh
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith("budgetwise_") || key.startsWith("budgetwise-"))) {
        localStorage.removeItem(key);
        i--; // Adjust index search
      }
    }

    // 3. Re-initialize Profile to default
    const freshProfile: Profile = {
      id: "user-1",
      name: "Alex Rivera",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Alex",
      currency: "$",
      createdAt: new Date().toISOString().split("T")[0]
    };
    setProfile(freshProfile);
    localStorage.setItem("budgetwise_user_profile", JSON.stringify(freshProfile));

    // 4. Re-initialize Financial State block with absolutely empty data
    setFinancialState({
      userId: "user-1",
      transactions: [],
      customCategories: DEFAULT_CATEGORIES,
      budgetLimits: [],
      savingsGoals: [],
      isPro: true,
      theme: "light"
    });
    
    // 5. Update edit forms
    setTempProfileName("Alex Rivera");
    setTempProfileCurrency("$");
    setTempAvatarSeed("Alex");

    // 6. Close setting modal & show toast
    setShowSettingsModal(false);
    setConfirmReset(false);
    showToast("🧹 Ledger reset successfully! Started fresh.");
  };

  // Safe State update & immediate localStorage replication helper
  const updateState = (updater: (prev: UserFinancialState) => UserFinancialState) => {
    setFinancialState((prev) => {
      const next = updater(prev);
      saveFinancialState(next);
      return next;
    });
  };

  // Helper helper to show brief flash toast message
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Core Actions:
  // Toggle Pro premium status in Navbar
  const handleTogglePro = () => {
    const isNowPro = !financialState.isPro;
    updateState((prev) => ({
      ...prev,
      isPro: isNowPro
    }));
    showToast(isNowPro ? "BudgetWise PRO activated! All caps lifted." : "Returned to FREE limited sandbox.");
  };

  // Transaction bookings
  const handleAddTransaction = (newTx: Omit<Transaction, "id">) => {
    const freshTx: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`
    };

    updateState((prev) => ({
      ...prev,
      transactions: [freshTx, ...prev.transactions]
    }));
    
    showToast(`Saved transaction: "${newTx.name}"`);

    // Check budget goals crossing alerts instantly
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const currentMonthTx = financialState.transactions.filter(t => {
      const d = new Date(t.date + "T00:00:00");
      return t.type === "expense" && d.getFullYear() === curYear && d.getMonth() === curMonth;
    });

    const matchedBudget = financialState.budgetLimits.find(
      l => l.category.toLowerCase() === newTx.category.toLowerCase()
    );

    if (matchedBudget && newTx.type === "expense") {
      const currentCategorySpend = currentMonthTx
        .filter(t => t.category.toLowerCase() === newTx.category.toLowerCase())
        .reduce((sum, t) => sum + t.amount, 0) + newTx.amount;

      if (currentCategorySpend >= matchedBudget.limit) {
        showToast(`💥 RED ALERT: Crossed Monthly budget threshold on ${newTx.category}!`);
      } else if (currentCategorySpend >= matchedBudget.limit * 0.8) {
        showToast(`⚠️ WARNING: Spent 80% of monthly allocation on ${newTx.category}.`);
      }
    }
  };

  const handleDeleteTransaction = (id: string) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id)
    }));
    showToast("Transaction record removed.");
  };

  // Custom Category additions
  const handleAddCustomCategory = (newCat: Omit<CustomCategory, "id">) => {
    const freshCat: CustomCategory = {
      ...newCat,
      id: `cat-${Date.now()}`
    };
    updateState((prev) => ({
      ...prev,
      customCategories: [...prev.customCategories, freshCat]
    }));
    showToast(`Added custom category "${newCat.name}"`);
  };

  // Set Budget thresholds
  const handleSetLimit = (category: string, limit: number) => {
    updateState((prev) => {
      const filtered = prev.budgetLimits.filter((l) => l.category.toLowerCase() !== category.toLowerCase());
      return {
        ...prev,
        budgetLimits: [...filtered, { category, limit }]
      };
    });
    showToast(`Allocated category budget for ${category}: ${profile.currency}${limit}`);
  };

  const handleRemoveLimit = (category: string) => {
    updateState((prev) => ({
      ...prev,
      budgetLimits: prev.budgetLimits.filter((l) => l.category.toLowerCase() !== category.toLowerCase())
    }));
    showToast(`Deleted spending threshold on ${category}`);
  };

  // Vault Management
  const handleAddGoal = (name: string, target: number, initialDeposit: number) => {
    const newGoalId = `goal-${Date.now()}`;
    const newGoal: SavingsGoal = {
      id: newGoalId,
      name,
      target,
      current: initialDeposit,
      createdAt: new Date().toISOString().split("T")[0],
      history: initialDeposit > 0 ? [{
        id: `g-hist-${Date.now()}`,
        type: "deposit",
        amount: initialDeposit,
        date: new Date().toISOString().split("T")[0],
        notes: "Vault initialized deposit"
      }] : []
    };

    updateState((prev) => ({
      ...prev,
      savingsGoals: [...prev.savingsGoals, newGoal]
    }));
    showToast(`Goal box launched: "${name}"`);
  };

  const handleUpdateGoalBalance = (goalId: string, type: "deposit" | "withdrawal", amount: number, notes?: string) => {
    updateState((prev) => {
      const updatedGoals = prev.savingsGoals.map((g) => {
        if (g.id !== goalId) return g;
        
        const change = type === "deposit" ? amount : -amount;
        const newBalance = Math.max(0, g.current + change);
        
        const newHistoryItem: GoalHistoryItem = {
          id: `g-hist-${Date.now()}`,
          type,
          amount,
          date: new Date().toISOString().split("T")[0],
          notes: notes || (type === "deposit" ? "Cash Stashed" : "Reserves Withdrawn")
        };

        return {
          ...g,
          current: parseFloat(newBalance.toFixed(2)),
          history: [newHistoryItem, ...g.history]
        };
      });

      return {
        ...prev,
        savingsGoals: updatedGoals
      };
    });
    showToast(`Vault adjusted: ${type === "deposit" ? "Deposited" : "Withdrew"} ${profile.currency}${amount}`);
  };

  const handleDeleteGoal = (goalId: string) => {
    updateState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalId)
    }));
    showToast("Goal box decommissioned.");
  };

  // ----------------------------------------------------
  // BUSINESS LAYER: CALCULATION & TIER CONSTRAINTS
  // ----------------------------------------------------
  // 1. Slice transactions chronologically: 
  // - Premium Pro sandbox users can view previous 6 months of history only
  // - Free sandbox users can view last 30 days only
  const baselineTransactions = useMemo(() => {
    // 6-month hard restriction rule (each person can access history to previous 6 months only)
    const sixMonthsLimit = new Date();
    sixMonthsLimit.setMonth(sixMonthsLimit.getMonth() - 6);
    sixMonthsLimit.setHours(0, 0, 0, 0);

    const sixMonthsFiltered = financialState.transactions.filter((tx) => {
      const txDate = new Date(tx.date + "T00:00:00");
      return txDate >= sixMonthsLimit;
    });

    if (financialState.isPro) {
      return sixMonthsFiltered;
    }
    
    // Free Mode: Filter to last 30 days ONLY
    const dateLimit = new Date();
    dateLimit.setDate(dateLimit.getDate() - 30);
    
    return sixMonthsFiltered.filter((tx) => {
      const txDate = new Date(tx.date + "T00:00:00");
      return txDate >= dateLimit;
    });
  }, [financialState.transactions, financialState.isPro]);

  // Combined Checking Outflows summary values (Vaults are strictly isolated!)
  const checkingIncome = useMemo(() => {
    return baselineTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [baselineTransactions]);

  const checkingExpense = useMemo(() => {
    return baselineTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [baselineTransactions]);

  const checkingBalance = checkingIncome - checkingExpense;

  // Monthly Outflow specific to current calendar month (Current Month Checking flow)
  const monthlyOutflow = useMemo(() => {
    const now = new Date();
    const cy = now.getFullYear();
    const cm = now.getMonth();
    return financialState.transactions
      .filter((t) => {
        if (t.type !== "expense") return false;
        const d = new Date(t.date + "T00:00:00");
        return d.getFullYear() === cy && d.getMonth() === cm;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  }, [financialState.transactions]);

  // Combined Vaults Deposit totals
  const totalVaultSavings = useMemo(() => {
    return financialState.savingsGoals.reduce((sum, g) => sum + g.current, 0);
  }, [financialState.savingsGoals]);

  // Number of budgets that are currently over their limit this month
  const activeBudgetAlertsCount = useMemo(() => {
    const now = new Date();
    const cy = now.getFullYear();
    const cm = now.getMonth();
    
    // Sum spent per category this month
    const curMonthSpend: { [cat: string]: number } = {};
    financialState.transactions.forEach((tx) => {
      if (tx.type !== "expense") return;
      const d = new Date(tx.date + "T00:00:00");
      if (d.getFullYear() === cy && d.getMonth() === cm) {
        curMonthSpend[tx.category] = (curMonthSpend[tx.category] || 0) + tx.amount;
      }
    });

    // Match with user thresholds
    return financialState.budgetLimits.filter((lim) => {
      const actual = curMonthSpend[lim.category] || 0;
      return actual >= lim.limit;
    }).length;
  }, [financialState.transactions, financialState.budgetLimits]);

  // Filtering transactions for visual render grid
  const filteredTransactions = useMemo(() => {
    return baselineTransactions
      .filter((tx) => {
        // Query check
        const matchSearch = tx.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (tx.notes && tx.notes.toLowerCase().includes(searchQuery.toLowerCase()));
        // Category check
        const matchCategory = filterCategory === "all" || tx.category === filterCategory;
        // Type check
        const matchType = filterType === "all" || tx.type === filterType;
        
        return matchSearch && matchCategory && matchType;
      })
      .sort((a, b) => {
        if (sortBy === "date-desc") return b.date.localeCompare(a.date);
        if (sortBy === "date-asc") return a.date.localeCompare(b.date);
        if (sortBy === "amount-desc") return b.amount - a.amount;
        if (sortBy === "amount-asc") return a.amount - a.amount;
        return 0;
      });
  }, [baselineTransactions, searchQuery, filterCategory, filterType, sortBy]);

  // Truncate function for layout ease
  const truncateString = (str: string, len: number) => {
    if (str.length <= len) return str;
    return str.slice(0, len) + "...";
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 selection:bg-purple-100 dark:selection:bg-purple-900 pb-20 transition-colors duration-200">
      
      {/* Dynamic Success Toasts notifications */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 50, x: "-50%" }}
            className="fixed bottom-6 left-1/2 z-50 flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-purple-950/90 border dark:border-purple-800 px-5 py-3 text-xs font-semibold text-white shadow-2xl"
          >
            <Sparkles className="h-4 w-4 text-purple-400 animate-spin" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Navbar */}
      <Navbar
        currentProfile={profile}
        isPro={financialState.isPro}
        onTogglePro={handleTogglePro}
        onOpenSettings={() => {
          setSettingsActiveTab("profile");
          setShowSettingsModal(true);
        }}
      />

      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 space-y-6">
        
        {/* Row 1: KPI Statistics Bento Panels */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          
          {/* checking account balance card (Isolated from vault) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4.5 shadow-xs flex items-center justify-between transition-colors duration-200">
            <div className="space-y-0.5">
              <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Checking Cash Account
              </span>
              <p className={`font-mono text-xl font-extrabold ${checkingBalance >= 0 ? "text-slate-800 dark:text-slate-100" : "text-rose-500 dark:text-rose-400"}`}>
                {checkingBalance >= 0 ? "+" : ""}{profile.currency}{checkingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500 font-bold block">
                Total inflows
              </span>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-950 ${checkingBalance >= 0 ? "text-slate-700 dark:text-slate-300" : "text-rose-600 bg-rose-50 dark:bg-rose-955"}`}>
              <DollarSign className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* Monthly outflow stats checking */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4.5 shadow-xs flex items-center justify-between transition-colors duration-200">
            <div className="space-y-0.5">
              <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                This Month Outflows
              </span>
              <p className="font-mono text-xl font-extrabold text-slate-800 dark:text-slate-100">
                -{profile.currency}{monthlyOutflow.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500 font-bold block">
                Checking outflows
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-950 text-rose-500 pr-0.5">
              <TrendingDown className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* Isolated premium Gold Vault value */}
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/20 p-4.5 shadow-xs flex items-center justify-between transition-colors duration-200">
            <div className="space-y-0.5">
              <span className="font-sans text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                Savings Vault Total
              </span>
              <p className="font-mono text-xl font-extrabold text-amber-600 dark:text-amber-500 animate-pulse">
                {profile.currency}{totalVaultSavings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <span className="font-mono text-[9px] text-amber-500 dark:text-amber-400 font-bold block">
                Direct lockbox assets
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <PiggyBank className="h-5.5 w-5.5 stroke-[2.25]" />
            </div>
          </div>

          {/* Current Budgets alerts trigger stats */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4.5 shadow-xs flex items-center justify-between transition-colors duration-200">
            <div className="space-y-0.5">
              <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Exceeded Budgets
              </span>
              <p className={`font-mono text-xl font-extrabold ${activeBudgetAlertsCount > 0 ? "text-rose-500 animate-bounce" : "text-slate-755 dark:text-slate-100"}`}>
                {activeBudgetAlertsCount} Category Limit{activeBudgetAlertsCount !== 1 ? "s" : ""}
              </p>
              <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500 font-bold block">
                {activeBudgetAlertsCount > 0 ? "⚠️ Cool down required" : "✅ Thresholds healthy"}
              </span>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${activeBudgetAlertsCount > 0 ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-500' : 'bg-slate-100 dark:bg-slate-950 text-slate-655 dark:text-slate-400'}`}>
              <ShieldAlert className="h-5.5 w-5.5" />
            </div>
          </div>

        </div>

        {/* Free account notification banner */}
        {!financialState.isPro && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-dashed border-purple-200 dark:border-purple-900/40 bg-purple-50/15 dark:bg-purple-950/10 p-4.5">
            <div className="flex items-start gap-2.5">
              <Info className="h-4.5 w-4.5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-sans text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Active Free Tier Checking Account Limit (Last 30 Days)
                </h4>
                <p className="text-[10px] text-slate-505 dark:text-slate-400 leading-normal font-medium">
                  Saving goals vault, spending trend lines, custom categories, PDF exporting, and AI money tips are in sandbox demo locking mode.
                </p>
              </div>
            </div>
            <button
              onClick={handleTogglePro}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 px-3.5 py-1.5 text-xs font-bold text-white transition self-start cursor-pointer focus:outline-none"
            >
              <Sparkles className="h-3.5 w-3.5 fill-white" />
              <span>Unlock BudgetWise Pro Free</span>
            </button>
          </div>
        )}

        {/* Core Layout Grid split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          
          {/* LEFT COLUMN: Booker Forms & Exports holds 1 span */}
          <div className="space-y-6 lg:col-span-1">
            
            {/* BOOK Transaction Form */}
            <TransactionForm
              categories={financialState.customCategories}
              onAddTransaction={handleAddTransaction}
              onAddCustomCategory={handleAddCustomCategory}
              currency={profile.currency}
              isPro={financialState.isPro}
            />

            {/* EXPORT PANEL: PDF and CSV */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4 transition-colors duration-200">
              <div className="border-b pb-2.5 border-slate-100 dark:border-slate-800">
                <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">Report Export Engine</span>
                <h3 className="font-sans text-sm font-bold text-slate-800 dark:text-slate-100">Share & Download Flow</h3>
              </div>

              {!financialState.isPro ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 flex flex-col items-center text-center border border-slate-100 dark:border-slate-850">
                  <Lock className="h-5 w-5 text-slate-400 dark:text-slate-600 mb-1.5" />
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-350">Financial Exports is a PRO module</p>
                  <p className="text-[9px] text-slate-400 mt-0.5 mb-2.5">Switch profile to 'PRO ACTIVE' in navbar to lift locks instantly.</p>
                  <button
                    onClick={handleTogglePro}
                    className="w-full py-1.5 rounded-lg bg-purple-500/10 dark:bg-purple-950/40 hover:bg-purple-600 text-[10px] font-extrabold text-purple-700 dark:text-purple-300 hover:text-white transition cursor-pointer"
                  >
                    Unlock Flow
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => exportToCSV(financialState.transactions, financialState.savingsGoals, profile.currency, profile.name)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-705 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-855 text-[10px] font-extrabold text-slate-700 dark:text-slate-300 py-2.5 cursor-pointer shadow-xs"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-605" />
                    <span>CSV Spreadsheet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => printReportToPDF(financialState.transactions, financialState.savingsGoals, profile.currency, profile.name)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-705 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-855 text-[10px] font-extrabold text-slate-700 dark:text-slate-300 py-2.5 cursor-pointer shadow-xs"
                  >
                    <Printer className="h-3.5 w-3.5 text-slate-605" />
                    <span>Print PDF Card</span>
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* RIGHT COLUMN: Interactive Charts, AI Advisor, Budgets & Vaults holds 2 spans */}
          <div className="space-y-6 lg:col-span-2">
            
            {/* 1. DASHBOARD OVERWHELMING GRAPH METRICS PANEL */}
            {financialState.isPro ? (
              <DashboardCharts
                transactions={financialState.transactions}
                categories={financialState.customCategories}
                currency={profile.currency}
              />
            ) : (
              <div className="relative rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40 p-6 shadow-sm overflow-hidden min-h-[300px] flex flex-col items-center justify-center transition-colors duration-200">
                <div className="absolute inset-0 bg-slate-150/10 dark:bg-slate-950/45 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center text-center p-6">
                  <div className="h-10 w-10 flex items-center justify-center bg-purple-600 text-white rounded-xl shadow-md mb-3.5">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h4 className="font-sans text-xs font-extrabold text-slate-800 dark:text-slate-200">Advanced Spending Trends Graph</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mt-0.5 mb-4">
                    Daily + Cumulative flow lines, Income vs out-flow bars, and Donut categories breakdown are locked in the Basic free version.
                  </p>
                  <button
                    onClick={handleTogglePro}
                    className="rounded-xl bg-purple-600 hover:bg-purple-700 px-5 py-2.5 text-xs font-bold text-white shadow-md cursor-pointer transition border border-purple-500"
                  >
                    Activate Pro Account Instantly
                  </button>
                </div>
                {/* Simulated static content below blur for visualization depth */}
                <div className="w-full opacity-15 pointer-events-none select-none">
                  <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
                  <div className="h-40 bg-slate-300 dark:bg-slate-700 rounded" />
                </div>
              </div>
            )}

            {/* 2. SAVINGS VAULT (Highly emphasized golden modules) */}
            {financialState.isPro ? (
              <SavingsVaultSection
                goals={financialState.savingsGoals}
                onAddGoal={handleAddGoal}
                onUpdateGoalBalance={handleUpdateGoalBalance}
                onDeleteGoal={handleDeleteGoal}
                currency={profile.currency}
              />
            ) : (
              <div className="relative rounded-2xl border border-dashed border-amber-300 dark:border-amber-900/50 bg-amber-50/5 dark:bg-amber-950/5 p-6 shadow-sm overflow-hidden min-h-[220px] flex flex-col items-center justify-center transition-colors duration-200">
                <div className="absolute inset-0 bg-yellow-50/10 dark:bg-purple-950/45 backdrop-blur-[1.5px] z-10 flex flex-col items-center justify-center text-center p-6">
                  <div className="h-10 w-10 flex items-center justify-center bg-amber-500 text-white rounded-xl shadow-md mb-3">
                    <PiggyBank className="h-5 w-5" />
                  </div>
                  <h4 className="font-sans text-xs font-extrabold text-slate-800 dark:text-slate-200">Golden Lockbox Savings Vaults</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mt-0.5 mb-4">
                    Set apart direct golden vaults for custom goals like "Emergency Fund" or "Trip to Goa" with beautifully isolated progress structures.
                  </p>
                  <button
                    onClick={handleTogglePro}
                    className="rounded-xl bg-amber-550 bg-amber-500 hover:bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-md cursor-pointer transition"
                  >
                    Activate Golden Vaults (PRO)
                  </button>
                </div>
                <div className="w-full opacity-10 space-y-3 pointer-events-none">
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-12 bg-slate-300 dark:bg-slate-700 rounded" />
                </div>
              </div>
            )}



            {/* 4. BUDGET LIMITS & THRESHOLDS ALERTS */}
            <BudgetLimitsSection
              limits={financialState.budgetLimits}
              transactions={financialState.transactions}
              categories={financialState.customCategories}
              currency={profile.currency}
              onSetLimit={handleSetLimit}
              onRemoveLimit={handleRemoveLimit}
            />

            {/* 5. UNLIMITED DETAILED TRANSACTION HISTORY TABLE */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors duration-200">
              
              {/* Header section with Filter switches */}
              <div className="mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 border-slate-100 dark:border-slate-800">
                <div>
                  <h3 id="transactions-ledger-title" className="font-sans text-sm font-bold text-slate-800 dark:text-slate-100">
                    Ledger Archive Historical Record
                  </h3>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase font-mono mt-0.5">
                    Showing {filteredTransactions.length} of {baselineTransactions.length} logged entries
                  </p>
                </div>

                {/* Filter and sorting elements in flex wraps */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Search query fields */}
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-600" />
                    <input
                      type="text"
                      placeholder="Search accounts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 max-w-[150px] md:max-w-xs"
                    />
                  </div>

                  {/* Filter type dropdown */}
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-sans text-xs font-semibold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="all">Compare All Type</option>
                    <option value="income">Income Only</option>
                    <option value="expense">Expense Only</option>
                  </select>

                  {/* Filter category */}
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-sans text-xs font-semibold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="all">All Category</option>
                    {financialState.customCategories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>

                </div>
              </div>

              {/* Transactions grid list table */}
              {filteredTransactions.length === 0 ? (
                <div className="flex h-36 flex-col items-center justify-center text-slate-400 text-center rounded-xl bg-slate-50/50 dark:bg-slate-950/40 p-6 border border-dashed border-slate-205 dark:border-slate-800">
                  <Search className="h-6 w-6 text-slate-305 dark:text-slate-600 mb-1.5 animate-pulse" />
                  <p className="font-sans text-xs font-bold text-slate-700 dark:text-slate-300">No records correspond to parameters.</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Try adjusting search query or enter a new transaction above!</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                  <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-950/50 font-sans">
                      <tr className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                        <th className="px-4 py-3.5 text-left">Date</th>
                        <th className="px-4 py-3.5 text-left">Recipient / Title</th>
                        <th className="px-4 py-3.5 text-left">Assigned Category</th>
                        <th className="px-4 py-3.5 text-right">Amount</th>
                        <th className="px-4 py-3.5 text-center">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-300">
                      {filteredTransactions.map((tx) => {
                        const isIncome = tx.type === "income";
                        const catObj = financialState.customCategories.find(c => c.name.toLowerCase() === tx.category.toLowerCase());
                        const colorHex = catObj ? catObj.color : "#94a3b8";

                        return (
                          <tr key={tx.id} className="hover:bg-slate-50/75 dark:hover:bg-slate-850/40 transition duration-150 border-b border-slate-100 dark:border-slate-800/50">
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                              {tx.date}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-800 dark:text-slate-200">{tx.name}</p>
                              {tx.notes && (
                                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate max-w-[150px]" title={tx.notes}>
                                  {tx.notes}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-bold text-[9px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border dark:border-slate-800">
                                <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: colorHex }} />
                                {tx.category}
                              </span>
                            </td>
                            <td className={`whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                              {isIncome ? "+" : "-"}{profile.currency}{tx.amount.toFixed(2)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Acknowledge removing transaction entry: "${tx.name}"?`)) {
                                    handleDeleteTransaction(tx.id);
                                  }
                                }}
                                className="rounded p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-55 dark:hover:bg-rose-950/40 transition cursor-pointer focus:outline-none"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Free warning limit indicator footer */}
              {!financialState.isPro && financialState.transactions.length > baselineTransactions.length && (
                <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40 border border-dashed py-3 px-4 text-center">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-amber-400">
                    ⚠️ Basic Accounts can only access the last 30 days of bookkeeping logs!
                  </p>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">
                    ({financialState.transactions.length - baselineTransactions.length} older records have been safely stashed). Click "PRO ACTIVE" in Navbar to unlock full archives!
                  </p>
                </div>
              )}

            </div>

          </div>

        </div>

        {/* Small copyright footer made by Aviral Srivastava very small */}
        <footer className="footer-aviral text-center pt-8 pb-4 text-[10px] text-slate-400 dark:text-slate-500 font-sans tracking-wide opacity-80">
          Made by Aviral Srivastava
        </footer>

      </div>

      {/* Settings Modal (Setup profile and view consolidated history logs) */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettingsModal(false)}
              className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm"
              id="settings-modal-backdrop"
            />

            {/* Content Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl z-50 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                    <Settings className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white tracking-tight">
                      Settings & Profile Customization
                    </h2>
                    <p className="text-[10px] text-slate-500 font-sans">
                      Setup your custom user details and review ledger history.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  title="Close Dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-4">
                <button
                  type="button"
                  onClick={() => setSettingsActiveTab("profile")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-all cursor-pointer ${
                    settingsActiveTab === "profile"
                      ? "bg-purple-600/25 text-purple-400 border border-purple-500/30"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                  }`}
                  id="tab-edit-profile"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Customize Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsActiveTab("history")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-all cursor-pointer ${
                    settingsActiveTab === "history"
                      ? "bg-purple-600/25 text-purple-400 border border-purple-500/30"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                  }`}
                  id="tab-view-history"
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Ledger Logs History</span>
                </button>
              </div>

              {/* Tab Outputs Content */}
              <div className="flex-1 overflow-y-auto pr-1">
                {settingsActiveTab === "profile" ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const updatedProfile: Profile = {
                        ...profile,
                        name: tempProfileName.trim() || profile.name,
                        currency: tempProfileCurrency || profile.currency,
                        avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(tempAvatarSeed.trim() || "Alex")}`
                      };
                      handleUpdateProfile(updatedProfile);
                      setShowSettingsModal(false);
                    }}
                    className="space-y-4 py-1"
                  >
                    {/* Live Preview & Avatar Seed Selection */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-950/45 border border-slate-800/60 mb-2">
                      <div className="relative animate-pulse">
                        <img
                          src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(tempAvatarSeed.trim() || "Alex")}`}
                          alt="Live Live Avatar Match"
                          className="h-16 w-16 rounded-xl bg-slate-900 border border-slate-700 object-cover shadow-inner"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-sm bg-purple-600 text-[9px] font-bold text-white shadow">
                          Live
                        </span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-200">Identity Preview</h3>
                        <p className="text-[10px] text-slate-500 max-w-sm leading-relaxed">
                          This character card represents you across BudgetWise summaries, advice bots, and printed PDFs. Type a seed below to change characters dynamically!
                        </p>
                      </div>
                    </div>

                    {/* Form Controls */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Profile Display Name
                        </label>
                        <input
                          type="text"
                          required
                          value={tempProfileName}
                          onChange={(e) => setTempProfileName(e.target.value)}
                          placeholder="e.g. Alex Rivera"
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none placeholder:text-slate-650"
                        />
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                            Reporting Currency Symbol
                          </label>
                          <select
                            value={tempProfileCurrency}
                            onChange={(e) => setTempProfileCurrency(e.target.value)}
                            className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none selection:bg-slate-800"
                          >
                            <option value="$">$ Unified Dollar (USD/CAD/AUD)</option>
                            <option value="₹">₹ Indian Rupee (INR)</option>
                            <option value="€">€ European Euro (EUR)</option>
                            <option value="£">£ Great British Pound (GBP)</option>
                            <option value="¥">¥ Japanese Yen / Yuan (JPY/CNY)</option>
                            <option value="AED">AED UAE Dirham</option>
                            <option value="CHF">CHF Swiss Franc</option>
                            <option value="₪">₪ Israeli Shekel</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Select Pre-installed Avatar Portrait
                          </label>
                          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/40">
                            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
                              {[
                                { name: "Alex", seed: "Alex" },
                                { name: "Liam", seed: "Liam" },
                                { name: "Jack", seed: "Jack" },
                                { name: "Oliver", seed: "Oliver" },
                                { name: "Sakshi", seed: "Sakshi" },
                                { name: "Sara", seed: "Sara" },
                                { name: "Zoe", seed: "Zoe" },
                                { name: "Luna", seed: "Luna" }
                              ].map((av) => {
                                const avUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${av.seed}`;
                                const isSelected = tempAvatarSeed === av.seed;
                                return (
                                  <button
                                    type="button"
                                    key={av.seed}
                                    onClick={() => setTempAvatarSeed(av.seed)}
                                    className={`relative p-1 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                                      isSelected
                                        ? "border-purple-500 bg-purple-500/10 shadow-lg scale-105"
                                        : "border-slate-800 hover:border-slate-700 bg-slate-950"
                                    }`}
                                    title={av.name}
                                  >
                                    <img
                                      src={avUrl}
                                      alt={av.name}
                                      className="h-10 w-10 sm:h-11 sm:w-11 rounded-lg object-contain bg-slate-900"
                                      referrerPolicy="no-referrer"
                                    />
                                    {isSelected && (
                                      <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-purple-500 text-[8px] font-black text-white shadow ring-1 ring-slate-900">
                                        ✓
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800 mt-6">
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmReset) {
                            handleResetAccount();
                          } else {
                            setConfirmReset(true);
                          }
                        }}
                        className={`mr-auto rounded-lg border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          confirmReset
                            ? "border-red-500 bg-red-650/30 text-red-200 hover:bg-red-650/40 animate-pulse"
                            : "border-red-900/40 bg-red-950/20 text-red-400/90 hover:bg-red-950/45 hover:text-red-300"
                        }`}
                        title={confirmReset ? "Click again within 4s to confirm wiping all records!" : "Erase account ledger files & start fresh"}
                      >
                        <Trash2 className={`h-3.5 w-3.5 ${confirmReset ? "text-red-300 animate-bounce" : "text-red-400"}`} />
                        <span>{confirmReset ? "Confirm Reset Account!" : "Erase & Start Fresh"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowSettingsModal(false)}
                        className="rounded-lg border border-slate-800 bg-transparent px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel Setup
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 px-5 py-2 text-xs font-bold text-white shadow-md cursor-pointer transition"
                      >
                        Keep Setup Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4 py-1">
                    {/* Compact stats overview of archives */}
                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Total History Ledger Items</span>
                        <p className="font-mono text-base font-extrabold text-white">
                          {baselineTransactions.length} transaction entries
                        </p>
                      </div>
                      <div className="flex flex-col items-end justify-center">
                        <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold mb-1">Backup Actions</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => exportToCSV(financialState.transactions, financialState.savingsGoals, profile.currency, profile.name)}
                            disabled={!financialState.isPro}
                            className={`flex items-center gap-1 rounded bg-slate-900 border border-slate-800 px-2 py-1 text-[9px] font-bold text-slate-200 cursor-pointer transition hover:bg-slate-800 ${!financialState.isPro && 'opacity-40 cursor-not-allowed'}`}
                          >
                            <FileSpreadsheet className="h-3 w-3 text-emerald-500" />
                            <span>Export CSV</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => printReportToPDF(financialState.transactions, financialState.savingsGoals, profile.currency, profile.name)}
                            disabled={!financialState.isPro}
                            className={`flex items-center gap-1 rounded bg-slate-900 border border-slate-800 px-2 py-1 text-[9px] font-bold text-slate-200 cursor-pointer transition hover:bg-slate-800 ${!financialState.isPro && 'opacity-40 cursor-not-allowed'}`}
                          >
                            <Printer className="h-3 w-3 text-purple-400" />
                            <span>Print PDF</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Scrolling record view container */}
                    <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950">
                      {baselineTransactions.length === 0 ? (
                        <div className="flex h-36 flex-col items-center justify-center text-slate-500 p-6 text-center">
                          <Search className="h-5 w-5 text-slate-700 mb-1" />
                          <p className="text-xs text-slate-400 font-bold">No transaction records to display</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-850">
                          {baselineTransactions.map((tx) => {
                            const isIncome = tx.type === "income";
                            return (
                              <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-slate-900/40 transition border-b border-slate-850 last:border-none">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-xs text-slate-200">{tx.name}</p>
                                    <span className="text-[9px] font-mono font-bold uppercase rounded bg-slate-900 text-slate-400 px-1 py-0.5 max-w-fit">
                                      {tx.category}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                    <span>{tx.date}</span>
                                    {tx.notes && <span>• {tx.notes}</span>}
                                  </div>
                                </div>
                                <span className={`font-mono text-xs font-bold ${isIncome ? "text-emerald-400" : "text-white"}`}>
                                  {isIncome ? "+" : "-"}{profile.currency}{tx.amount}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Simple dynamic loader icon SVG inside Swappings
function LoaderIcon() {
  return (
    <svg className="h-10 w-10 animate-spin text-purple-600" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}
