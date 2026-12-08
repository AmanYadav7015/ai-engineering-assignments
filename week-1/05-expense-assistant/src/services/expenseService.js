// Pure, deterministic business logic. All arithmetic lives here - never in the LLM.
// Every function takes the data as a parameter (with defaults) so it is easy to test.
import { expenses as defaultExpenses, monthlyBudget as defaultBudget, CURRENCY } from "../data/expenses.js";

const normalize = (category) => String(category ?? "").trim().toLowerCase();

// Total of every recorded expense.
export function getTotalExpenses(expenses = defaultExpenses) {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  return { currency: CURRENCY, total, expenseCount: expenses.length };
}

// Total for one category. Unknown categories return found: false (never a guessed number).
export function getCategoryExpenses(category, expenses = defaultExpenses) {
  const wanted = normalize(category);
  const matches = expenses.filter((e) => normalize(e.category) === wanted);

  if (matches.length === 0) {
    return {
      found: false,
      category: wanted,
      message: `No recorded expenses for category "${wanted}".`,
      availableCategories: [...new Set(expenses.map((e) => normalize(e.category)))],
    };
  }

  const total = matches.reduce((sum, e) => sum + e.amount, 0);
  return { found: true, currency: CURRENCY, category: wanted, total, expenseCount: matches.length };
}

// Spending grouped by category (sums amounts, not record counts), highest first.
export function getExpenseBreakdown(expenses = defaultExpenses) {
  const totals = expenses.reduce((acc, e) => {
    const key = normalize(e.category);
    acc[key] = (acc[key] ?? 0) + e.amount;
    return acc;
  }, {});

  const grandTotal = Object.values(totals).reduce((sum, n) => sum + n, 0);

  const categories = Object.entries(totals)
    .map(([category, total]) => ({
      category,
      total,
      percentOfSpending: grandTotal ? Math.round((total / grandTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  // There can be ties for the top spot, so return every category with the max total.
  const maxTotal = categories[0]?.total ?? 0;
  const highestCategories = categories.filter((c) => c.total === maxTotal && maxTotal > 0).map((c) => c.category);

  return { currency: CURRENCY, total: grandTotal, categories, highestCategories };
}

// Budget, total spent and remaining balance. An optional proposedAmount checks
// whether an extra purchase fits inside the remaining budget.
export function getBudgetStatus({ proposedAmount } = {}, expenses = defaultExpenses, budget = defaultBudget) {
  const { total } = getTotalExpenses(expenses);
  const remaining = budget - total;

  const status = {
    currency: CURRENCY,
    monthlyBudget: budget,
    totalSpent: total,
    remaining,
    percentUsed: budget ? Math.round((total / budget) * 1000) / 10 : 0,
    overBudget: remaining < 0,
  };

  if (proposedAmount !== undefined) {
    const remainingAfterPurchase = remaining - proposedAmount;
    status.proposedPurchase = {
      amount: proposedAmount,
      affordable: remainingAfterPurchase >= 0,
      remainingAfterPurchase,
      exceedsBudgetBy: remainingAfterPurchase < 0 ? -remainingAfterPurchase : 0,
    };
  }

  return status;
}

// Bonus: add an expense to the in-memory list (mutates the array passed in).
export function addExpense({ category, amount }, expenses = defaultExpenses) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return { added: false, message: "Amount must be a positive, finite number." };
  }
  const cleanCategory = normalize(category);
  if (!cleanCategory) {
    return { added: false, message: "Category is required." };
  }

  const nextId = expenses.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  const expense = { id: nextId, category: cleanCategory, amount };
  expenses.push(expense);

  return {
    added: true,
    expense,
    newTotal: getTotalExpenses(expenses).total,
    note: "Saved in memory only - this change resets when the server restarts.",
  };
}
