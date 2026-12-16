import { ListingAdapter } from "src/extraction/adapters/base";
import { extractImmobiliareDom } from "src/extraction/immobiliare-dom";
import { extractFromImmobiliareNextData } from "src/extraction/immobiliare-next-data";
import {
  findJsonLdByType,
  numberFromPrice,
  readJsonLdObjects,
  textFromJsonLdValue,
} from "src/extraction/json-ld";
import { mergeExtractedLayers } from "src/extraction/merge-listing";
import { ExtractedListing } from "src/extraction/types";

function extractFromJsonLd(doc: Document): Partial<ExtractedListing> {
  const ld = findJsonLdByType(["Product", "Apartment", "House", "Residence", "RealEstateListing"], doc);
  const ldAll = readJsonLdObjects(doc);
  const addressBlock = ldAll.find((o) => o.address)?.address as Record<string, unknown> | undefined;

  let price = numberFromPrice(ld?.offers);
  if (!price && ld?.offers && typeof ld.offers === "object") {
    price = numberFromPrice((ld.offers as { price?: unknown }).price);
  }

  return {
    title: textFromJsonLdValue(ld?.name),
    description: textFromJsonLdValue(ld?.description),
    price,
    municipality: textFromJsonLdValue(addressBlock?.addressLocality),
    province: textFromJsonLdValue(addressBlock?.addressRegion),
    address: textFromJsonLdValue(addressBlock?.streetAddress),
  };
}

function listingIdFromUrl(url: string): string | undefined {
  return url.match(/\/annunci\/(\d+)/i)?.[1];
}

export const immobiliareAdapter: ListingAdapter = {
  site: "immobiliare.it",

  matchesUrl(url: string): boolean {
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      return host === "immobiliare.it" || host.endsWith(".immobiliare.it");
    } catch {
      return false;
    }
  },

  isListingUrl(url: string): boolean {
    return /\/annunci\/\d+/i.test(url);
  },

  extract(doc: Document, url: string): ExtractedListing {
    const warnings: string[] = [];
    const missingFields: string[] = [];

    const fromNext = extractFromImmobiliareNextData(doc);
    const fromLd = extractFromJsonLd(doc);
    const fromDom = extractImmobiliareDom(doc);

    const listing = mergeExtractedLayers(
      { sourceUrl: url, sourceSite: "immobiliare.it", warnings, missingFields },
      fromNext,
      fromLd,
      fromDom
    );

    if (!listing.reference) {
      listing.reference = listingIdFromUrl(url);
    }

    if (!listing.contractType) {
      const text = `${listing.title || ""} ${listing.description || ""} ${url}`;
      listing.contractType = /affitt|locazione|rent/i.test(text) ? "Affitto" : "Vendita";
    }

    if (!fromNext) {
      warnings.push("Structured page data not found — using fallback extraction. Reload the listing and try again.");
    }

    if (!listing.title) {
      missingFields.push("title");
    }
    if (!listing.price) {
      missingFields.push("price");
    }
    if (!listing.municipality) {
      missingFields.push("municipality");
    }
    if (!listing.propertyType) {
      missingFields.push("propertyType");
    }
    if (!listing.sqm) {
      missingFields.push("sqm");
    }
    if (!listing.description) {
      warnings.push("Description not found — add manually if needed.");
    }

    return listing;
  },
};