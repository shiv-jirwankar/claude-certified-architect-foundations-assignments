import type Anthropic from "@anthropic-ai/sdk";
import { callAgent } from "../llm/helpers";
import { USE_WEB_SEARCH } from "../config";
import { describeTask, type SubagentTask } from "./context";

const webSearchTool: Anthropic.Messages.ToolUnion = {
  type: "web_search_20250305",
  name: "web_search",
  max_uses: 3,
};

export async function runWebSearchSubagent(task: SubagentTask): Promise<string> {
  const system =
    `You are a web research subagent. You have no memory of other agents or earlier steps; ` +
    `everything you need is in the task message. ` +
    (USE_WEB_SEARCH
      ? `Use the web search tool to find current information. `
      : `No search tool is available, so answer from your own knowledge and clearly flag uncertainty. `) +
    `Write 150-250 words of concrete findings (how it works, current status, key advantages, key limitations). ` +
    `Stay strictly on your assigned subtopic.`;

  return callAgent(system, describeTask(task), USE_WEB_SEARCH ? [webSearchTool] : undefined);
}
