import { ImportPreviewResult, propertyImportDuplicateKey } from "src/property/import-export";
import { listingUrlsMatch } from "src/property/listing-url";
import { PropertyRecord } from "src/property/schema";
import { loadProperties, saveProperties } from "src/property/storage";

/** Merge validated import rows into chrome.storage.local (upsert by id or reference + comune). */
export async function commitPropertyImport(
  preview: ImportPreviewResult,
  skipDuplicates: boolean,
  existing?: PropertyRecord[]
): Promise<{ records: PropertyRecord[]; addedCount: number; updatedCount: number }> {
  const merged = [...(existing ?? (await loadProperties()))];
  let addedCount = 0;
  let updatedCount = 0;

  preview.rows.forEach((row) => {
    if (!row.valid || !row.record) {
      return;
    }
    const incoming = row.record;
    let idx = merged.findIndex((r) => r.id === incoming.id);
    if (idx < 0 && incoming.sourceUrl?.trim()) {
      idx = merged.findIndex((r) => listingUrlsMatch(r.sourceUrl, incoming.sourceUrl));
    }
    if (idx < 0) {
      const dk = propertyImportDuplicateKey(incoming);
      if (dk) {
        idx = merged.findIndex((r) => propertyImportDuplicateKey(r) === dk);
      }
    }

    if (idx >= 0) {
      const prev = merged[idx];
      merged[idx] = {
        ...incoming,
        id: prev.id,
        createdAt: prev.createdAt,
        schemaVersion: prev.schemaVersion,
      };
      updatedCount += 1;
      return;
    }

    if (row.isDuplicate && skipDuplicates) {
      return;
    }
    merged.push(incoming);
    addedCount += 1;
  });

  await saveProperties(merged);
  return { records: merged, addedCount, updatedCount };
}