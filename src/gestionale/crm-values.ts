/** Map property JSON values to GestionaleImmobiliare form values / option labels. */

const CONTRACT_TYPE: Record<string, string[]> = {
  Vendita: ["vendita", "sale"],
  Affitto: ["affitto", "rent", "rental", "locazione"],
};

const APE_VERSION: Record<string, string[]> = {
  "APE-2015": ["ape2015", "ape-2015", "ape 2015"],
  APE: ["ape2014", "ape"],
};

const PRESTAZIONE: Record<string, string[]> = {
  ottima: ["buono", "ottima"],
  buona: ["buono"],
  buono: ["buono"],
  media: ["medio"],
  medio: ["medio"],
  scarsa: ["scarso"],
  scarso: ["scarso"],
};

function normalizeEnum(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/non\s+definito/i, "non_definito");
}

export function crmMatchTokens(fieldKey: string, value: unknown): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  const raw = String(value).trim();
  if (!raw) {
    return [];
  }
  const base = [raw.toLowerCase(), normalizeEnum(raw)];

  if (fieldKey === "contract.tipoContratto") {
    const extra = CONTRACT_TYPE[raw as keyof typeof CONTRACT_TYPE];
    if (extra) {
      return [...new Set([...base, ...extra])];
    }
  }
  if (fieldKey === "energy.classificazioneEnergetica") {
    const extra = APE_VERSION[raw as keyof typeof APE_VERSION];
    if (extra) {
      return [...new Set([...base, ...extra])];
    }
  }
  if (fieldKey === "energy.prestazioneInverno" || fieldKey === "energy.prestazioneEstate") {
    const key = raw.toLowerCase();
    const extra = PRESTAZIONE[key as keyof typeof PRESTAZIONE];
    if (extra) {
      return [...new Set([...base, ...extra])];
    }
  }
  if (
    fieldKey === "contract.destinazioneUso" ||
    fieldKey === "contract.statoAlRogito" ||
    fieldKey === "contract.dettaglioContratto" ||
    fieldKey === "measurements.imposte"
  ) {
    return [...new Set([...base, normalizeEnum(raw)])];
  }
  if (fieldKey === "energy.classeEnergetica") {
    const lower = raw.toLowerCase();
    if (lower.includes("fase") || lower.includes("definizione")) {
      return ["in fase di definizione", "0"];
    }
    return base;
  }
  if (fieldKey === "location.zona") {
    return [...new Set([...base, raw.replace(/\s*-\s*/g, " - ").toLowerCase()])];
  }
  return base;
}

export function radioLabelMatches(tokens: string[], radio: HTMLInputElement): boolean {
  const value = radio.value.trim().toLowerCase();
  const id = radio.id;
  let labelText = "";
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    labelText = (label?.textContent || "").trim().toLowerCase();
  }
  const parentLabel = radio.closest("label");
  if (parentLabel) {
    labelText = `${labelText} ${(parentLabel.textContent || "").trim().toLowerCase()}`.trim();
  }
  return tokens.some(
    (t) => value === t || value.includes(t) || t.includes(value) || labelText.includes(t) || t.includes(labelText)
  );
}