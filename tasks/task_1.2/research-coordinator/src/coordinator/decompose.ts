import type Anthropic from "@anthropic-ai/sdk";
import type { Subtopic } from "../types";
import { callStructured } from "../llm/helpers";
import { MIN_SUBTOPICS } from "../config";
import { COORDINATOR_SYSTEM } from "./prompts";

/** Task 2: break a broad topic into at least MIN_SUBTOPICS distinct subtopics. */
export async function decomposeTopic(topic: string): Promise<Subtopic[]> {
  const schema: Anthropic.Tool["input_schema"] = {
    type: "object",
    properties: {
      subtopics: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string", description: "Short subtopic name, e.g. 'Geothermal energy'" },
            description: { type: "string", description: "One sentence on what research should cover" },
          },
          required: ["name", "description"],
        },
      },
    },
    required: ["subtopics"],
  };

  const prompt = `Research topic: "${topic}"

Break this topic into distinct, non-overlapping subtopics that together cover its FULL breadth.
Rules:
- At least ${MIN_SUBTOPICS} subtopics (more if the topic is broad).
- Before finalizing, think through every major branch or category of the topic, including established,
  emerging, and experimental ones. Do not stop at the two or three most famous.
- Each subtopic must be specific enough to research on its own.`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const out = await callStructured<{ subtopics: Subtopic[] }>(
      COORDINATOR_SYSTEM,
      prompt,
      "submit_subtopics",
      "Submit the list of subtopics for the research topic.",
      schema,
    );
    if (out.subtopics.length >= MIN_SUBTOPICS) return out.subtopics;
    console.warn(`[WARN] Decomposition returned only ${out.subtopics.length} subtopics. Retrying...`);
  }
  throw new Error(`Decomposition failed to produce at least ${MIN_SUBTOPICS} subtopics`);
}
