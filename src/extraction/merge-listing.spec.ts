/**
 * Run: npx ts-node -r tsconfig-paths/register src/extraction/merge-listing.spec.ts
 */
import { mergeExtractedLayers } from "src/extraction/merge-listing";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

const base = {
  sourceUrl: "https://www.immobiliare.it/annunci/1/",
  sourceSite: "immobiliare.it" as const,
  warnings: [] as string[],
  missingFields: [] as string[],
};

const merged = mergeExtractedLayers(
  base,
  { propertyType: "Appartamento", price: 450000 },
  { propertyTypeDetail: "Trilocale | Intera proprietà", kitchenStatus: "Cucina abitabile", heating: "Autonomo" }
);

assert(merged.propertyType === "Appartamento", "propertyType");
assert(merged.propertyTypeDetail === "Trilocale | Intera proprietà", "propertyTypeDetail");
assert(merged.kitchenStatus === "Cucina abitabile", "kitchenStatus");
assert(merged.heating === "Autonomo", "heating");
assert(merged.price === 450000, "price");

// eslint-disable-next-line no-console
console.log("merge-listing.spec: OK");