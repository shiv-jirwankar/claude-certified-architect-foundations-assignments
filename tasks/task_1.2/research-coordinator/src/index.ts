/**
 * Entry point. Task 6: test with "renewable energy technologies" and verify
 * that solar, wind, geothermal, tidal, biomass, and fusion are all covered.
 *
 * Run: npm start
 */
import { coordinateResearch } from "./coordinator/coordinator";

const REQUIRED = ["solar", "wind", "geothermal", "tidal", "biomass", "fusion"];

async function main() {
  const topic = "renewable energy technologies";
  const report = await coordinateResearch(topic);

  console.log("\n================ COVERAGE ================");
  for (const i of report.coverage.items) console.log(`${i.status.padEnd(18)} ${i.subtopic}`);
  console.log(`Score: ${(report.coverage.score * 100).toFixed(0)}% after ${report.refinementRounds} refinement round(s)`);

  console.log("\n================ REPORT ================\n");
  console.log(report.markdown);

  console.log("\n================ VERIFICATION ================");
  const names = report.subtopics.map((s) => s.name.toLowerCase()).join(" | ");
  const body = report.markdown.toLowerCase();
  let allOk = true;
  for (const kw of REQUIRED) {
    const inDecomposition = names.includes(kw);
    const inReport = body.includes(kw);
    console.log(`${inDecomposition && inReport ? "PASS" : "FAIL"}  ${kw}  (subtopic: ${inDecomposition}, in report: ${inReport})`);
    if (!inDecomposition || !inReport) allOk = false;
  }
  if (!allOk) {
    console.log("\nA FAIL for a subtopic missing from the decomposition means the root cause is the coordinator's decomposition, not the subagents.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
