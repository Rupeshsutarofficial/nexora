/** Coerce CRM / export JSON into shapes accepted by propertyRecordSchema. */

const RADIO_COUNT_KEYS: { section: string; field: string; moreThan: string }[] = [
  { section: "ambienti", field: "terrazzi", moreThan: "più di 3" },
  { section: "ambienti", field: "poggioliBalconi", moreThan: "più di 3" },
  { section: "ambienti", field: "ripostigli", moreThan: "più di 2" },
  { section: "comfort", field: "numeroAccessiCarrai", moreThan: "più di 3" },
  { section: "comfort", field: "numeroPortoni", moreThan: "più di 3" },
];

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function stripEmpty(value: unknown): unknown {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }
  if (Array.isArray(value)) {
    const items = value.map(stripEmpty).filter((v) => v !== undefined);
    return items.length ? items : undefined;
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    Object.entries(obj).forEach(([k, v]) => {
      const cleaned = stripEmpty(v);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    });
    return Object.keys(out).length ? out : undefined;
  }
  return value;
}

function coerceRadioCount(value: unknown, moreThanLabel: string): string | undefined {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const n = Math.floor(value);
    if (n < 0) {
      return undefined;
    }
    const maxDigit = moreThanLabel === "più di 2" ? 2 : 3;
    if (n > maxDigit) {
      return moreThanLabel;
    }
    return String(n);
  }
  const s = String(value).trim();
  if (!s) {
    return undefined;
  }
  const lower = s.toLowerCase();
  if (lower === "piu di 3" || lower === "more than 3") {
    return "più di 3";
  }
  if (lower === "piu di 2" || lower === "more than 2") {
    return "più di 2";
  }
  return s;
}

function coerceStringFields(row: Record<string, unknown>): void {
  const measurements = asObject(row.measurements);
  if (measurements && typeof measurements.nRiferimento === "number") {
    measurements.nRiferimento = String(measurements.nRiferimento);
  }

  const energy = asObject(row.energy);
  if (energy) {
    const raw = energy.classificazioneEnergetica;
    if (typeof raw === "string") {
      const t = raw.trim();
      if (t === "APE" || t === "APE-2015") {
        energy.classificazioneEnergetica = t;
      } else if (t) {
        energy.classificazioneEnergetica = t.toUpperCase().includes("2015") ? "APE-2015" : "APE";
      } else {
        delete energy.classificazioneEnergetica;
      }
    }
    row.energy = energy;
  }
}

function coerceRadioFields(row: Record<string, unknown>): void {
  RADIO_COUNT_KEYS.forEach(({ section, field, moreThan }) => {
    const sec = asObject(row[section]);
    if (!sec || !(field in sec)) {
      return;
    }
    const coerced = coerceRadioCount(sec[field], moreThan);
    if (coerced === undefined) {
      delete sec[field];
    } else {
      sec[field] = coerced;
    }
    row[section] = sec;
  });
}

export function sanitizePropertyImportRow(row: Record<string, unknown>): Record<string, unknown> {
  const cleaned = stripEmpty({ ...row }) as Record<string, unknown> | undefined;
  const base = cleaned ? { ...cleaned } : {};
  coerceStringFields(base);
  coerceRadioFields(base);
  return stripEmpty(base) as Record<string, unknown>;
}