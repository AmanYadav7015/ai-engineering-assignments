// Step 3 of the guide: verify the business rules directly, without the LLM.
// Run: npm run test:catalog
import assert from "node:assert/strict";
import { searchProduct, filterProducts, checkStock, calculateBundle, parseRamGB } from "../src/services/catalog.js";

// Existing product (case/spacing tolerant) and unknown product
assert.equal(searchProduct("MacBook Air").product.price, 90000);
assert.equal(searchProduct("  macbook air ").product.name, "MacBook Air");
assert.equal(searchProduct("ThinkPad X1").found, false);

// Zero stock
assert.equal(checkStock("Dell Inspiron").inStock, false);
assert.equal(checkStock("ASUS Vivobook").stock, 5);

// Price equal to budget is included (inclusive maxPrice)
const under60k = filterProducts({ category: "laptop", maxPrice: 60000 }).products.map((p) => p.name);
assert.deepEqual(under60k, ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);

// RAM filter; Dell is returned with stock 0 so the agent can disclose it
const ram16 = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 }).products;
assert.deepEqual(ram16.map((p) => [p.name, p.inStock]), [["ASUS Vivobook", true], ["Dell Inspiron", false]]);

// Unavailable RAM requirement, and accessories (no RAM field) never match a RAM filter
assert.equal(filterProducts({ category: "laptop", minRamGB: 32 }).count, 0);
assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
assert.equal(parseRamGB(undefined), null);

// Bonus bundle calculation
const bundle = calculateBundle({
  items: [{ productName: "ASUS Vivobook", quantity: 1 }, { productName: "Logitech Mouse", quantity: 1 }],
  budget: 60000,
});
assert.equal(bundle.total, 56500);
assert.equal(bundle.withinBudget, true);
assert.equal(calculateBundle({ items: [{ productName: "Dell Inspiron", quantity: 1 }] }).problems.length, 1);

console.log("All catalogue checks passed.");
