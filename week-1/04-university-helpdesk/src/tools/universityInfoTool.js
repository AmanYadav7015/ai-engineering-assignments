import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { universityInformation, availableTopics } from "../data/universityInformation.js";

// A few common alternative words mapped to the official topic names.
const topicAliases = {
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  "end-term": "examination",
  fee: "fees",
  payment: "fees",
  tuition: "fees",
  assignment: "assignments",
  "late submission": "assignments",
  scholarships: "scholarship",
  cgpa: "scholarship",
};

/**
 * Plain JavaScript lookup (no AI involved).
 * Normalizes case/extra spaces, resolves aliases, then finds the matching topic.
 * Returns { found: true, topic, information } or { found: false, ... }.
 */
export function getUniversityInformation(topic) {
  const normalized = String(topic ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  const resolved = topicAliases[normalized] ?? normalized;

  const match = universityInformation.find((item) => item.topic === resolved);

  if (!match) {
    return {
      found: false,
      topic: normalized,
      message: `No university information is available for "${normalized}".`,
      availableTopics,
    };
  }

  return { found: true, topic: match.topic, information: match.information };
}

// LangChain tool: name/description/schema are what the LLM sees;
// the callback runs here on our server when the agent requests it.
export const universityInfoTool = tool(
  async ({ topic }) => {
    const result = getUniversityInformation(topic);
    console.log(`[tool] get_university_information(topic="${topic}") ->`, result.found ? "found" : "not found");
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieves the official university policy or information for ONE topic. " +
      `Available topics: ${availableTopics.join(", ")}. ` +
      "Call it once per topic; call it multiple times if the question covers several topics. " +
      "Returns found=false when no information exists for the topic.",
    schema: z.object({
      topic: z
        .string()
        .min(1)
        .describe(`A single university topic, e.g. one of: ${availableTopics.join(", ")}`),
    }),
  },
);
