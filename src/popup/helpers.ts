import { SupportedListingSite } from "src/extraction/types";
import { PropertyRecord, getPropertyDisplayName } from "src/property/schema";

export function siteDisplayName(site: SupportedListingSite): string {
  if (site === "idealista.it") {
    return "Idealista";
  }
  if (site === "immobiliare.it") {
    return "Immobiliare.it";
  }
  return site;
}

export function propertyLocationLine(record: PropertyRecord): string {
  const parts = [record.location.comune, record.location.provincia].filter((p) => p && String(p).trim());
  return parts.join(", ") || "—";
}

export function propertyTitleLine(record: PropertyRecord): string {
  const title = record.description?.titolo?.trim();
  if (title) {
    return title;
  }
  return getPropertyDisplayName(record);
}

export function propertyPriceLine(record: PropertyRecord): string | undefined {
  const price = record.measurements.prezzo ?? record.measurements.prezzoPortali;
  if (price == null || !Number.isFinite(price)) {
    return undefined;
  }
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(price);
}

export function propertySpecsShort(record: PropertyRecord): string {
  const parts: string[] = [];
  const mq = record.measurements.metriQuadri ?? record.measurements.metriQuadriPortali;
  if (mq) {
    parts.push(`${mq} m²`);
  }
  const beds = record.ambienti?.camere;
  if (beds) {
    parts.push(`${beds} Beds`);
  }
  const baths = record.ambienti?.bagni;
  if (baths) {
    parts.push(`${baths} Baths`);
  }
  return parts.join(" · ");
}

export function listingRefLine(record: PropertyRecord): string | undefined {
  const ref = record.measurements.nRiferimento?.trim();
  if (ref) {
    return `Listing #${ref}`;
  }
  return undefined;
}

export function recentProperties(records: PropertyRecord[], limit = 2): PropertyRecord[] {
  return [...records]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, limit);
}

export const EXTENSION_VERSION = chrome.runtime.getManifest().version;

export const SUPPORTED_SITES = [
  {
    id: "immobiliare",
    name: "Immobiliare.it",
    subtitle: "Extract property listings",
    url: "https://www.immobiliare.it/",
    icon: "images/brand-immobiliare.svg",
    iconRadius: "50%",
  },
  {
    id: "idealista",
    name: "Idealista.it",
    subtitle: "Extract property listings",
    url: "https://www.idealista.it/",
    icon: "images/brand-idealista.svg",
    iconRadius: "8px",
  },
  {
    id: "gestionale",
    name: "GestionaleImmobiliare",
    subtitle: "Fill CRM forms",
    url: "https://pannello.gestionaleimmobiliare.it/",
    icon: "images/brand-gestionale.svg",
    iconRadius: "8px",
  },
] as const;

export const EXAMPLE_PROPERTY_JSON = `{
  "label": "Trilocale con terrazzo",
  "contract": {
    "tipoContratto": "Vendita",
    "tipologia": "Appartamento"
  },
  "location": {
    "provincia": "Verona",
    "comune": "Bardolino",
    "nazione": "Italia"
  },
  "measurements": {
    "prezzo": 350000,
    "metriQuadri": 125
  },
  "description": {
    "titolo": "Trilocale con terrazzo"
  },
  "ambienti": {
    "camere": 3,
    "bagni": 2,
    "garage": 1
  }
}`;