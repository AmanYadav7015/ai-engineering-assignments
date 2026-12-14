import { createStatelessStore } from "./statelessStore.js";
import { createArrayStore } from "./arrayStore.js";
import { createMapStore } from "./mapStore.js";

const factories = { stateless: createStatelessStore, array: createArrayStore, map: createMapStore };

export function createStore(mode = "map") {
  const factory = factories[mode];
  if (!factory) throw new Error(`MEMORY_MODE must be one of ${Object.keys(factories).join(", ")}`);
  return factory();
}
