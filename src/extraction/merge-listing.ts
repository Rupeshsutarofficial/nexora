import { ExtractedListing } from "src/extraction/types";

const SKIP_MERGE_KEYS = new Set<keyof ExtractedListing>([
  "sourceUrl",
  "sourceSite",
  "warnings",
  "missingFields",
]);

const BOOL_KEYS = new Set<keyof ExtractedListing>([
  "hasGarage",
  "hasParking",
  "hasBalcony",
  "hasTerrace",
  "hasGarden",
  "furnished",
]);

function isScalarEmpty(val: unknown): boolean {
  return val === undefined || val === null || val === "";
}

/** Later sources fill empty fields only; booleans OR together. */
export function mergeExtractedLayers(
  base: Pick<ExtractedListing, "sourceUrl" | "sourceSite" | "warnings" | "missingFields">,
  ...layers: Array<Partial<ExtractedListing> | undefined>
): ExtractedListing {
  const out: ExtractedListing = { ...base, warnings: [...base.warnings], missingFields: [...base.missingFields] };
  layers.forEach((layer) => {
    if (!layer) {
      return;
    }
    (Object.keys(layer) as (keyof ExtractedListing)[]).forEach((key) => {
      if (SKIP_MERGE_KEYS.has(key)) {
        return;
      }
      const val = layer[key];
      if (key === "images") {
        if (Array.isArray(val) && val.length) {
          out.images = val;
        }
        return;
      }
      if (BOOL_KEYS.has(key)) {
        if (val === true) {
          (out as unknown as Record<string, unknown>)[key] = true;
        }
        return;
      }
      if (isScalarEmpty(val)) {
        return;
      }
      if (isScalarEmpty(out[key])) {
        (out as unknown as Record<string, unknown>)[key] = val;
      }
    });
  });
  return out;
}