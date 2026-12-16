import type { PropertyRecord } from "src/property/schema";

/** Canonical key for matching listing tabs to saved `sourceUrl` values. */
export function normalizeListingUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    return "";
  }
  try {
    const u = new URL(trimmed);
    u.hash = "";
    const path = u.pathname.replace(/\/+$/, "") || "/";
    return `${u.origin.toLowerCase()}${path}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

export function listingUrlsMatch(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a?.trim() || !b?.trim()) {
    return false;
  }
  return normalizeListingUrl(a) === normalizeListingUrl(b);
}

export function findPropertyBySourceUrl(
  records: PropertyRecord[],
  url: string | undefined | null
): PropertyRecord | undefined {
  if (!url?.trim()) {
    return undefined;
  }
  const key = normalizeListingUrl(url);
  return records.find((r) => r.sourceUrl && normalizeListingUrl(r.sourceUrl) === key);
}