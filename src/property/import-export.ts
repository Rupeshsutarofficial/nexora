// eslint-disable-next-line @typescript-eslint/no-var-requires
const XLSX = require("xlsx");
import { pickPdfPropertyPayload } from "src/gestionale/pdf-fields";
import { PROPERTY_SCHEMA_VERSION } from "src/property/constants";
import {
  PropertyRecord,
  generatePropertyId,
  propertyImportRowSchema,
  propertyRecordSchema,
  propertiesExportSchema,
} from "src/property/schema";
import { sanitizePropertyImportRow } from "src/property/sanitize-import";
import { ZodError } from "zod";

function formatParseError(e: unknown): string[] {
  if (e instanceof ZodError) {
    return e.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
  }
  if (e instanceof Error) {
    return [e.message];
  }
  return [String(e)];
}

export interface ImportPreviewRow {
  index: number;
  raw: unknown;
  valid: boolean;
  record?: PropertyRecord;
  errors: string[];
  isDuplicate?: boolean;
}

export interface ImportPreviewResult {
  rows: ImportPreviewRow[];
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
}

function normalizeImportRow(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") {
    return raw;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.contract || obj.location) {
    return obj;
  }
  return flattenToNested(obj);
}

/** Map common flat column names to nested property shape (best-effort). */
function flattenToNested(flat: Record<string, unknown>): Record<string, unknown> {
  const nested: Record<string, unknown> = {
    contract: {},
    location: {},
    measurements: {},
    description: { esposizione: {} },
    energy: {},
    publication: {},
    ambienti: {},
    livelli: {},
    comfort: {},
    statoImmobile: {},
    altro: {},
  };

  const setPath = (section: string, key: string, value: unknown) => {
    const sectionObj = nested[section] as Record<string, unknown>;
    sectionObj[key] = value;
  };

  Object.entries(flat).forEach(([col, value]) => {
    const k = col.trim();
    const lower = k.toLowerCase();
    if (value === "" || value === null || value === undefined) {
      return;
    }
    if (lower === "label" || lower === "etichetta") {
      nested.label = value;
    } else if (lower === "nota importante" || lower === "notaimportante") {
      nested.notaImportante = value;
    } else if (lower === "tipo contratto" || lower === "tipocontratto") {
      setPath("contract", "tipoContratto", value);
    } else if (lower === "tipologia") {
      setPath("contract", "tipologia", value);
    } else if (lower === "provincia") {
      setPath("location", "provincia", value);
    } else if (lower === "comune") {
      setPath("location", "comune", value);
    } else if (lower === "zona") {
      setPath("location", "zona", value);
    } else if (lower === "indirizzo reale" || lower === "indirizzoreale") {
      setPath("location", "indirizzoReale", value);
    } else if (lower === "n. riferimento" || lower === "nriferimento" || lower === "riferimento") {
      setPath("measurements", "nRiferimento", coerceNumber(value));
    } else if (lower === "prezzo") {
      setPath("measurements", "prezzo", coerceNumber(value));
    } else if (lower === "metri quadri" || lower === "metriquadri") {
      setPath("measurements", "metriQuadri", coerceNumber(value));
    } else if (lower === "titolo") {
      setPath("description", "titolo", String(value));
    } else if (lower === "descrizione") {
      setPath("description", "descrizione", String(value));
    } else {
      nested[`_unknown_${k}`] = value;
    }
  });

  return nested;
}

function coerceNumber(value: unknown): number | unknown {
  if (typeof value === "number") {
    return value;
  }
  const s = String(value).replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : value;
}

function rowToPropertyRecord(row: Record<string, unknown>, now: string): PropertyRecord {
  const sanitized = sanitizePropertyImportRow(row);
  const rawId = sanitized.id;
  const id = typeof rawId === "string" && rawId.length > 0 ? rawId : generatePropertyId();
  const parsed = propertyRecordSchema.safeParse({
    ...sanitized,
    id,
    schemaVersion: PROPERTY_SCHEMA_VERSION,
    createdAt: (typeof sanitized.createdAt === "string" && sanitized.createdAt) || now,
    updatedAt: now,
    contract: (sanitized.contract as PropertyRecord["contract"]) || {},
    location: (sanitized.location as PropertyRecord["location"]) || { nazione: "Italia" },
    measurements: (sanitized.measurements as PropertyRecord["measurements"]) || {},
    description: (sanitized.description as PropertyRecord["description"]) || { esposizione: {} },
    energy: (sanitized.energy as PropertyRecord["energy"]) || {},
    publication: (sanitized.publication as PropertyRecord["publication"]) || {},
    ambienti: (sanitized.ambienti as PropertyRecord["ambienti"]) || {},
    livelli: (sanitized.livelli as PropertyRecord["livelli"]) || {},
    comfort: (sanitized.comfort as PropertyRecord["comfort"]) || {},
    statoImmobile: (sanitized.statoImmobile as PropertyRecord["statoImmobile"]) || {},
    altro: (sanitized.altro as PropertyRecord["altro"]) || {},
  });
  if (!parsed.success) {
    throw parsed.error;
  }
  return parsed.data;
}

export function buildImportPreview(
  rawRows: unknown[],
  existingRecords: PropertyRecord[]
): ImportPreviewResult {
  const duplicateKeys = new Set(
    existingRecords.map((r) => propertyImportDuplicateKey(r)).filter((k): k is string => !!k)
  );
  const now = new Date().toISOString();
  const rows: ImportPreviewRow[] = rawRows.map((raw, index) => {
    const normalized = normalizeImportRow(raw);
    const parsed = propertyImportRowSchema.safeParse(normalized as Record<string, unknown>);
    if (!parsed.success) {
      return {
        index,
        raw,
        valid: false,
        errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      };
    }
    try {
      const record = rowToPropertyRecord(parsed.data, now);
      const dupKey = propertyImportDuplicateKey(record);
      const isDuplicate = dupKey ? duplicateKeys.has(dupKey) : false;
      if (dupKey && !isDuplicate) {
        duplicateKeys.add(dupKey);
      }
      return {
        index,
        raw,
        valid: true,
        record,
        errors: [],
        isDuplicate,
      };
    } catch (e) {
      return {
        index,
        raw,
        valid: false,
        errors: formatParseError(e),
      };
    }
  });

  return {
    rows,
    validCount: rows.filter((r) => r.valid).length,
    invalidCount: rows.filter((r) => !r.valid).length,
    duplicateCount: rows.filter((r) => r.valid && r.isDuplicate).length,
  };
}

export function propertyImportDuplicateKey(record: PropertyRecord): string | null {
  const ref = record.measurements.nRiferimento?.trim();
  const comune = record.location.comune?.trim();
  if (ref && comune) {
    return `${ref}::${comune}`.toLowerCase();
  }
  return null;
}

export function parseJsonImport(text: string): unknown[] {
  const data = JSON.parse(text) as unknown;
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === "object") {
    if ("properties" in data) {
      const props = (data as { properties: unknown }).properties;
      if (Array.isArray(props)) {
        return props;
      }
    }
    return [data];
  }
  throw new Error("JSON must be a property object, an array, or { properties: [...] }");
}

export function parseCsvImport(text: string): unknown[] {
  const wb = XLSX.read(text, { type: "string", raw: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

export function parseXlsxImport(buffer: ArrayBuffer): unknown[] {
  const wb = XLSX.read(buffer, { type: "array", raw: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

/** Pretty JSON for popup editor — PDF reference fields only. */
export function formatPropertyForEditor(record: PropertyRecord | undefined | null): string {
  if (!record) {
    return "{\n}";
  }
  return JSON.stringify(pickPdfPropertyPayload(record), null, 2);
}

export function exportPropertiesJson(records: PropertyRecord[]): string {
  const payload = propertiesExportSchema.parse({
    schemaVersion: PROPERTY_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    properties: records,
  });
  return JSON.stringify(payload, null, 2);
}

export function exportPropertiesCsv(records: PropertyRecord[]): string {
  const flat = records.map((r) => flattenForExport(r));
  const ws = XLSX.utils.json_to_sheet(flat);
  return XLSX.utils.sheet_to_csv(ws);
}

export function exportPropertiesXlsx(records: PropertyRecord[]): ArrayBuffer {
  const flat = records.map((r) => flattenForExport(r));
  const ws = XLSX.utils.json_to_sheet(flat);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Immobili");
  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

function flattenForExport(r: PropertyRecord): Record<string, unknown> {
  return {
    id: r.id,
    label: r.label,
    "N. Riferimento": r.measurements.nRiferimento,
    "Tipo contratto": r.contract.tipoContratto,
    Tipologia: r.contract.tipologia,
    Provincia: r.location.provincia,
    Comune: r.location.comune,
    Zona: r.location.zona,
    "Indirizzo reale": r.location.indirizzoReale,
    civico: r.location.civico,
    Prezzo: r.measurements.prezzo,
    "Metri quadri": r.measurements.metriQuadri,
    Titolo: r.description.titolo,
    Descrizione: r.description.descrizione,
    "Nota importante": r.notaImportante,
  };
}

export const IMPORT_TEMPLATE_CSV = `label,N. Riferimento,Tipo contratto,Tipologia,Provincia,Comune,Zona,Indirizzo reale,civico,Prezzo,Metri quadri,Titolo,Descrizione,Nota importante
Esempio villa,LG001,Vendita,villa,Verona,Cavaion Veronese,Sega,Via Roma,5,550000,180,Villa con giardino,Descrizione completa in italiano.,Zona confermata da documentazione.
`;