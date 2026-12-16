export type SupportedListingSite = "immobiliare.it" | "idealista.it";

export interface ListingPageDetection {
  supported: boolean;
  site?: SupportedListingSite;
  isListingPage: boolean;
  url: string;
  previewTitle?: string;
  previewPrice?: string;
  previewLocation?: string;
  previewImage?: string;
  listingId?: string;
}

export interface ExtractedListing {
  sourceUrl: string;
  sourceSite: SupportedListingSite;
  title?: string;
  description?: string;
  price?: number;
  contractType?: "Vendita" | "Affitto";
  propertyType?: string;
  /** Full Immobiliare tipologia line (e.g. Trilocale | Intera proprietà | …). */
  propertyTypeDetail?: string;
  kitchenStatus?: string;
  airConditioning?: string;
  furnished?: boolean;
  garageLabel?: string;
  reference?: string;
  province?: string;
  municipality?: string;
  zone?: string;
  address?: string;
  sqm?: number;
  buildingYear?: number;
  condoFees?: number;
  rooms?: number;
  bedrooms?: number;
  bathrooms?: number;
  floor?: string;
  energyClass?: string;
  heating?: string;
  condition?: string;
  availability?: string;
  elevator?: boolean;
  buildingFloors?: number;
  hasGarage?: boolean;
  hasParking?: boolean;
  hasBalcony?: boolean;
  hasTerrace?: boolean;
  hasGarden?: boolean;
  images?: string[];
  warnings: string[];
  missingFields: string[];
}

export interface ExtractionResult {
  ok: boolean;
  listing?: ExtractedListing;
  importPayload?: Record<string, unknown>;
  errors?: string[];
}