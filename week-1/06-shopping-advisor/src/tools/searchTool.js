import { TavilySearch } from "@langchain/tavily";

// External web search. Reads TAVILY_API_KEY from the environment.
// It can only find EXTERNAL information - it knows nothing about our store's prices or stock.
export const webSearchTool = new TavilySearch({
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
});
