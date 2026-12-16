import { PropertyRecord } from "src/property/schema";

/** Resolve dotted field key to value on property record. */
export function getPropertyValueByKey(record: PropertyRecord, key: string): unknown {
  if (key === "notaImportante") {
    return record.notaImportante;
  }
  if (key === "agenteAbbinato") {
    return record.agenteAbbinato;
  }
  if (key.startsWith("description.esposizione.")) {
    const dir = key.split(".")[2] as keyof NonNullable<PropertyRecord["description"]["esposizione"]>;
    return record.description?.esposizione?.[dir];
  }

  const parts = key.split(".");
  if (parts.length !== 2) {
    return undefined;
  }
  const [section, field] = parts;
  const sectionData = record[section as keyof PropertyRecord];
  if (!sectionData || typeof sectionData !== "object") {
    return undefined;
  }
  return (sectionData as Record<string, unknown>)[field];
}