import { test } from "node:test";
import assert from "node:assert/strict";
import { inclusiveUtcDays, planWindow } from "../utils/planWindow.js";

const now = new Date("2026-12-14T18:30:00Z");
const day = (n) => new Date(Date.UTC(2026, 11, 14 + n));

test("deadline four days after today = 5 inclusive days, 7.5 hours at 1.5 h/day", () => {
  assert.equal(inclusiveUtcDays(day(4), now), 5);
  assert.deepEqual(planWindow({ deadline: day(4), hoursPerDay: 1.5 }, now), { days: 5, availableHours: 7.5 });
});

test("deadline today = one-day plan", () => {
  assert.deepEqual(planWindow({ deadline: day(0), hoursPerDay: 2 }, now), { days: 1, availableHours: 2 });
});

test("time of day does not matter (UTC calendar days)", () => {
  assert.equal(inclusiveUtcDays(new Date("2026-12-18T23:59:00Z"), new Date("2026-12-14T00:01:00Z")), 5);
});

test("past deadline and plans over 30 days are rejected", () => {
  assert.match(planWindow({ deadline: day(-1), hoursPerDay: 1 }, now).error, /passed/);
  assert.equal(planWindow({ deadline: day(29), hoursPerDay: 1 }, now).days, 30);
  assert.match(planWindow({ deadline: day(30), hoursPerDay: 1 }, now).error, /at most 30/);
});

test("month and year boundaries", () => {
  assert.equal(inclusiveUtcDays(new Date("2027-01-02T00:00:00Z"), now), 20);
});
