import { ExtractedListing } from "src/extraction/types";

export interface ListingAdapter {
  readonly site: ExtractedListing["sourceSite"];
  matchesUrl(url: string): boolean;
  isListingUrl(url: string): boolean;
  extract(doc: Document, url: string): ExtractedListing;
}