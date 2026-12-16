import { GESTIONALE_FIELD_MAPPINGS } from "src/gestionale/field-map";
import { FillSummary } from "src/gestionale/filler";

const FIELD_LABELS: Record<string, string> = {
  "location.zona": "Zona",
  "energy.classeEnergetica": "Energy class",
  "energy.classificazioneEnergetica": "Energy classification",
  "contract.tipologia": "Property type",
  "contract.tipologiaDettagliata": "Property type (detail)",
  "location.comune": "Municipality",
  "location.provincia": "Province",
  "measurements.prezzo": "Price",
  "measurements.metriQuadri": "Area",
};

const MAPPING_LABELS = new Map(GESTIONALE_FIELD_MAPPINGS.map((m) => [m.key, m.label]));

export function formatFieldLabel(fieldKey: string): string {
  return FIELD_LABELS[fieldKey] || MAPPING_LABELS.get(fieldKey) || fieldKey.split(".").pop() || fieldKey;
}

export function formatSkipReason(message?: string): string {
  if (!message) {
    return "Skipped";
  }
  if (message === "empty value") {
    return "No value in property JSON";
  }
  if (message === "field not found on page") {
    return "On another CRM tab";
  }
  if (message.includes("already")) {
    return "Existing value protected";
  }
  return message;
}

export interface FillAttentionItem {
  fieldKey: string;
  title: string;
  detail: string;
}

export function buildAttentionItems(summary: FillSummary): FillAttentionItem[] {
  const items: FillAttentionItem[] = [];
  summary.failed.forEach((row) => {
    const title = FIELD_LABELS[row.fieldKey] || row.fieldKey.split(".").pop() || row.fieldKey;
    let detail = row.message || "Could not fill this field.";
    if (row.fieldKey.includes("zona") || detail.includes("option")) {
      detail = "No matching option in the CRM form.";
    }
    if (row.fieldKey.includes("energy") || row.fieldKey.includes("classe")) {
      detail = detail.includes("empty") ? "Missing property information." : detail;
    }
    items.push({ fieldKey: row.fieldKey, title, detail });
  });
  if (items.length === 0 && summary.skipped.length > 0) {
    const zoneSkip = summary.skipped.find((s) => s.fieldKey.includes("zona"));
    if (zoneSkip) {
      items.push({
        fieldKey: zoneSkip.fieldKey,
        title: "Zona",
        detail: "No matching option in the CRM form.",
      });
    }
  }
  return items.slice(0, 5);
}

export function formatAttentionCount(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}