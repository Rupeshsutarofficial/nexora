import { idealistaAdapter } from "src/extraction/adapters/idealista";
import { immobiliareAdapter } from "src/extraction/adapters/immobiliare";
import { ListingAdapter } from "src/extraction/adapters/base";
import { detectListingPage } from "src/extraction/detect";
import { listingToImportPayload } from "src/extraction/normalize-extract";
import { ExtractionResult, ListingPageDetection } from "src/extraction/types";

const ADAPTERS: ListingAdapter[] = [immobiliareAdapter, idealistaAdapter];

export function adapterForUrl(url: string): ListingAdapter | undefined {
  return ADAPTERS.find((a) => a.matchesUrl(url));
}

export function detectPage(url: string, doc?: Document): ListingPageDetection {
  return detectListingPage(url, doc);
}

export function runExtraction(doc: Document, url: string): ExtractionResult {
  const detection = detectListingPage(url, doc);
  if (!detection.supported || !detection.site) {
    return { ok: false, errors: ["This website is not supported yet."] };
  }
  if (!detection.isListingPage) {
    return { ok: false, errors: ["Open a property listing page, then try again."] };
  }
  const adapter = adapterForUrl(url);
  if (!adapter) {
    return { ok: false, errors: ["No adapter for this site."] };
  }
  try {
    const listing = adapter.extract(doc, url);
    const importPayload = listingToImportPayload(listing);
    if (listing.missingFields.length) {
      listing.warnings.push(`Review missing: ${listing.missingFields.join(", ")}`);
    }
    return { ok: true, listing, importPayload };
  } catch (e) {
    return { ok: false, errors: [e instanceof Error ? e.message : String(e)] };
  }
}