/** Read JSON-LD blocks from the current document (priority data source). */
export function readJsonLdObjects(doc: Document = document): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((node) => {
    const text = node.textContent?.trim();
    if (!text) {
      return;
    }
    try {
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (item && typeof item === "object") {
            out.push(item as Record<string, unknown>);
          }
        });
      } else if (parsed && typeof parsed === "object") {
        const obj = parsed as Record<string, unknown>;
        if (Array.isArray(obj["@graph"])) {
          (obj["@graph"] as unknown[]).forEach((item) => {
            if (item && typeof item === "object") {
              out.push(item as Record<string, unknown>);
            }
          });
        } else {
          out.push(obj);
        }
      }
    } catch {
      // skip invalid blocks
    }
  });
  return out;
}

export function findJsonLdByType(types: string[], doc?: Document): Record<string, unknown> | undefined {
  const wanted = types.map((t) => t.toLowerCase());
  return readJsonLdObjects(doc).find((obj) => {
    const t = obj["@type"];
    if (typeof t === "string") {
      return wanted.some((w) => t.toLowerCase().includes(w));
    }
    if (Array.isArray(t)) {
      return t.some((x) => typeof x === "string" && wanted.some((w) => x.toLowerCase().includes(w)));
    }
    return false;
  });
}

export function textFromJsonLdValue(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim() || undefined;
  }
  if (typeof value === "object" && value !== null && "name" in value) {
    return textFromJsonLdValue((value as { name: unknown }).name);
  }
  return undefined;
}

export function numberFromPrice(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const text = textFromJsonLdValue(value);
  if (!text) {
    return undefined;
  }
  const digits = text.replace(/[^\d]/g, "");
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}