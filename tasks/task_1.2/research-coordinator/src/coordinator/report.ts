import type { CoverageAssessment, Findings, Subtopic } from "../types";
import { client } from "../llm/client";
import { textOf } from "../llm/helpers";
import { MODEL } from "../config";
import { COORDINATOR_SYSTEM } from "./prompts";
import { aggregate } from "./coverage";

/** Final step: the coordinator writes the report from the findings only. */
export async function writeReport(
  topic: string,
  subtopics: Subtopic[],
  findings: Findings,
  coverage: CoverageAssessment,
): Promise<string> {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    system: COORDINATOR_SYSTEM,
    messages: [
      {
        role: "user",
        content:
          `Write the final research report on "${topic}" in Markdown.\n` +
          `Structure: a short introduction, ONE section per subtopic below (use its name as the heading), ` +
          `then a short comparison/conclusion. Base everything ONLY on the findings provided; do not add ` +
          `outside facts. If a subtopic is not fully covered, say so briefly in its section.\n\n` +
          `Coverage score: ${(coverage.score * 100).toFixed(0)}%\n\n` +
          `Subtopics: ${subtopics.map((s) => s.name).join("; ")}\n\n` +
          `FINDINGS:\n${aggregate(subtopics, findings)}`,
      },
    ],
  });
  if (res.stop_reason === "max_tokens") console.warn("[WARN] Report was truncated (max_tokens).");
  return textOf(res);
}
