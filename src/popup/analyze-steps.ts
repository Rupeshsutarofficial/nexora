export type AnalyzeStepStatus = "pending" | "active" | "done";

export const ANALYZE_STEPS = [
  {
    id: "read",
    title: "Reading listing details",
    description: "URL and page content collected",
    durationMs: 400,
  },
  {
    id: "extract",
    title: "Extracting property characteristics",
    description: "Price, area, rooms and features",
    durationMs: 500,
  },
  {
    id: "description",
    title: "Analyzing description",
    description: "Identifying additional property details",
    durationMs: 600,
  },
  {
    id: "map",
    title: "Mapping CRM fields",
    description: "Preparing data for your CRM",
    durationMs: 500,
  },
  {
    id: "validate",
    title: "Validating property data",
    description: "Checking completeness and accuracy",
    durationMs: 400,
  },
] as const;

export function progressPercent(activeIndex: number): number {
  if (activeIndex < 0) {
    return 0;
  }
  const total = ANALYZE_STEPS.length;
  const done = Math.min(activeIndex + 1, total);
  return Math.round((done / total) * 100);
}