import { callAgent } from "../llm/helpers";
import { DOCUMENTS } from "../data/documents";
import { describeTask, type SubagentTask } from "./context";

export async function runDocumentAnalysisSubagent(task: SubagentTask): Promise<string> {
  const system =
    `You are a document analysis subagent. You have no memory of other agents; everything you need is in ` +
    `the task message. Use ONLY the provided documents as evidence. If the documents say nothing about your ` +
    `subtopic, reply exactly: "NOT COVERED IN PROVIDED DOCUMENTS". Otherwise write 80-150 words, citing ` +
    `document ids in brackets, and note any agreement or conflict with the prior agents' context.`;

  // The documents are passed explicitly: the subagent cannot see our DOCUMENTS array.
  const docs = DOCUMENTS.map((d) => `[${d.id}]\n${d.text}`).join("\n\n");
  const prompt = `${describeTask(task)}\n\nDOCUMENTS:\n${docs}`;
  return callAgent(system, prompt);
}
