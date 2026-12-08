// Helpers for turning the agent's message list into a safe, final answer.
import { SEARCH_TOOL_NAME } from "../tools/searchTool.js";

// Message content can be a plain string or an array of parts
// (e.g. [{ type: "text", text: "..." }, ...]). Keep only the text.
function contentToText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((part) => typeof part === "string" || part?.type === "text")
      .map((part) => (typeof part === "string" ? part : part.text ?? ""))
      .join("");
  }
  return "";
}

// The final answer is the last AI message that has no pending tool calls.
export function extractFinalText(messages = []) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    const isAi = msg?.type === "ai" || msg?._getType?.() === "ai";
    if (!isAi) continue;
    if (Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) continue;
    return contentToText(msg.content).trim();
  }
  return "";
}

// Looks at the tool results in the message list and collects:
// - how many searches ran, how many succeeded,
// - every URL that search actually returned.
export function collectSearchEvidence(messages = []) {
  const urls = new Set();
  let searchCalls = 0;
  let successfulSearches = 0;

  for (const msg of messages) {
    const isTool = msg?.type === "tool" || msg?._getType?.() === "tool";
    if (!isTool || msg.name !== SEARCH_TOOL_NAME) continue;

    searchCalls++;
    try {
      const payload = JSON.parse(contentToText(msg.content));
      if (Array.isArray(payload.results) && payload.results.length > 0) {
        successfulSearches++;
        payload.results.forEach((r) => r.url && urls.add(normalizeUrl(r.url)));
      }
    } catch {
      // Not our JSON shape - ignore it.
    }
  }

  return { urls, searchCalls, successfulSearches };
}

function normalizeUrl(url) {
  return url.trim().replace(/\/+$/, "");
}

const URL_REGEX = /https?:\/\/[^\s<>()\[\]"'`]+/g;

// Removes any URL from the answer that did not come from a real search result,
// so the model cannot hand the client a made-up link.
export function removeUnverifiedUrls(text, retrievedUrls) {
  let removed = 0;
  const cleaned = text.replace(URL_REGEX, (match) => {
    const url = match.replace(/[.,;:!?*_]+$/, ""); // drop trailing punctuation/markdown
    const trailing = match.slice(url.length);
    if (retrievedUrls.has(normalizeUrl(url))) return match;
    removed++;
    return `[unverified link removed]${trailing}`;
  });
  return { text: cleaned, removed };
}

// Builds the final response string with honesty notes where needed.
export function buildFinalResponse(messages) {
  const answer = extractFinalText(messages);
  if (!answer) return "";

  const evidence = collectSearchEvidence(messages);
  const { text, removed } = removeUnverifiedUrls(answer, evidence.urls);
  const notes = [];

  if (evidence.successfulSearches === 0) {
    notes.push(
      evidence.searchCalls === 0
        ? "Note: No web search was performed for this answer, so market requirements are general guidance, not verified current data."
        : "Note: Web search failed or returned no results, so market requirements are general guidance, not verified current data."
    );
  }
  if (removed > 0) {
    notes.push(`Note: ${removed} link(s) not found in the search results were removed.`);
  }

  // If the model forgot to cite any real source, list what search returned.
  const citesARealSource = [...evidence.urls].some((u) => text.includes(u));
  if (evidence.urls.size > 0 && !citesARealSource) {
    notes.push(`Sources retrieved by search:\n${[...evidence.urls].map((u) => `- ${u}`).join("\n")}`);
  }

  return notes.length > 0 ? `${text}\n\n${notes.join("\n\n")}` : text;
}
