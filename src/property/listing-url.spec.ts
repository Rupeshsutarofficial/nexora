/**
 * Run: npx ts-node -r tsconfig-paths/register src/property/listing-url.spec.ts
 */
import { findPropertyBySourceUrl, listingUrlsMatch, normalizeListingUrl } from "src/property/listing-url";
import { createEmptyPropertyRecord } from "src/property/schema";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

assert(
  normalizeListingUrl("https://www.immobiliare.it/annunci/123456/") ===
    "https://www.immobiliare.it/annunci/123456",
  "trailing slash normalized"
);
assert(
  listingUrlsMatch(
    "https://www.idealista.it/vendita-case/roma/123",
    "https://www.idealista.it/vendita-case/roma/123#gallery"
  ),
  "hash ignored"
);

const a = createEmptyPropertyRecord();
a.sourceUrl = "https://www.immobiliare.it/annunci/1/";
const b = createEmptyPropertyRecord();
b.sourceUrl = "https://www.idealista.it/vendita/2";
const found = findPropertyBySourceUrl([a, b], "https://www.immobiliare.it/annunci/1");
assert(found?.id === a.id, "find by source url");

// eslint-disable-next-line no-console
console.log("listing-url.spec: OK");