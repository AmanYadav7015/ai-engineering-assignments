// LangChain tool wrappers around the pure catalogue functions.
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchProduct, filterProducts, checkStock, calculateBundle } from "../services/catalog.js";

// Log what each custom tool actually returned (the call itself is logged by the agent middleware).
function logTool(name, output) {
  console.log(`[tool] ${name} returned: ${JSON.stringify(output)}`);
}

const productName = z.string().trim().min(1).max(100).describe("Store product name, e.g. 'MacBook Air'");

export const searchProductTool = tool(
  async (input) => {
    const output = searchProduct(input.productName);
    logTool("search_product", output);
    return JSON.stringify(output);
  },
  {
    name: "search_product",
    description:
      "Exact lookup of ONE product in OUR STORE catalogue by name. Returns store price (INR), category, RAM and stock. Use for questions like 'price of X' or 'specs of X'.",
    schema: z.object({ productName }),
  }
);

export const filterProductsTool = tool(
  async (input) => {
    const output = filterProducts(input);
    logTool("filter_products", output);
    return JSON.stringify(output);
  },
  {
    name: "filter_products",
    description:
      "Filter OUR STORE catalogue by category with an optional inclusive max price (INR) and optional minimum RAM (GB). Returns all matches including out-of-stock items with their stock count. Categories: 'laptop', 'accessories'.",
    schema: z.object({
      category: z.string().trim().min(1).max(50).describe("Product category: 'laptop' or 'accessories'"),
      maxPrice: z.number().finite().nonnegative().optional().describe("Maximum price in INR, inclusive"),
      minRamGB: z.number().int().positive().max(256).optional().describe("Minimum RAM in GB, e.g. 16"),
    }),
  }
);

export const checkStockTool = tool(
  async (input) => {
    const output = checkStock(input.productName);
    logTool("check_stock", output);
    return JSON.stringify(output);
  },
  {
    name: "check_stock",
    description: "Check whether ONE product in OUR STORE is currently available to buy and how many units are in stock.",
    schema: z.object({ productName }),
  }
);

// Bonus tool: combined price of selected products + budget check (math done in JS, not by the LLM).
export const calculateBundleTool = tool(
  async (input) => {
    const output = calculateBundle(input);
    logTool("calculate_bundle", output);
    return JSON.stringify(output);
  },
  {
    name: "calculate_bundle",
    description:
      "Calculate the combined store price (INR) of several selected products with quantities, and check it against an optional budget. Use this instead of doing arithmetic yourself.",
    schema: z.object({
      items: z
        .array(z.object({ productName, quantity: z.number().int().positive().max(100).default(1) }))
        .min(1)
        .max(20),
      budget: z.number().finite().nonnegative().optional().describe("Total budget in INR, inclusive"),
    }),
  }
);

export const catalogTools = [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
