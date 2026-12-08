// LangChain tool wrappers around the deterministic business functions.
// Each tool logs its execution so the terminal shows real tool calls.
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
  addExpense,
} from "../services/expenseService.js";

const logToolCall = (name, input) => console.log(`[tool] ${name}`, JSON.stringify(input ?? {}));

export const getTotalExpensesTool = tool(
  async (input) => {
    logToolCall("get_total_expenses", input);
    return JSON.stringify(getTotalExpenses());
  },
  {
    name: "get_total_expenses",
    description: "Returns the total amount spent this month (INR) across all categories. Use for 'how much have I spent' questions.",
    schema: z.object({}),
  },
);

export const getCategoryExpensesTool = tool(
  async (input) => {
    logToolCall("get_category_expenses", input);
    return JSON.stringify(getCategoryExpenses(input.category));
  },
  {
    name: "get_category_expenses",
    description:
      "Returns the total spent (INR) in one category, or found=false with the list of known categories if nothing is recorded for it.",
    schema: z.object({
      category: z.string().min(1).describe("Category name, e.g. food, travel, shopping, entertainment, utilities"),
    }),
  },
);

export const getExpenseBreakdownTool = tool(
  async (input) => {
    logToolCall("get_expense_breakdown", input);
    return JSON.stringify(getExpenseBreakdown());
  },
  {
    name: "get_expense_breakdown",
    description:
      "Returns spending grouped by category (INR, highest first, with percentages) and the highest category. Use for comparisons, 'where do I spend most' and saving suggestions.",
    schema: z.object({}),
  },
);

export const getBudgetStatusTool = tool(
  async (input) => {
    logToolCall("get_budget_status", input);
    return JSON.stringify(getBudgetStatus(input));
  },
  {
    name: "get_budget_status",
    description:
      "Returns the monthly budget, total spent and remaining balance (INR). Pass proposedAmount to check whether an extra purchase fits and by how much it would exceed the budget.",
    schema: z.object({
      proposedAmount: z
        .number()
        .positive()
        .optional()
        .describe("Optional extra amount in INR the user is thinking of spending"),
    }),
  },
);

// Bonus tool. Authorization is enforced HERE in code (not just in the prompt):
// the request must include "confirmAddExpense": true, which the controller passes
// through the agent's run config.
export const addExpenseTool = tool(
  async (input, config) => {
    logToolCall("add_expense", input);

    if (config?.configurable?.allowExpenseWrites !== true) {
      return JSON.stringify({
        added: false,
        message:
          'Not authorized. Ask the user to resend the request with "confirmAddExpense": true to approve adding this expense.',
      });
    }
    return JSON.stringify(addExpense(input));
  },
  {
    name: "add_expense",
    description:
      "Adds a new expense to the in-memory list. Only use when the user explicitly asks to add/record an expense. Changes reset when the server restarts.",
    schema: z.object({
      category: z.string().min(1).describe("Expense category, e.g. food"),
      amount: z.number().positive().describe("Positive amount in INR"),
    }),
  },
);

export const expenseTools = [
  getTotalExpensesTool,
  getCategoryExpensesTool,
  getExpenseBreakdownTool,
  getBudgetStatusTool,
  addExpenseTool,
];
