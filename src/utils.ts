import { Transaction, CustomCategory, BudgetLimit, SavingsGoal, UserFinancialState, Profile } from "./types";

// Default Profile Sets
export const DEFAULT_PROFILES: Profile[] = [
  {
    id: "user-1",
    name: "Alex Rivera",
    avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Alex",
    currency: "$",
    createdAt: "2026-05-01"
  },
  {
    id: "user-2",
    name: "Sakshi Sharma",
    avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Sakshi",
    currency: "₹",
    createdAt: "2026-05-10"
  },
  {
    id: "user-3",
    name: "Liam O'Connor",
    avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Liam",
    currency: "€",
    createdAt: "2026-05-15"
  }
];

// Initial preloaded categories
export const DEFAULT_CATEGORIES: CustomCategory[] = [
  { id: "cat-1", name: "Groceries", color: "#f97316", iconName: "Apple", type: "expense" },
  { id: "cat-2", name: "Rent/Housing", color: "#ef4444", iconName: "Home", type: "expense" },
  { id: "cat-3", name: "Dine Out", color: "#f59e0b", iconName: "Utensils", type: "expense" },
  { id: "cat-4", name: "Transport", color: "#3b82f6", iconName: "Car", type: "expense" },
  { id: "cat-5", name: "Entertainment", color: "#a855f7", iconName: "Tv", type: "expense" },
  { id: "cat-6", name: "Shopping", color: "#ec4899", iconName: "ShoppingBag", type: "expense" },
  { id: "cat-7", name: "Utilities", color: "#06b6d4", iconName: "Zap", type: "expense" },
  { id: "cat-income-1", name: "Salary", color: "#10b981", iconName: "Coins", type: "income" },
  { id: "cat-income-2", name: "Freelance", color: "#84cc16", iconName: "Laptop", type: "income" },
  { id: "cat-income-3", name: "Investment", color: "#0f766e", iconName: "TrendingUp", type: "income" }
];

// Helper to provide realistic dates from 1 day ago up to 25 days ago
const getDateDaysAgo = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
};

// Realistic mock transactions for initial view (now empty for a fresh start)
export const getInitialTransactions = (): Transaction[] => [];

// Initial monthly budget limits (now empty for a fresh start)
export const getInitialBudgetLimits = (): BudgetLimit[] => [];

// Initial Savings Vault goals separate from regular transactions (now empty for a fresh start)
export const getInitialSavingsGoals = (): SavingsGoal[] => [];

// Helper to load financial state per user profile
export const loadFinancialState = (userId: string): UserFinancialState => {
  const key = `budgetwise_state_${userId}`;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error("Failed to parse stored budget state, restoring defaults.", e);
    }
  }

  // Baseline standard template state
  const newState: UserFinancialState = {
    userId,
    transactions: getInitialTransactions(),
    customCategories: DEFAULT_CATEGORIES,
    budgetLimits: getInitialBudgetLimits(),
    savingsGoals: getInitialSavingsGoals(),
    isPro: true, // Let's unlock Pro by default or provide a visual upgrade button so they love BudgetWise!
    theme: "light"
  };
  localStorage.setItem(key, JSON.stringify(newState));
  return newState;
};

// Save financial data back to localstorage
export const saveFinancialState = (state: UserFinancialState) => {
  const key = `budgetwise_state_${state.userId}`;
  localStorage.setItem(key, JSON.stringify(state));
};

// Export to CSV function
export const exportToCSV = (transactions: Transaction[], goals: SavingsGoal[], currency: string, userName: string) => {
  let csvContent = "data:text/csv;charset=utf-8,";
  
  // Section 1: Transactions
  csvContent += `Financial Report for ${userName}\n`;
  csvContent += `Generated Date: ${new Date().toLocaleDateString()}\n\n`;
  csvContent += `TRANSACTION HISTORY\n`;
  csvContent += "Date,Name,Amount,Type,Category,Notes\n";
  transactions.forEach((tx) => {
    const name = tx.name.replace(/,/g, " ");
    csvContent += `${tx.date},${name},${tx.amount},${tx.type},${tx.category || "General"},${tx.notes || ""}\n`;
  });

  // Section 2: Vault Savings
  csvContent += `\n\nSAVINGS VAULT GOALS\n`;
  csvContent += "Goal Name,Target Goal,Current Value,Percent Saved\n";
  goals.forEach((g) => {
    const percent = ((g.current / g.target) * 100).toFixed(1);
    csvContent += `${g.name.replace(/,/g, " ")},${g.target},${g.current},${percent}%\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `BudgetWise_Report_${userName.replace(/\s+/g, "_")}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Print/PDF elegant layouts
export const printReportToPDF = (transactions: Transaction[], goals: SavingsGoal[], currency: string, userName: string) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Popup blocked. Please permit popups to export printable report views.");
    return;
  }

  const txRows = transactions.map(tx => `
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 10px; font-family: monospace;">${tx.date}</td>
      <td style="padding: 10px;">${tx.name}</td>
      <td style="padding: 10px; font-weight: 500; text-align: right; color: ${tx.type === "expense" ? "#ef4444" : "#10b981"};">
        ${tx.type === "expense" ? "-" : "+"}${currency}${tx.amount.toFixed(2)}
      </td>
      <td style="padding: 10px; font-size: 0.9em; color: #475569;">${tx.category}</td>
      <td style="padding: 10px; font-size: 0.85em; color: #64748b;">${tx.notes || "-"}</td>
    </tr>
  `).join("");

  const goalCards = goals.map(g => `
    <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin-bottom: 15px; background: #fffdf5; page-break-inside: avoid;">
      <h3 style="margin: 0 0 10px 0; font-size: 1.1em; color: #0f172a;">${g.name}</h3>
      <div style="display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 0.9em; color: #475569;">
        <span>Saved: <strong>${currency}${g.current}</strong> of ${currency}${g.target}</span>
        <span>${((g.current / g.target) * 100).toFixed(0)}%</span>
      </div>
      <div style="height: 10px; background: #f1f5f9; border-radius: 5px; overflow: hidden; margin-bottom: 10px;">
        <div style="height: 100%; width: ${Math.min(100, (g.current / g.target) * 100)}%; background: #fbbf24; border-radius: 5px;"></div>
      </div>
    </div>
  `).join("");

  const totalIncome = transactions.filter(t => t.type === "income").reduce((acc, c) => acc + c.amount, 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((acc, c) => acc + c.amount, 0);
  const netSaved = totalIncome - totalExpense;

  printWindow.document.write(`
    <html>
      <head>
        <title>BudgetWise Financial Report - ${userName}</title>
        <style>
          body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1e293b; padding: 40px; }
          .header { border-bottom: 3px solid #fbbf24; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
          .title { margin: 0; color: #020617; font-size: 2.2em; }
          .meta { font-size: 0.9em; color: #64748b; margin-top: 5px; }
          .kpi-container { display: flex; gap: 20px; margin-bottom: 30px; }
          .kpi-card { flex: 1; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; background: #f8fafc; }
          .kpi-label { font-size: 0.85em; color: #64748b; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.05em; }
          .kpi-val { font-size: 1.5em; font-weight: bold; margin: 0; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background: #f1f5f9; padding: 12px 10px; font-weight: 600; text-align: left; text-transform: uppercase; font-size: 0.8em; color: #475569; border-bottom: 2px solid #cbd5e1; }
          .vault-section { margin-top: 40px; }
          @media print {
            body { padding: 0; font-size: 11pt; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">BudgetWise Financial Summary</h1>
            <div class="meta">Custom Report generated for <strong>${userName}</strong></div>
          </div>
          <div class="meta" style="text-align: right;">
            Date: ${new Date().toLocaleDateString()}<br/>
            Scope: Full Financial Archive
          </div>
        </div>

        <div class="kpi-container">
          <div class="kpi-card">
            <div class="kpi-label">Total Cash Income</div>
            <p class="kpi-val" style="color: #10b981;">+${currency}${totalIncome.toFixed(2)}</p>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Outflows/Expenses</div>
            <p class="kpi-val" style="color: #ef4444;">-${currency}${totalExpense.toFixed(2)}</p>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Net Balance</div>
            <p class="kpi-val" style="color: ${netSaved >= 0 ? "#1e293b" : "#ef4444"};">
              ${netSaved >= 0 ? "+" : ""}${currency}${netSaved.toFixed(2)}
            </p>
          </div>
        </div>

        <h2>Transaction Records</h2>
        <table>
          <thead>
            <tr>
              <th style="width: 15%;">Date</th>
              <th style="width: 35%;">Description</th>
              <th style="width: 15%; text-align: right;">Amount</th>
              <th style="width: 15%;">Category</th>
              <th style="width: 20%;">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${txRows}
          </tbody>
        </table>

        <div class="vault-section">
          <h2>Savings Vault Targets</h2>
          <p style="color: #64748b; font-size: 0.9em; margin-bottom: 20px;">
            Vault reserves are managed securely in separate emotional vaults and never factored into operational daily flow balances.
          </p>
          <div>
            ${goalCards}
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};
