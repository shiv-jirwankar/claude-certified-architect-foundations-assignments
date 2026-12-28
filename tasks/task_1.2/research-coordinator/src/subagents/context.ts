import type { Subtopic } from "../types";

/** Everything a subagent is allowed to know. It has no other source of information. */
export interface SubagentTask {
  topic: string; // the overall topic (so the subagent knows the big picture)
  researchGoal: string; // why we are researching it
  subtopic: Subtopic; // the exact slice assigned
  priorContext: string; // anything earlier agents already found (may be empty)
  focus?: string; // targeted follow-up query during refinement
}

/** Builds the full prompt text. A subagent sees ONLY this, nothing else. */
export function describeTask(task: SubagentTask): string {
  return [
    `OVERALL TOPIC: ${task.topic}`,
    `RESEARCH GOAL: ${task.researchGoal}`,
    `YOUR ASSIGNED SUBTOPIC: ${task.subtopic.name}`,
    `SUBTOPIC SCOPE: ${task.subtopic.description}`,
    task.focus
      ? `TARGETED FOLLOW-UP (the coordinator found a gap, answer this specifically): ${task.focus}`
      : `This is the first pass: give a substantive overview.`,
    `CONTEXT FROM PRIOR AGENTS / EARLIER ROUNDS:\n${task.priorContext || "(none yet)"}`,
  ].join("\n\n");
}
