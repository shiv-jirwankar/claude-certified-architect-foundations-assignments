import type { Findings, ResearchReport, Subtopic } from "../types";
import { COVERAGE_THRESHOLD, MAX_REFINEMENT_ROUNDS } from "../config";
import { researchSubtopic } from "../subagents/researchSubtopic";
import { decomposeTopic } from "./decompose";
import { evaluateCoverage } from "./coverage";
import { writeReport } from "./report";

/** Tasks 1 + 5: the hub. Decomposes, delegates, evaluates, refines, reports. */
export async function coordinateResearch(topic: string): Promise<ResearchReport> {
  const researchGoal = `Produce a comprehensive, balanced research report on "${topic}" covering its full breadth.`;

  // 1) Decompose
  const subtopics = await decomposeTopic(topic);
  console.log(`\n[coordinator] ${subtopics.length} subtopics: ${subtopics.map((s) => s.name).join(" | ")}`);

  // 2) First delegation: all subtopics in parallel (each subagent call is independent)
  const findings: Findings = new Map();
  const firstPass = await Promise.all(
    subtopics.map(async (s) => ({ s, result: await researchSubtopic(topic, researchGoal, s, []) })),
  );
  for (const { s, result } of firstPass) findings.set(s.name, [result]);

  // 3) Evaluate -> refine loop
  let coverage = await evaluateCoverage(topic, subtopics, findings);
  let round = 0;

  while (coverage.score < COVERAGE_THRESHOLD && round < MAX_REFINEMENT_ROUNDS) {
    round++;
    console.log(`[coordinator] Round ${round}: coverage ${(coverage.score * 100).toFixed(0)}%, refining...`);

    // Gaps in existing subtopics -> targeted follow-up queries
    const gaps = coverage.items.filter((i) => i.status !== "well_covered");

    // Whole areas the decomposition missed -> add them as new subtopics (coordinator-level fix)
    for (const extra of coverage.missing_from_decomposition) {
      console.log(`  + decomposition gap, adding subtopic: ${extra.name}`);
      subtopics.push(extra);
      findings.set(extra.name, []);
    }

    const tasks = [
      ...gaps
        .map((g) => ({
          s: subtopics.find((s) => s.name.toLowerCase() === g.subtopic.toLowerCase()),
          focus: g.follow_up_query || g.gap,
        }))
        .filter((t): t is { s: Subtopic; focus: string } => t.s !== undefined),
      ...coverage.missing_from_decomposition.map((extra) => ({ s: extra, focus: "" })),
    ];

    const results = await Promise.all(
      tasks.map(async (t) => {
        console.log(`  -> re-delegating "${t.s.name}"${t.focus ? `: ${t.focus}` : ""}`);
        const existing = findings.get(t.s.name) ?? [];
        return {
          name: t.s.name,
          result: await researchSubtopic(topic, researchGoal, t.s, existing, t.focus || undefined),
        };
      }),
    );
    for (const r of results) findings.set(r.name, [...(findings.get(r.name) ?? []), r.result]);

    coverage = await evaluateCoverage(topic, subtopics, findings);
  }

  if (coverage.score < COVERAGE_THRESHOLD) {
    console.warn(
      `[WARN] Stopped at coverage ${(coverage.score * 100).toFixed(0)}% after ${round} refinement rounds (max ${MAX_REFINEMENT_ROUNDS}).`,
    );
  }

  // 4) Write the report
  const markdown = await writeReport(topic, subtopics, findings, coverage);
  return { topic, subtopics, coverage, refinementRounds: round, markdown };
}
