export interface Profile {
  id: string;
  name: string;
  avatar: string;
  currency: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  name: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  notes?: string;
}

export interface CustomCategory {
  id: string;
  name: string;
  color: string; // hex code
  iconName: string;
  type: "income" | "expense";
}

export interface BudgetLimit {
  category: string;
  limit: number;
}

export interface GoalHistoryItem {
  id: string;
  type: "deposit" | "withdrawal";
  amount: number;
  date: string;
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  current: number;
  createdAt: string;
  history: GoalHistoryItem[];
}

export interface UserFinancialState {
  userId: string;
  transactions: Transaction[];
  customCategories: CustomCategory[];
  budgetLimits: BudgetLimit[];
  savingsGoals: SavingsGoal[];
  isPro: boolean;
  theme: "light" | "dark";
}
