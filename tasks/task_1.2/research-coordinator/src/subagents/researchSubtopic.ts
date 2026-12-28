import type { Subtopic } from "../types";
import { runWebSearchSubagent } from "./webSearchAgent";
import { runDocumentAnalysisSubagent } from "./documentAgent";

/**
 * Researches one subtopic with both subagents. They run sequentially so the
 * document agent receives the web agent's findings as explicit prior context.
 */
export async function researchSubtopic(
  topic: string,
  researchGoal: string,
  subtopic: Subtopic,
  existing: string[],
  focus?: string,
): Promise<string> {
  const web = await runWebSearchSubagent({
    topic,
    researchGoal,
    subtopic,
    focus,
    priorContext: existing.join("\n\n---\n\n"),
  });
  const docs = await runDocumentAnalysisSubagent({
    topic,
    researchGoal,
    subtopic,
    focus,
    priorContext: [...existing, `WEB SUBAGENT FINDINGS:\n${web}`].join("\n\n---\n\n"),
  });
  return `WEB RESEARCH:\n${web}\n\nDOCUMENT ANALYSIS:\n${docs}`;
}
