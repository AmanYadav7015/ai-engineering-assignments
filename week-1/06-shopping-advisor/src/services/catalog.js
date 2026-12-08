// Pure, deterministic catalogue logic. No LLM involved - easy to test directly.
import { products } from "../data/products.js";

// "ASUS  Vivo-book" -> "asusvivobook" so small spelling/spacing differences still match.
export function normalize(text) {
  return String(text ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// RAM is stored as a string like "16GB". Returns 16, or null if missing/unparseable.
export function parseRamGB(ram) {
  const match = /^\s*(\d+(?:\.\d+)?)\s*GB\s*$/i.exec(String(ram ?? ""));
  return match ? Number(match[1]) : null;
}

// Shape returned to the agent: always include stock and an explicit availability flag.
function toResult(product) {
  return {
    ...product,
    currency: "INR",
    inStock: product.stock > 0,
    availability: product.stock > 0 ? "in stock" : "out of stock",
  };
}

// Find one product by name: exact (normalized) match first, then a unique partial match.
export function findProduct(productName) {
  const query = normalize(productName);
  if (!query) return { found: false, matches: [] };

  const exact = products.find((p) => normalize(p.name) === query);
  if (exact) return { found: true, product: exact };

  const partial = products.filter(
    (p) => normalize(p.name).includes(query) || query.includes(normalize(p.name))
  );
  if (partial.length === 1) return { found: true, product: partial[0] };

  return { found: false, matches: partial };
}

export function searchProduct(productName) {
  const result = findProduct(productName);
  if (result.found) return { found: true, product: toResult(result.product) };

  return {
    found: false,
    message:
      result.matches.length > 1
        ? `"${productName}" is ambiguous. Did you mean one of these?`
        : `No product named "${productName}" in our store.`,
    suggestions: (result.matches.length ? result.matches : products).map((p) => p.name),
  };
}

// Filter by category, inclusive maxPrice and optional minimum RAM.
// Out-of-stock products are still returned (with stock info) so the agent can disclose them.
export function filterProducts({ category, maxPrice, minRamGB } = {}) {
  const wantedCategory = normalize(category);

  const matches = products.filter((p) => {
    if (wantedCategory && normalize(p.category) !== wantedCategory) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false; // inclusive budget
    if (minRamGB !== undefined) {
      const ram = parseRamGB(p.ram);
      if (ram === null || ram < minRamGB) return false; // items without RAM can't satisfy it
    }
    return true;
  });

  return {
    count: matches.length,
    filters: { category, maxPrice, minRamGB },
    products: matches.map(toResult),
    availableCategories: [...new Set(products.map((p) => p.category))],
  };
}

export function checkStock(productName) {
  const result = findProduct(productName);
  if (!result.found) {
    return {
      found: false,
      message: `No single product matches "${productName}".`,
      suggestions: (result.matches.length ? result.matches : products).map((p) => p.name),
    };
  }

  const { name, stock } = result.product;
  return {
    found: true,
    name,
    stock,
    inStock: stock > 0,
    availability: stock > 0 ? `in stock (${stock} units)` : "out of stock - not available to buy right now",
  };
}

// Bonus: total price of selected items and whether it fits an optional budget.
export function calculateBundle({ items, budget }) {
  const lines = [];
  const problems = [];

  for (const { productName, quantity } of items) {
    const result = findProduct(productName);
    if (!result.found) {
      problems.push(`Unknown or ambiguous product: "${productName}"`);
      continue;
    }
    const p = result.product;
    if (p.stock < quantity) {
      problems.push(`${p.name}: requested ${quantity}, only ${p.stock} in stock`);
    }
    lines.push({ name: p.name, unitPrice: p.price, quantity, subtotal: p.price * quantity, stock: p.stock });
  }

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  return {
    currency: "INR",
    lines,
    total,
    budget: budget ?? null,
    withinBudget: budget === undefined ? null : total <= budget,
    remaining: budget === undefined ? null : budget - total,
    problems,
  };
}
