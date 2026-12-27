/*
Eg of the workflow:
* User asks question in the following manner: 'Look at the share price of Tata Motors
and then let me know how much 20 shares will cost along with 1.5% of brokerage.

* Claude will then think - 'I don't know the current market price of Tata Motors, let me 
fetch it from the web.

* Once the current market price of Tata Motors is known, then Claude will use another tool called - 'Calculator'
to calculate the total price.
*/

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
    apiKey: process.env['ANTHROPIC_API_KEY']
});

const tools: Anthropic.Tool[] = [
    {
        name: "calculator",
        description: "Evaluate an arithmetic expression and returns the result."+
      "Supports + - * / % ^ and parentheses. Use this for ANY math instead of computing in your head.",
        input_schema: {
            type: "object",
            properties: {
                expression: {
                type: "string",
                description: "The arithmetic expression, eg: '(142.5 * 37) * 1.1025'",
                }
            },
            required: ["expression"]
            }
    },
    {
        name: "web_search",
        description: "Searches the web and returns a list of result snippets. Use this to look up facts," + "prices or figures you do not know. Does not do any calculations",
        input_schema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: "The search query"
                },
                required: ["query"],
            }
        }
    }
];

/**
 * Providing a hard coded web search result instead of invoking real web search
 * @param query 
 * @returns 
 */
function webSearchResults(query: string): string {
    if(query.toLowerCase().includes('acme')) {
        return JSON.stringify([{
             { title: "ACME Corp (ACME) Stock Quote", snippet: "ACME Corp shares last traded at $142.50 USD." },
      { title: "ACME Corp investor relations", snippet: "ACME Corp is headquartered in Austin, TX." },
    ]);
  }
  return JSON.stringify([
    { title: "No strong match", snippet: `Mock result for "${query}". No specific data available.` }
  ])
};

/** Small recursive-descent parser so we never call eval() on model-written input. */
function evaluateExpression(expr: string): number {
  const cleaned = expr.replace(/\s+/g, "");
  const tokens = cleaned.match(/\d+\.?\d*|\.\d+|[-+*/^%()]/g);
  if (!tokens || tokens.join("") !== cleaned) {
    throw new Error(`Invalid expression: "${expr}"`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const isOp = (t: string | undefined, ops: string[]) => t !== undefined && ops.includes(t);

  function parseExpr(): number {
    let value = parseTerm();
    while (isOp(peek(), ["+", "-"])) {
      const op = next();
      const rhs = parseTerm();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm(): number {
    let value = parsePower();
    while (isOp(peek(), ["*", "/", "%"])) {
      const op = next();
      const rhs = parsePower();
      if (op === "*") value *= rhs;
      else if (op === "/") {
        if (rhs === 0) throw new Error("Division by zero");
        value /= rhs;
      } else value %= rhs;
    }
    return value;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === "^") {
      next();
      return base ** parsePower(); // right-associative
    }
    return base;
  }

  function parseUnary(): number {
    const t = peek();
    if (t === "-") { next(); return -parseUnary(); }
    if (t === "+") { next(); return parseUnary(); }
    if (t === "(") {
      next();
      const v = parseExpr();
      if (next() !== ")") throw new Error("Missing closing parenthesis");
      return v;
    }
    const num = next();
    if (num === undefined || Number.isNaN(Number(num))) {
      throw new Error("Unexpected token in expression");
    }
    return Number(num);
  }

  const result = parseExpr();
  if (pos !== tokens.length) throw new Error("Unexpected trailing tokens");
  return result;
}

/** Stub: returns canned results so the test is deterministic. */
function webSearchStub(query: string): string {
  const q = query.toLowerCase();
  if (q.includes("acme")) {
    return JSON.stringify([
      { title: "ACME Corp (ACME) Stock Quote", snippet: "ACME Corp shares last traded at $142.50 USD." },
      { title: "ACME Corp investor relations", snippet: "ACME Corp is headquartered in Austin, TX." },
    ]);
  }
  return JSON.stringify([
    { title: "No strong match", snippet: `Mock result for "${query}". No specific data available.` },
  ]);
}

function executeTool(name: string, input: Record<string, unknown>): { content: string, isError: boolean} {
    try{
    switch(name) {
        case 'calculator': return {
            content: String(evaluateExpression(String(input.expression))), isError: false
        }
    
        case 'web_search': {
            return {
                content: webSearchResults(String(input.query)), isError: false
            }
        }

        default: return {
            content: 'No matching tools!!1', isError: true
        }
        }
    }
catch(err) {
       return { content: err instanceof Error ? err.message : String(err), isError: true };
}
}

function extractText(response: Anthropic.Message): string {
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

export async function runAgent(userPrompt: string): Promise<string> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: userPrompt }];
  let iterations = 0;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      tools,
      messages,
    });

    console.log(`[iteration ${iterations}] stop_reason=${response.stop_reason}`);

    // Task 4: end_turn => Claude is done; return the final text.
    if (response.stop_reason === "end_turn") {
      return extractText(response);
    }

    // Task 3: tool_use => run the tools, feed results back, loop again.
    if (response.stop_reason === "tool_use") {
      // 1) Append the FULL assistant content (text + tool_use blocks) to history.
      messages.push({ role: "assistant", content: response.content });

      // 2) Execute every tool_use block (Claude may request several in one turn).
      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== "tool_use") continue;
        console.log(`  -> tool: ${block.name}`, JSON.stringify(block.input));
        const { content, isError } = executeTool(block.name, block.input as Record<string, unknown>);
        console.log(`  <- result${isError ? " (error)" : ""}: ${content}`);
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id, // must match the tool_use block's id
          content,
          is_error: isError,
        });
      }

      // 3) All results go back in ONE user message.
      messages.push({ role: "user", content: toolResults });
      continue;
    }

    // Any other stop_reason (max_tokens, refusal, ...) is not something this loop
    // can safely continue from, so fail loudly instead of guessing.
    throw new Error(`Unhandled stop_reason: ${response.stop_reason}`);
  }

  // Task 6: only reached if the cap was hit, which signals a bug or a runaway loop.
  console.warn(
    `[WARN] Agent hit MAX_ITERATIONS (${MAX_ITERATIONS}) without end_turn. Aborting.`,
  );
  throw new Error(`Agent did not finish within ${MAX_ITERATIONS} iterations`);
}

// ---------------------------------------------------------------------------
// Task 5: Sequential multi-tool test (search -> calculate -> answer)
// ---------------------------------------------------------------------------
async function main() {
  const prompt =
    "Look up the current share price of ACME Corp, then calculate the total cost of " +
    "buying 37 shares including a 2.5% brokerage fee.";

  console.log(`User: ${prompt}\n`);
  const answer = await runAgent(prompt);
  console.log(`\nFinal answer:\n${answer}`);
  // Expected: price 142.50 -> 142.5 * 37 * 1.025 = 5404.3125 (about $5,404.31)
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});