import type Anthropic from "@anthropic-ai/sdk";
import { client } from "./client";
import { MODEL } from "../config";

/** Join all text blocks of a response into one string. */
export function textOf(res: Anthropic.Message): string {
  return res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

/**
 * Get reliable structured output by FORCING Claude to call a tool whose
 * input_schema is the JSON shape we want. No fragile "please reply in JSON" parsing.
 */
export async function callStructured<T>(
  system: string,
  userPrompt: string,
  toolName: string,
  toolDescription: string,
  schema: Anthropic.Tool["input_schema"],
): Promise<T> {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system,
    tools: [{ name: toolName, description: toolDescription, input_schema: schema }],
    tool_choice: { type: "tool", name: toolName },
    messages: [{ role: "user", content: userPrompt }],
  });
  const block = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
  if (!block) throw new Error(`Expected a ${toolName} tool call but got stop_reason=${res.stop_reason}`);
  return block.input as T;
}

/** One subagent invocation: a fresh conversation containing only what we put in `user`. */
export async function callAgent(
  system: string,
  user: string,
  tools?: Anthropic.Messages.ToolUnion[],
): Promise<string> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: user }];
  // pause_turn: the API paused a long server-side tool turn; resend to continue it.
  for (let i = 0; i < 5; i++) {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system,
      messages,
      ...(tools ? { tools } : {}),
    });
    if (res.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: res.content });
      continue;
    }
    return textOf(res);
  }
  throw new Error("Subagent did not finish after repeated pause_turn");
}
