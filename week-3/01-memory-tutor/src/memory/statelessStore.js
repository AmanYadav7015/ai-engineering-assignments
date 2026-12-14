// Milestone 1 — no memory at all. Every request is sent as system + current prompt only.
export function createStatelessStore() {
  return {
    mode: "stateless",
    getHistory() {
      return [];
    },
    appendTurn() {},
    clear() {},
  };
}
