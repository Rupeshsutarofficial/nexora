import { ExtractedListing } from "src/extraction/types";

function dig(obj: unknown, ...keys: string[]): unknown {
  let cur: unknown = obj;
  for (const key of keys) {
    if (!cur || typeof cur !== "object") {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

function labelOf(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === "string" || typeof value === "number") {
    const s = String(value).trim();
    return s || undefined;
  }
  if (typeof value === "object" && value !== null) {
    if ("formattedValue" in value) {
      return labelOf((value as { formattedValue: unknown }).formattedValue);
    }
    if ("ga4FloorValue" in value) {
      return labelOf((value as { ga4FloorValue: unknown }).ga4FloorValue);
    }
    if ("floorOnlyValue" in value) {
      return labelOf((value as { floorOnlyValue: unknown }).floorOnlyValue);
    }
    if ("name" in value) {
      return labelOf((value as { name: unknown }).name);
    }
    if ("label" in value) {
      return labelOf((value as { label: unknown }).label);
    }
    if ("code" in value && typeof (value as { code: unknown }).code === "string") {
      return labelOf((value as { code: unknown }).code);
    }
    if ("value" in value) {
      return labelOf((value as { value: unknown }).value);
    }
  }
  return undefined;
}

function numberish(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const priced = dig(value as object, "value");
  if (typeof priced === "number" && Number.isFinite(priced)) {
    return priced;
  }
  const s = labelOf(value);
  if (!s) {
    return undefined;
  }
  const n = Number(s.replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function readNextDataRoot(doc: Document): Record<string, unknown> | undefined {
  const raw =
    doc.getElementById("__NEXT_DATA__")?.textContent?.trim() ||
    doc.querySelector('script#__NEXT_DATA__[type="application/json"]')?.textContent?.trim();
  if (!raw) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

function featureTokens(prop: Record<string, unknown>): string {
  const parts: string[] = [];
  const add = (v: unknown) => {
    if (Array.isArray(v)) {
      v.forEach(add);
      return;
    }
    const t = labelOf(v);
    if (t) {
      parts.push(t);
    }
  };
  add(prop.features);
  add(prop.ga4features);
  add(prop.primaryFeatures);
  add(prop.mainFeatures);
  if (typeof prop.garage === "string") {
    parts.push(prop.garage);
  }
  if (typeof prop.ga4Garage === "string") {
    parts.push(prop.ga4Garage);
  }
  return parts.join(" ").toLowerCase();
}

function zoneFromDescription(text?: string): string | undefined {
  if (!text) {
    return undefined;
  }
  const m = text.match(/\b(?:in\s+)?zona\s+([a-zàèéìòù0-9\s'-]{3,40})/i);
  if (!m) {
    return undefined;
  }
  const zone = m[1].replace(/\s+/g, " ").trim();
  const stop = zone.match(/^(.+?)(?:\s*,|\.|$)/);
  return (stop ? stop[1] : zone).trim() || undefined;
}

function mapContract(raw: unknown): ExtractedListing["contractType"] | undefined {
  const s = labelOf(raw)?.toLowerCase() || "";
  if (!s) {
    return undefined;
  }
  if (s.includes("rent") || s.includes("affitt") || s.includes("locazione")) {
    return "Affitto";
  }
  if (s.includes("sale") || s.includes("vendit") || s === "vendita" || s.includes("compr")) {
    return "Vendita";
  }
  return undefined;
}

/** Primary extractor for immobiliare.it listing detail pages (`__NEXT_DATA__`). */
export function extractFromImmobiliareNextData(doc: Document): Partial<ExtractedListing> | undefined {
  const root = readNextDataRoot(doc);
  const pageProps = dig(root, "props", "pageProps") as Record<string, unknown> | undefined;
  const detailData = pageProps?.detailData as Record<string, unknown> | undefined;
  const realEstate = detailData?.realEstate as Record<string, unknown> | undefined;
  if (!realEstate) {
    return undefined;
  }
  const properties = realEstate.properties;
  const prop =
    Array.isArray(properties) && properties[0] && typeof properties[0] === "object"
      ? (properties[0] as Record<string, unknown>)
      : undefined;
  if (!prop) {
    return undefined;
  }

  const location = prop.location as Record<string, unknown> | undefined;
  const energy = prop.energy as Record<string, unknown> | undefined;
  const featuresText = featureTokens(prop);

  const street = labelOf(location?.address) || labelOf(location?.street);
  const civic = labelOf(location?.streetNumber);
  const fullAddress = [street, civic].filter(Boolean).join(" ").trim() || undefined;

  const municipality = labelOf(location?.city) || labelOf(location?.municipality);
  const province = labelOf(location?.province) || labelOf(location?.provinceId);
  const descriptionText = labelOf(prop.description) || labelOf(prop.defaultDescription);
  const zone =
    labelOf(location?.macrozone) ||
    labelOf(location?.microzone) ||
    labelOf(location?.locality) ||
    zoneFromDescription(descriptionText) ||
    zoneFromDescription(labelOf(realEstate.title));

  const contractType =
    mapContract(realEstate.contract) ||
    mapContract(realEstate.contractValue) ||
    mapContract(dig(realEstate, "contract", "name"));

  const refCode = labelOf(realEstate.reference) || labelOf(prop.reference);
  const listingId = labelOf(realEstate.id);

  const typologyShort =
    labelOf(realEstate.typology) || labelOf(prop.typology) || labelOf(prop.typologyV2);
  const typologyDetail =
    (typeof prop.typologyValue === "string" && prop.typologyValue.trim()) || typologyShort;

  const heatingType = labelOf(energy?.heatingType);
  const ga4Heating = labelOf(prop.ga4Heating);
  const heating = heatingType || ga4Heating;

  const garageLabel =
    (typeof prop.garage === "string" && prop.garage.trim()) ||
    (typeof prop.ga4Garage === "string" && prop.ga4Garage.trim()) ||
    undefined;

  const furnished =
    featuresText.includes("arredato") ||
    featuresText.includes("furnished") ||
    /arredat/i.test(String(prop.typologyValue || ""));

  const buildingFloors =
    numberish(prop.buildingFloors) ||
    (() => {
      const f = labelOf(prop.floors);
      const n = f?.match(/(\d+)/);
      return n ? Number(n[1]) : undefined;
    })();

  return {
    title: labelOf(realEstate.title),
    description: descriptionText,
    price: numberish(prop.price) || numberish(realEstate.price),
    contractType,
    propertyType: typologyShort,
    propertyTypeDetail: typologyDetail,
    reference: refCode || listingId,
    province,
    municipality,
    address: fullAddress,
    zone,
    sqm: numberish(prop.surfaceValue) || numberish(prop.surface),
    rooms: numberish(prop.rooms) || numberish(prop.roomsValue),
    bedrooms: numberish(prop.bedRoomsNumber),
    bathrooms: numberish(prop.bathrooms),
    floor: labelOf(prop.floor) || labelOf(dig(prop, "floor", "ga4FloorValue")),
    energyClass: labelOf(dig(energy, "class", "name")) || labelOf(energy?.class),
    heating,
    airConditioning: labelOf(energy?.airConditioning),
    kitchenStatus: labelOf(prop.kitchenStatus),
    condition: labelOf(prop.condition) || labelOf(prop.ga4Condition),
    availability: labelOf(prop.availability),
    furnished,
    garageLabel,
    elevator: prop.elevator === true ? true : prop.elevator === false ? false : undefined,
    buildingFloors,
    hasGarage:
      Boolean(garageLabel) ||
      featuresText.includes("garage") ||
      featuresText.includes("box"),
    hasParking: featuresText.includes("posto auto") || featuresText.includes("parcheggio"),
    hasBalcony:
      featuresText.includes("balcon") && !/no balcon/.test(featuresText) ? true : undefined,
    hasTerrace:
      featuresText.includes("terrazz") && !/no terrazz/.test(featuresText) ? true : undefined,
    hasGarden: featuresText.includes("giardino") ? true : undefined,
    buildingYear: numberish(prop.buildingYear),
    condoFees: numberish(dig(prop, "costs", "condominiumExpenses")),
  };
}