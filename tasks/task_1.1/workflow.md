# Multi-Tool Agent Loop: Flow

## The task in one line

Build a TypeScript loop that lets Claude call tools (a calculator and a fake web search) on its own, and stop only when `stop_reason` says it is finished.

## The two tools

| Tool | Input | Output |
|---|---|---|
| `calculator` | `expression` (string) | the numeric result |
| `web_search` | `query` (string) | mock search results |

## The one rule that matters

| `stop_reason` | Meaning | Your code does |
|---|---|---|
| `tool_use` | Claude wants a tool run | Run the tool, append the result, call Claude again |
| `end_turn` | Claude is done | Return the final text and stop |

Do not decide to stop by parsing Claude's text or by counting iterations. The cap of 20 is only an emergency brake.

## Example

**User input:**

> Look up the current share price of ACME Corp, then calculate the total cost of buying 37 shares including a 2.5% brokerage fee.

### Round 1

1. Code sends the question and both tool definitions to Claude.
2. Claude does not know the price, so it picks `web_search`.
3. Response: `stop_reason: "tool_use"`, tool `web_search`, input `{ "query": "ACME Corp share price" }`.
4. Code runs the fake search. Result: "ACME Corp shares last traded at $142.50."
5. Code appends two messages to history:
   - the assistant message (Claude's full response, including the `tool_use` block)
   - a user message containing a `tool_result` with the matching `tool_use_id`
6. Code calls Claude again.

### Round 2

1. Claude now knows the price and needs math, so it picks `calculator`.
2. Response: `stop_reason: "tool_use"`, tool `calculator`, input `{ "expression": "142.5 * 37 * 1.025" }`.
3. Code runs the calculator. Result: `5404.3125`.
4. Code appends the assistant message and the `tool_result` message.
5. Code calls Claude again.

### Round 3

1. Claude has everything it needs.
2. Response: `stop_reason: "end_turn"` with text such as: "ACME shares are $142.50. Buying 37 shares with the 2.5% fee costs about $5,404.31."
3. Code sees `end_turn`, returns the text, and the loop exits.

## Flow diagram

```
User question
     |
     v
+--------------------+
| messages.create()  |<-----------------------+
+--------------------+                        |
     |                                        |
     v                                        |
 check stop_reason                            |
     |                                        |
     +-- tool_use --> run tool(s)             |
     |                append assistant msg    |
     |                append tool_result msg -+
     |
     +-- end_turn --> return final text (done)
     |
     +-- iterations >= 20 --> log warning, abort (safety cap only)
```

## Details that are easy to get wrong

- Append the **entire** assistant `content` array to history, not only the tool block.
- Each `tool_result` must carry the `tool_use_id` of the `tool_use` block it answers.
- Claude may request several tools in one turn. Return all results together in one user message.
- Return tool errors as `is_error: true` results so Claude can recover, instead of crashing the loop.
- Send the full `messages` history on every call. The API is stateless.
- The iteration cap should never fire in normal use. If it does, treat it as a bug.

## Files

- `agent-loop.ts`: the full implementation
- Run with: `npx tsx task1.1.ts`