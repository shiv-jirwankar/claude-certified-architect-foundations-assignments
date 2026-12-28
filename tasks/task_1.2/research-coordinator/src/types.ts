export interface Subtopic {
  name: string;
  description: string;
}

export type CoverageStatus = "well_covered" | "partially_covered" | "missing";

export interface CoverageItem {
  subtopic: string;
  status: CoverageStatus;
  gap: string; // what is missing (empty if well covered)
  follow_up_query: string; // targeted query to fill the gap (empty if well covered)
}

export interface CoverageAssessment {
  items: CoverageItem[];
  missing_from_decomposition: Subtopic[]; // areas the decomposition itself overlooked
  score: number; // 0..1
}

export interface ResearchReport {
  topic: string;
  subtopics: Subtopic[];
  coverage: CoverageAssessment;
  refinementRounds: number;
  markdown: string;
}

/** subtopic name -> list of findings chunks collected so far */
export type Findings = Map<string, string[]>;
