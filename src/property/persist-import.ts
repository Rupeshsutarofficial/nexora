import { buildImportPreview } from "src/property/import-export";
import { commitPropertyImport } from "src/property/import-commit";
import { findPropertyBySourceUrl } from "src/property/listing-url";
import { PropertyRecord } from "src/property/schema";

export interface PersistImportResult {
  records: PropertyRecord[];
  record?: PropertyRecord;
  addedCount: number;
  updatedCount: number;
}

/** Validate and upsert one import payload into chrome.storage.local. */
export async function persistImportPayload(
  payload: Record<string, unknown>,
  existingRecords: PropertyRecord[],
  options?: { skipDuplicateRefMerge?: boolean }
): Promise<PersistImportResult> {
  const preview = buildImportPreview([payload], existingRecords);
  if (preview.validCount === 0) {
    const firstErr = preview.rows.find((r) => !r.valid);
    throw new Error(firstErr?.errors.join(" · ") || "Invalid property data.");
  }
  const skipDuplicates = options?.skipDuplicateRefMerge === true;
  const { records, addedCount, updatedCount } = await commitPropertyImport(preview, skipDuplicates, existingRecords);

  const sourceUrl = typeof payload.sourceUrl === "string" ? payload.sourceUrl : undefined;
  let record: PropertyRecord | undefined;
  if (sourceUrl) {
    record = findPropertyBySourceUrl(records, sourceUrl);
  }
  if (!record) {
    const row = preview.rows.find((r) => r.valid && r.record);
    if (row?.record) {
      record = records.find((r) => r.id === row.record!.id) || records[records.length - 1];
    }
  }
  return { records, record, addedCount, updatedCount };
}