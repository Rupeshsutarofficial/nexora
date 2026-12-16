import { findJsonLdByType, textFromJsonLdValue } from "src/extraction/json-ld";
import { ListingPageDetection, SupportedListingSite } from "src/extraction/types";

function listingIdFromUrl(url: string, site: SupportedListingSite): string | undefined {
  if (site === "immobiliare.it") {
    return url.match(/\/annunci\/(\d+)/i)?.[1];
  }
  if (site === "idealista.it") {
    return url.match(/\/(?:immobile|inmueble|proprieta)\/(\d+)/i)?.[1];
  }
  return undefined;
}

function previewImageFromDoc(doc: Document): string | undefined {
  const og = doc.querySelector('meta[property="og:image"]')?.getAttribute("content")?.trim();
  if (og) {
    return og;
  }
  const ld = findJsonLdByType(["Product", "Apartment", "House", "Residence", "RealEstateListing"], doc);
  const img = ld?.image;
  if (typeof img === "string" && img) {
    return img;
  }
  if (Array.isArray(img) && typeof img[0] === "string") {
    return img[0];
  }
  if (img && typeof img === "object" && "url" in img) {
    return textFromJsonLdValue((img as { url: unknown }).url);
  }
  const first = doc.querySelector<HTMLImageElement>(
    '[data-cy="ad-gallery"] img, .gallery img, .main-image img, picture img'
  );
  return first?.src || undefined;
}

function previewLocationFromDoc(doc: Document, site: SupportedListingSite): string | undefined {
  if (site === "immobiliare.it") {
    return doc.querySelector('[data-cy="ad-location"]')?.textContent?.trim() || undefined;
  }
  if (site === "idealista.it") {
    const loc = doc.querySelector("h1 + p, .main-info__title-block p")?.textContent?.trim();
    if (loc) {
      return loc;
    }
  }
  return undefined;
}

function siteFromUrl(url: string): SupportedListingSite | undefined {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host === "immobiliare.it" || host.endsWith(".immobiliare.it")) {
      return "immobiliare.it";
    }
    if (host === "idealista.it" || host.endsWith(".idealista.it")) {
      return "idealista.it";
    }
  } catch {
    return undefined;
  }
  return undefined;
}

const LISTING_PATH: Record<SupportedListingSite, RegExp> = {
  "immobiliare.it": /\/annunci\/\d+/i,
  "idealista.it": /\/immobile\/\d+|\/inmueble\/\d+|\/proprieta\/\d+/i,
};

export function detectListingPage(url: string, doc?: Document): ListingPageDetection {
  const site = siteFromUrl(url);
  if (!site) {
    return { supported: false, isListingPage: false, url };
  }
  const isListingPage = LISTING_PATH[site].test(url);
  const previewTitle =
    doc?.querySelector("h1")?.textContent?.trim() ||
    doc?.querySelector('[data-cy="ad-title"]')?.textContent?.trim() ||
    undefined;
  const previewPrice =
    doc?.querySelector('[data-cy="ad-price"]')?.textContent?.trim() ||
    doc?.querySelector(".css-1tpty70")?.textContent?.trim() ||
    undefined;
  return {
    supported: true,
    site,
    isListingPage,
    url,
    previewTitle,
    previewPrice,
    previewLocation: doc ? previewLocationFromDoc(doc, site) : undefined,
    previewImage: doc ? previewImageFromDoc(doc) : undefined,
    listingId: listingIdFromUrl(url, site),
  };
}