import Anthropic from "@anthropic-ai/sdk";

/** The single shared Anthropic client. Reads ANTHROPIC_API_KEY from the environment. */
export const client = new Anthropic();
