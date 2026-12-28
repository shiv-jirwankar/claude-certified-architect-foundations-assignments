import type Anthropic from "@anthropic-ai/sdk";
import type { CoverageAssessment, Findings, Subtopic } from "../types";
import { callStructured } from "../llm/helpers";
import { COORDINATOR_SYSTEM } from "./prompts";

/** Task 4: combine all findings into one text block, grouped by subtopic. */
export function aggregate(subtopics: Subtopic[], findings: Findings): string {
  return subtopics
    .map((s) => `### ${s.name}\n${(findings.get(s.name) ?? ["(no findings)"]).join("\n\n---\n\n")}`)
    .join("\n\n");
}

/** Task 4: grade each subtopic and flag areas the decomposition itself missed. */
export async function evaluateCoverage(
  topic: string,
  subtopics: Subtopic[],
  findings: Findings,
): Promise<CoverageAssessment> {
  const schema: Anthropic.Tool["input_schema"] = {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            subtopic: { type: "string", description: "Exact subtopic name from the list" },
            status: { type: "string", enum: ["well_covered", "partially_covered", "missing"] },
            gap: { type: "string", description: "What is missing; empty string if well covered" },
            follow_up_query: {
              type: "string",
              description: "A targeted research query to fill the gap; empty string if well covered",
            },
          },
          required: ["subtopic", "status", "gap", "follow_up_query"],
        },
      },
      missing_from_decomposition: {
        type: "array",
        description: "Major areas of the topic that NO subtopic covers. Empty if the decomposition is complete.",
        items: {
          type: "object",
          properties: { name: { type: "string" }, description: { type: "string" } },
          required: ["name", "description"],
        },
      },
    },
    required: ["items", "missing_from_decomposition"],
  };

  const prompt = `Original topic: "${topic}"

Planned subtopics:
${subtopics.map((s) => `- ${s.name}: ${s.description}`).join("\n")}

Combined findings from the subagents:
${aggregate(subtopics, findings)}

Evaluate coverage. For EACH planned subtopic return a status:
- well_covered: findings contain substantive specifics (how it works, status, advantages, limitations)
- partially_covered: some substance but important aspects are thin or unsupported
- missing: little or nothing useful (e.g. "NOT COVERED" from every source)
Also list any major area of the original topic that none of the planned subtopics address.
Be strict: do not mark something well_covered just because it was mentioned.`;

  const raw = await callStructured<Omit<CoverageAssessment, "score">>(
    COORDINATOR_SYSTEM,
    prompt,
    "submit_coverage_assessment",
    "Submit the coverage assessment.",
    schema,
  );

  const well = raw.items.filter((i) => i.status === "well_covered").length;
  const total = raw.items.length + raw.missing_from_decomposition.length;
  return { ...raw, score: total === 0 ? 0 : well / total };
}
