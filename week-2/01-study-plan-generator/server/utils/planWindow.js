// Deterministic calendar rules. The model is never trusted with these.
export const MAX_PLAN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function utcMidnight(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

// Inclusive count of UTC calendar days from `now` to `deadline`.
// Today itself counts, so a deadline of today = 1 day, 4 days later = 5 days.
export function inclusiveUtcDays(deadline, now = new Date()) {
  return Math.round((utcMidnight(deadline) - utcMidnight(now)) / DAY_MS) + 1;
}

// Returns { days, availableHours } or { error } for a goal.
export function planWindow(goal, now = new Date()) {
  const days = inclusiveUtcDays(goal.deadline, now);
  if (days < 1) return { error: "The goal's deadline has already passed" };
  if (days > MAX_PLAN_DAYS) {
    return { error: `AI plans support at most ${MAX_PLAN_DAYS} days; this goal needs ${days}` };
  }
  // Round to avoid floating-point noise such as 7.499999 hours.
  const availableHours = Math.round(days * goal.hoursPerDay * 100) / 100;
  return { days, availableHours };
}
