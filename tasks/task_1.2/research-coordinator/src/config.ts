/** Central configuration. Change behavior here, not inside the logic files. */

export const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-5-5";

/** Gives the web subagent the real server-side web search tool (must be enabled in Console). */
export const USE_WEB_SEARCH = process.env.USE_WEB_SEARCH === "true";

/** Task 2: minimum number of subtopics the decomposition must produce. */
export const MIN_SUBTOPICS = 5;

/** Task 5: share of subtopics that must be "well covered" to stop refining (1.0 = 100%). */
export const COVERAGE_THRESHOLD = 1.0;

/** Task 5: safety bound on refinement rounds. The coverage check is the real stopping condition. */
export const MAX_REFINEMENT_ROUNDS = 3;
