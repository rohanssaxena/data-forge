export type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type SectionStatus = "not_started" | "in_progress" | "complete";

export type SectionMeta = {
  id: SectionId;
  name: string;
  subtitle: string;
  short: string;
  implemented: boolean;
};

export const SECTIONS: SectionMeta[] = [
  { id: 1, name: "Initial Data Inspection", subtitle: "Get an overview of your set", short: "Inspect", implemented: true },
  { id: 2, name: "Invalid Data", subtitle: "Identify and fix invalid data", short: "Invalid", implemented: true },
  { id: 3, name: "Outliers", subtitle: "Identify and correct outliers", short: "Outliers", implemented: true },
  { id: 4, name: "Feature Engineering", subtitle: "Create new features", short: "Engineer", implemented: false },
  { id: 5, name: "Category Encoding", subtitle: "Turn categories into numerals", short: "Encode", implemented: false },
  { id: 6, name: "Split", subtitle: "Split into train and test sets", short: "Split", implemented: false },
  { id: 7, name: "Correlation", subtitle: "Remove redundant features", short: "Correlate", implemented: false },
  { id: 8, name: "Z-Score & Scale", subtitle: "Normalize your data", short: "Scale", implemented: false },
  { id: 9, name: "Principal Component Analysis", subtitle: "One last review", short: "PCA", implemented: false },
];

export type Theme = "light" | "dark";

export type InvalidCaseKind = "null" | "nan" | "in" | "lt" | "lte" | "gt" | "gte" | "eq" | "range";

export type InvalidCase = {
  id: string;
  column: string;
  label: string;
  kind: InvalidCaseKind;
  values: string[];
  fix: {
    action: "drop" | "impute_mean" | "impute_median" | "impute_mode" | "fill" | "keep";
    fillValue: string;
  };
  checked: boolean;
  highlight: boolean;
  color: string;
};

export type OutlierRule = {
  id: string;
  column: string;
  min: number | "";
  max: number | "";
  action: "drop" | "cap" | "keep";
  checked: boolean;
};
