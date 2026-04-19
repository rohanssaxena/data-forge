export type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type SectionStatus = "not_started" | "in_progress" | "complete";

export const SECTIONS: { id: SectionId; name: string; short: string }[] = [
  { id: 1, name: "Initial Data Inspection", short: "Inspect" },
  { id: 2, name: "Fix Missing & Invalid Data", short: "Missing" },
  { id: 3, name: "Outliers", short: "Outliers" },
  { id: 4, name: "Feature Engineering", short: "Engineer" },
  { id: 5, name: "Encode Categorical", short: "Encode" },
  { id: 6, name: "Train/Test Split", short: "Split" },
  { id: 7, name: "Find Relationships", short: "Relate" },
  { id: 8, name: "Z-score / Scale", short: "Scale" },
  { id: 9, name: "PCA", short: "PCA" },
  { id: 10, name: "Export", short: "Export" },
];

export type Theme = "light" | "dark";
