import { STORAGE_KEYS } from "src/property/constants";
import {
  PropertyRecord,
  createEmptyPropertyRecord,
  generatePropertyId,
  getPropertyDisplayName,
  normalizePropertyRecord,
  propertyRecordSchema,
} from "src/property/schema";

export interface ExtensionPreferences {
  dontOverwriteExisting: boolean;
  triggerDomEvents: boolean;
  selectedPropertyId: string | null;
  /** Last JSON in the popup editor for manual entry (not tied to a saved property). */
  jsonEditorDraft: string;
  /** Per-property JSON drafts keyed by property id (survives popup close). */
  jsonEditorDrafts: Record<string, string>;
  /** Property id for the listing last analyzed or restored from the active tab URL. */
  activeListingPropertyId: string | null;
  detectSupportedWebsites: boolean;
  saveSourceUrl: boolean;
  warnOnDuplicates: boolean;
  skipEmptyFieldsOnFill: boolean;
  highlightMissingFields: boolean;
  filledTabsByProperty: Record<string, { info?: boolean; dettagli?: boolean }>;
}

const DEFAULT_PREFERENCES: ExtensionPreferences = {
  dontOverwriteExisting: true,
  triggerDomEvents: true,
  selectedPropertyId: null,
  jsonEditorDraft: "",
  jsonEditorDrafts: {},
  activeListingPropertyId: null,
  detectSupportedWebsites: true,
  saveSourceUrl: true,
  warnOnDuplicates: true,
  skipEmptyFieldsOnFill: true,
  highlightMissingFields: false,
  filledTabsByProperty: {},
};

export interface PropertyStorageState {
  version: number;
  records: PropertyRecord[];
}

function getChromeStorageLocal(): chrome.storage.LocalStorageArea {
  return chrome.storage.local;
}

export async function loadProperties(): Promise<PropertyRecord[]> {
  return new Promise((resolve, reject) => {
    getChromeStorageLocal().get(STORAGE_KEYS.properties, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      const raw = result[STORAGE_KEYS.properties] as PropertyStorageState | undefined;
      if (!raw || !Array.isArray(raw.records)) {
        resolve([]);
        return;
      }
      const parsed: PropertyRecord[] = [];
      raw.records.forEach((item) => {
        const direct = propertyRecordSchema.safeParse(item);
        if (direct.success) {
          parsed.push(direct.data);
          return;
        }
        const repaired = normalizePropertyRecord(item);
        if (repaired) {
          parsed.push(repaired);
        }
      });
      resolve(parsed);
    });
  });
}

export async function saveProperties(records: PropertyRecord[]): Promise<void> {
  const payload: PropertyStorageState = { version: 1, records };
  return new Promise((resolve, reject) => {
    getChromeStorageLocal().set({ [STORAGE_KEYS.properties]: payload }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve();
    });
  });
}

export async function loadPreferences(): Promise<ExtensionPreferences> {
  return new Promise((resolve, reject) => {
    getChromeStorageLocal().get(STORAGE_KEYS.preferences, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      const raw = result[STORAGE_KEYS.preferences] as Partial<ExtensionPreferences> | undefined;
      resolve({
        ...DEFAULT_PREFERENCES,
        ...raw,
        jsonEditorDrafts: { ...DEFAULT_PREFERENCES.jsonEditorDrafts, ...(raw?.jsonEditorDrafts || {}) },
      });
    });
  });
}

export async function savePreferences(prefs: Partial<ExtensionPreferences>): Promise<void> {
  const current = await loadPreferences();
  const merged = { ...current, ...prefs };
  return new Promise((resolve, reject) => {
    getChromeStorageLocal().set({ [STORAGE_KEYS.preferences]: merged }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve();
    });
  });
}

export async function upsertProperty(record: PropertyRecord): Promise<PropertyRecord> {
  const records = await loadProperties();
  const now = new Date().toISOString();
  const toSave = propertyRecordSchema.parse({ ...record, updatedAt: now });
  const idx = records.findIndex((r) => r.id === toSave.id);
  if (idx >= 0) {
    records[idx] = toSave;
  } else {
    records.push(toSave);
  }
  await saveProperties(records);
  return toSave;
}

export async function deleteProperty(id: string): Promise<void> {
  const records = await loadProperties();
  await saveProperties(records.filter((r) => r.id !== id));
  const prefs = await loadPreferences();
  const patch: Partial<ExtensionPreferences> = {};
  if (prefs.selectedPropertyId === id) {
    patch.selectedPropertyId = null;
  }
  if (prefs.activeListingPropertyId === id) {
    patch.activeListingPropertyId = null;
  }
  if (prefs.jsonEditorDrafts[id]) {
    const jsonEditorDrafts = { ...prefs.jsonEditorDrafts };
    delete jsonEditorDrafts[id];
    patch.jsonEditorDrafts = jsonEditorDrafts;
  }
  if (Object.keys(patch).length) {
    await savePreferences(patch);
  }
}

export async function getPropertyById(id: string): Promise<PropertyRecord | undefined> {
  const records = await loadProperties();
  return records.find((r) => r.id === id);
}

export function duplicatePropertyRecord(source: PropertyRecord): PropertyRecord {
  const now = new Date().toISOString();
  const copy = propertyRecordSchema.parse({
    ...source,
    id: generatePropertyId(),
    createdAt: now,
    updatedAt: now,
    label: source.label ? `${source.label} (copia)` : `${getPropertyDisplayName(source)} (copia)`,
    measurements: {
      ...source.measurements,
      nRiferimento: "",
    },
  });
  return copy;
}

export function searchProperties(records: PropertyRecord[], query: string): PropertyRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return records;
  }
  return records.filter((r) => {
    const haystack = [
      getPropertyDisplayName(r),
      r.measurements.nRiferimento,
      r.location.comune,
      r.location.indirizzoReale,
      r.location.indirizzoPortali,
      r.contract.tipologia,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export { createEmptyPropertyRecord, getPropertyDisplayName };