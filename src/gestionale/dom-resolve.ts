import { CrmFieldMapping } from "src/gestionale/field-map";

const FIELD_LABELS: Record<string, string[]> = {
  "contract.tipoIncarico": ["tipo di incarico", "type of assignment", "assignment type", "incarico"],
  "contract.tipoContratto": ["tipo di contratto", "contract type", "tipo contratto", "contratto"],
  "contract.cantiereResidenza": ["cantiere", "residenza", "building site", "residence"],
  "contract.dettaglioContratto": ["dettaglio contratto", "contract details", "contract detail"],
  "contract.statoAlRogito": ["stato al rogito", "state of the deed", "deed state"],
  "contract.destinazioneUso": ["destinazione d'uso", "destinazione uso", "intended use", "use destination"],
  "contract.tipologia": ["tipologia", "typology", "property type"],
  "contract.tipologiaDettagliata": ["tipologia dettagliata", "detailed typology"],
  "location.nazione": ["nazione", "nation", "country"],
  "location.provincia": ["provincia", "province"],
  "location.comune": ["comune", "municipality", "common"],
  "location.zona": ["zona", "zone", "area", "district"],
  "location.indirizzoReale": ["indirizzo reale", "real address", "street address", "indirizzo"],
  "location.civico": ["civico", "house number", "street number", "n."],
  "location.indirizzoPortali": ["indirizzo per i portali", "address for portals", "portal address", "indirizzo portali"],
  "measurements.nRiferimento": ["n. riferimento", "riferimento", "reference number", "ref.", "numero riferimento"],
  "measurements.prezzo": ["prezzo", "price"],
  "measurements.metriQuadri": ["metri quadri", "square meters", "sqm", "m²", "surface", "superficie"],
  "measurements.annoCostruzione": ["anno di costruzione", "year of construction", "construction year"],
  "measurements.consegna": ["consegna", "delivery", "handover"],
  "measurements.speseCondominiali": ["spese condominiali", "condominium fees", "hoa fees"],
  "energy.classeEnergetica": ["classe energetica", "energy class"],
  "energy.classificazioneEnergetica": ["classificazione energetica", "energy classification"],
  "energy.epglNren": ["epgl, nren", "epgl nren", "nren"],
  "energy.epglRen": ["epgl, ren", "epgl ren"],
  "description.finiture": ["finiture", "finishes"],
  "description.titolo": ["titolo", "title"],
  "description.descrizione": ["descrizione", "description"],
  "description.descrizioneRidotta": ["descrizione ridotta", "short description"],
  "description.noteNascoste": ["note nascoste", "hidden notes"],
  notaImportante: ["nota importante", "important note"],
  agenteAbbinato: ["agente abbinato", "assigned agent"],
};

const NAME_ID_HINTS: Record<string, string[]> = {
  "contract.tipoIncarico": ["incarico", "tipo_incarico"],
  "contract.tipoContratto": ["tipo_contratto", "contratto"],
  "contract.tipologia": ["tipologia"],
  "location.nazione": ["nazione", "nation"],
  "location.provincia": ["provincia", "province"],
  "location.comune": ["comune", "municip"],
  "location.zona": ["zona", "zone"],
  "location.indirizzoReale": ["indirizzo", "address"],
  "location.civico": ["civico", "numero"],
  "measurements.nRiferimento": ["riferimento", "rif", "reference"],
  "measurements.prezzo": ["prezzo", "price"],
  "measurements.metriQuadri": ["metri", "mq", "superficie", "surface"],
  "energy.classeEnergetica": ["classe", "classe_energetica"],
  "energy.classificazioneEnergetica": ["classificazione", "ape"],
  "energy.epglNren": ["nren", "epgl"],
  "description.titolo": ["titolo", "title"],
  "description.descrizione": ["descrizione", "description"],
  "description.descrizioneRidotta": ["descrizione_ridotta", "ridotta"],
  "description.noteNascoste": ["note_nascoste"],
  notaImportante: ["nota_importante"],
  agenteAbbinato: ["agente", "agent"],
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function labelNeedles(mapping: CrmFieldMapping): string[] {
  const fromKey = FIELD_LABELS[mapping.key] || [];
  const fromLabel = mapping.label ? [mapping.label] : [];
  const fromNames = NAME_ID_HINTS[mapping.key] || [];
  return [...new Set([...fromKey, ...fromLabel, ...fromNames].map(normalizeText))].filter(Boolean);
}

function elementMeta(el: Element): string {
  const name = el.getAttribute("name") || "";
  const id = el.id || "";
  const placeholder = el.getAttribute("placeholder") || "";
  return normalizeText(`${name} ${id} ${placeholder}`);
}

function controlContextText(el: Element): string {
  const parts: string[] = [];
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label?.textContent) {
      parts.push(label.textContent);
    }
  }
  let prev: Element | null = el.previousElementSibling;
  for (let i = 0; i < 4 && prev; i += 1) {
    if (prev.textContent && prev.textContent.length < 200) {
      parts.push(prev.textContent);
    }
    prev = prev.previousElementSibling;
  }
  let parent: Element | null = el.parentElement;
  for (let depth = 0; depth < 6 && parent; depth += 1) {
    const children = Array.from(parent.children).filter((c) => c !== el && c.textContent && c.textContent.length < 120);
    children.slice(0, 3).forEach((c) => parts.push(c.textContent || ""));
    parent = parent.parentElement;
  }
  parts.push(elementMeta(el));
  return normalizeText(parts.join(" ")).slice(0, 600);
}

function needlesMatchContext(needles: string[], context: string): boolean {
  return needles.some((n) => {
    if (!n) {
      return false;
    }
    return context === n || context.includes(` ${n} `) || context.startsWith(`${n} `) || context.includes(n);
  });
}

function scoreElement(el: Element, needles: string[]): number {
  const meta = elementMeta(el);
  if (needles.some((n) => meta.includes(n))) {
    return 5000 - meta.length;
  }
  const ctx = controlContextText(el);
  if (!needlesMatchContext(needles, ctx)) {
    return -1;
  }
  return 3000 - ctx.length;
}

function findBestElement<T extends Element>(selector: string, needles: string[], isType: (el: Element) => el is T): T | null {
  let best: T | null = null;
  let bestScore = -1;
  document.querySelectorAll(selector).forEach((node) => {
    if (!isType(node)) {
      return;
    }
    const score = scoreElement(node, needles);
    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  });
  return best;
}

function nodeMatchesNeedles(el: Element, needles: string[]): boolean {
  const text = normalizeText(el.textContent || "");
  if (!text || text.length > 120) {
    return false;
  }
  return needles.some((n) => text === n || text.startsWith(`${n}:`) || text.startsWith(`${n} `) || text.includes(n));
}

function findLabelNodes(needles: string[]): Element[] {
  const nodes = document.querySelectorAll("label, th, td, legend, span, p, strong");
  const hits: Element[] = [];
  nodes.forEach((el) => {
    if (nodeMatchesNeedles(el, needles)) {
      hits.push(el);
    }
  });
  return hits;
}

function queryControlInContainer(container: Element, selectors: string): HTMLElement | null {
  const found = container.querySelector(selectors);
  return found instanceof HTMLElement ? found : null;
}

function findControlNearLabel(labelEl: Element, selectors: string): HTMLElement | null {
  if (labelEl instanceof HTMLLabelElement && labelEl.htmlFor) {
    const byId = document.getElementById(labelEl.htmlFor);
    if (byId instanceof HTMLElement && byId.matches(selectors)) {
      return byId;
    }
  }

  const container =
    labelEl.closest("tr, .form-group, .row, fieldset, .field, .control-group, li, .col, div") ||
    labelEl.parentElement;
  if (container) {
    const inContainer = queryControlInContainer(container, selectors);
    if (inContainer) {
      return inContainer;
    }
  }

  let sibling: Element | null = labelEl.nextElementSibling;
  for (let i = 0; i < 6 && sibling; i += 1) {
    if (sibling instanceof HTMLElement && sibling.matches(selectors)) {
      return sibling;
    }
    const nested = queryControlInContainer(sibling, selectors);
    if (nested) {
      return nested;
    }
    sibling = sibling.nextElementSibling;
  }
  return null;
}

export function discoverSelect(mapping: CrmFieldMapping): HTMLSelectElement | null {
  const needles = labelNeedles(mapping);
  const scored = findBestElement("select", needles, (el): el is HTMLSelectElement => el instanceof HTMLSelectElement);
  if (scored) {
    return scored;
  }
  for (const labelEl of findLabelNodes(needles)) {
    const el = findControlNearLabel(labelEl, "select");
    if (el instanceof HTMLSelectElement) {
      return el;
    }
  }
  return null;
}

export function discoverTextControl(mapping: CrmFieldMapping): HTMLInputElement | HTMLTextAreaElement | null {
  const needles = labelNeedles(mapping);
  const textarea = findBestElement("textarea", needles, (el): el is HTMLTextAreaElement => el instanceof HTMLTextAreaElement);
  if (textarea) {
    return textarea;
  }
  const input = findBestElement(
    'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="radio"]):not([type="checkbox"])',
    needles,
    (el): el is HTMLInputElement => el instanceof HTMLInputElement
  );
  if (input) {
    return input;
  }

  const selectors =
    mapping.type === "textarea" ? "textarea" : 'input:not([type="hidden"]):not([type="submit"]):not([type="button"])';
  for (const labelEl of findLabelNodes(needles)) {
    const el = findControlNearLabel(labelEl, selectors);
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      return el;
    }
  }
  return null;
}

export function discoverCheckbox(mapping: CrmFieldMapping): HTMLInputElement | null {
  const needles = labelNeedles(mapping);
  const scored = findBestElement(
    'input[type="checkbox"]',
    needles,
    (el): el is HTMLInputElement => el instanceof HTMLInputElement
  );
  if (scored) {
    return scored;
  }
  for (const labelEl of findLabelNodes(needles)) {
    const el = findControlNearLabel(labelEl, 'input[type="checkbox"]');
    if (el instanceof HTMLInputElement) {
      return el;
    }
    if (labelEl instanceof HTMLLabelElement && labelEl.control instanceof HTMLInputElement && labelEl.control.type === "checkbox") {
      return labelEl.control;
    }
  }
  return null;
}

export function discoverRadioGroup(mapping: CrmFieldMapping): HTMLInputElement[] {
  const needles = labelNeedles(mapping);
  const radios = Array.from(document.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];
  const matched = radios.filter((radio) => scoreElement(radio, needles) > 0);
  if (matched.length > 0) {
    const name = matched[0].name;
    if (name) {
      return radios.filter((r) => r.name === name);
    }
    return matched;
  }
  for (const labelEl of findLabelNodes(needles)) {
    const container =
      labelEl.closest("tr, fieldset, .form-group, .row, .col, div") || labelEl.parentElement;
    if (!container) {
      continue;
    }
    const group = Array.from(container.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];
    if (group.length > 0) {
      return group;
    }
  }
  return [];
}