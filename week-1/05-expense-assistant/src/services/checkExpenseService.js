// Quick self-check of the business functions against the reference table.
// Run: npm run check:tools   (no API key or network needed)
import assert from "node:assert/strict";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
  addExpense,
} from "./expenseService.js";
import { expenses } from "../data/expenses.js";

const snapshot = JSON.stringify(expenses);

assert.equal(getTotalExpenses().total, 13500);

assert.equal(getCategoryExpenses("food").total, 2200);
assert.equal(getCategoryExpenses("  Travel ").total, 1800);
assert.equal(getCategoryExpenses("shopping").total, 5500);
assert.equal(getCategoryExpenses("entertainment").total, 2200);
assert.equal(getCategoryExpenses("utilities").total, 1800);
assert.equal(getCategoryExpenses("rent").found, false);

const breakdown = getExpenseBreakdown();
assert.equal(breakdown.total, 13500);
assert.deepEqual(breakdown.highestCategories, ["shopping"]);
assert.equal(breakdown.categories[0].total, 5500);

const status = getBudgetStatus();
assert.equal(status.remaining, 6500);
assert.equal(status.monthlyBudget, 20000);

const purchase = getBudgetStatus({ proposedAmount: 8000 }).proposedPurchase;
assert.equal(purchase.affordable, false);
assert.equal(purchase.exceedsBudgetBy, 1500);
assert.equal(getBudgetStatus({ proposedAmount: 5000 }).proposedPurchase.remainingAfterPurchase, 1500);

// Empty data and over-budget edge cases
assert.equal(getTotalExpenses([]).total, 0);
assert.deepEqual(getExpenseBreakdown([]).highestCategories, []);
assert.equal(getBudgetStatus({}, [{ id: 1, category: "x", amount: 25000 }]).overBudget, true);

// Read-only tools must not mutate the starter data
assert.equal(JSON.stringify(expenses), snapshot);

// Bonus add_expense works on a copy here so the starter data is untouched
const copy = structuredClone(expenses);
assert.equal(addExpense({ category: "food", amount: -5 }, copy).added, false);
assert.equal(addExpense({ category: "food", amount: 100 }, copy).newTotal, 13600);

console.log("All expense calculations match the reference values.");
