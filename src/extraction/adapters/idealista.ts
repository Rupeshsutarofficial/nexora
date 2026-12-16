import { findJsonLdByType, numberFromPrice, textFromJsonLdValue } from "src/extraction/json-ld";
import { ListingAdapter } from "src/extraction/adapters/base";
import { ExtractedListing } from "src/extraction/types";

export const idealistaAdapter: ListingAdapter = {
  site: "idealista.it",

  matchesUrl(url: string): boolean {
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      return host === "idealista.it" || host.endsWith(".idealista.it");
    } catch {
      return false;
    }
  },

  isListingUrl(url: string): boolean {
    return /\/immobile\/\d+|\/inmueble\/\d+|\/proprieta\/\d+/i.test(url);
  },

  extract(doc: Document, url: string): ExtractedListing {
    const warnings: string[] = [];
    const missingFields: string[] = [];
    const ld = findJsonLdByType(["Product", "Apartment", "House", "Residence", "RealEstateListing"], doc);

    const title =
      textFromJsonLdValue(ld?.name) ||
      doc.querySelector("h1 span")?.textContent?.trim() ||
      doc.querySelector("h1")?.textContent?.trim();
    const description = textFromJsonLdValue(ld?.description) || doc.querySelector(".comment")?.textContent?.trim();

    let price = numberFromPrice(ld?.offers);
    if (!price && ld?.offers && typeof ld.offers === "object") {
      price = numberFromPrice((ld.offers as { price?: unknown }).price);
    }
    if (!price) {
      price = numberFromPrice(doc.querySelector(".info-data-price")?.textContent);
    }

    const address = ld?.address as Record<string, unknown> | undefined;
    const municipality = textFromJsonLdValue(address?.addressLocality);
    const province = textFromJsonLdValue(address?.addressRegion);
    const street = textFromJsonLdValue(address?.streetAddress);

    let sqm: number | undefined;
    let bedrooms: number | undefined;
    let bathrooms: number | undefined;
    doc.querySelectorAll(".info-features span, .details-property_features li").forEach((el) => {
      const t = (el.textContent || "").toLowerCase();
      const mq = t.match(/(\d+)\s*m²/);
      if (mq) {
        sqm = Number(mq[1]);
      }
      const bed = t.match(/(\d+)\s*camere/);
      if (bed) {
        bedrooms = Number(bed[1]);
      }
      const bath = t.match(/(\d+)\s*bagn/);
      if (bath) {
        bathrooms = Number(bath[1]);
      }
    });

    const contractType: ExtractedListing["contractType"] = /affitt|locazione|alquiler|rent/i.test(
      `${title || ""} ${url}`
    )
      ? "Affitto"
      : "Vendita";

    if (!title) {
      missingFields.push("title");
    }
    if (!price) {
      missingFields.push("price");
    }

    return {
      sourceUrl: url,
      sourceSite: "idealista.it",
      title,
      description,
      price,
      contractType,
      municipality,
      province,
      address: street,
      sqm,
      bedrooms,
      bathrooms,
      warnings,
      missingFields,
    };
  },
};