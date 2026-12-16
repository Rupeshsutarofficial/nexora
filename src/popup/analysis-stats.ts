import { buildImportPreview } from "src/property/import-export";

const REVIEW_PATHS = [
  ["location", "zona"],
  ["contract", "tipologiaDettagliata"],
  ["measurements", "nRiferimento"],
  ["energy", "classificazioneEnergetica"],
  ["energy", "classeEnergetica"],
] as const;

function getPath(obj: Record<string, unknown>, path: readonly string[]): unknown {
  let cur: unknown = obj;
  for (const key of path) {
    if (!cur || typeof cur !== "object") {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

function isEmptyValue(v: unknown): boolean {
  return v === undefined || v === null || v === "" || v === false;
}

export function countPopulatedFields(value: unknown): number {
  let count = 0;
  const walk = (v: unknown) => {
    if (isEmptyValue(v)) {
      return;
    }
    if (Array.isArray(v)) {
      v.forEach(walk);
      return;
    }
    if (typeof v === "object" && v !== null) {
      Object.values(v).forEach(walk);
      return;
    }
    count += 1;
  };
  walk(value);
  return count;
}

export function countFieldsNeedingReview(payload: Record<string, unknown>, previewErrors: string[]): number {
  let missing = REVIEW_PATHS.filter((path) => isEmptyValue(getPath(payload, path))).length;
  if (previewErrors.length) {
    missing += Math.min(previewErrors.length, 5);
  }
  return missing;
}

export function analyzePayload(
  payload: Record<string, unknown>,
  existingRecords: Parameters<typeof buildImportPreview>[1]
) {
  const preview = buildImportPreview([payload], existingRecords);
  const row = preview.rows[0];
  return {
    preview,
    extractedCount: countPopulatedFields(payload),
    reviewCount: countFieldsNeedingReview(payload, row?.errors ?? []),
    valid: row?.valid ?? false,
    record: row?.record,
  };
}

export function formatEuro(price?: number): string | undefined {
  if (!price || !Number.isFinite(price)) {
    return undefined;
  }
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(price);
}