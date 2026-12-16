import {
  FieldFillOutcome,
  ValueFillOptions,
  fillCheckbox,
  fillRadioByNameAndValue,
  fillSelectByLabel,
  fillTextInput,
  resolveElement,
  waitForSelectOptions,
  delay,
} from "src/common/value-filler";
import { fireDomInputEvents } from "src/common/dom-events";
import { crmMatchTokens, radioLabelMatches } from "src/gestionale/crm-values";
import {
  discoverCheckbox,
  discoverRadioGroup,
  discoverSelect,
  discoverTextControl,
} from "src/gestionale/dom-resolve";
import {
  ESPOSIZIONE_CHECKBOXES,
  GESTIONALE_FIELD_MAPPINGS,
  LOCATION_CASCADE_KEYS,
} from "src/gestionale/field-map";
import { getPropertyValueByKey } from "src/gestionale/property-values";
import { PropertyRecord } from "src/property/schema";

export type GestionaleTabKind = "info" | "dettagli" | "unknown";

export interface FillSummary {
  tab?: GestionaleTabKind;
  filled: FieldFillOutcome[];
  skipped: FieldFillOutcome[];
  failed: FieldFillOutcome[];
  pendingMapping: string[];
}

export function detectGestionaleTab(doc: Document = document): GestionaleTabKind {
  if (doc.querySelector("#tipo_contratto, #seo_title_it, #description_it, #price")) {
    return "info";
  }
  if (doc.querySelector("#info_inserite_4, #info_inserite_15, #info_inserite_2, #info_inserite_57")) {
    return "dettagli";
  }
  return "unknown";
}

const SUBMIT_BUTTON_TEXT_BLOCKLIST = ["salva", "salva e procedi", "save"];

export function assertNoAutoSubmit(): void {
  document.querySelectorAll("button, input[type=submit]").forEach((el) => {
    const text = (el.textContent || (el as HTMLInputElement).value || "").toLowerCase();
    SUBMIT_BUTTON_TEXT_BLOCKLIST.forEach((blocked) => {
      if (text.includes(blocked)) {
        (el as HTMLButtonElement).type = (el as HTMLButtonElement).type || "button";
      }
    });
  });
}

export async function fillGestionaleProperty(
  record: PropertyRecord,
  options: ValueFillOptions
): Promise<FillSummary> {
  const tab = detectGestionaleTab(document);
  const summary: FillSummary = {
    tab,
    filled: [],
    skipped: [],
    failed: [],
    pendingMapping: [],
  };

  assertNoAutoSubmit();
  clearMissingHighlights();

  const mappings =
    tab === "info"
      ? GESTIONALE_FIELD_MAPPINGS.filter((m) => m.tab === "Info")
      : tab === "dettagli"
        ? GESTIONALE_FIELD_MAPPINGS.filter((m) => m.tab !== "Info")
        : GESTIONALE_FIELD_MAPPINGS;

  for (const mapping of mappings) {
    const value = getPropertyValueByKey(record, mapping.key);
    const outcome = await fillMappedField(record, mapping.key, mapping, value, options);
    pushOutcome(summary, outcome);
    if (options.highlightMissingFields) {
      maybeHighlightMissingField(record, mapping, outcome);
    }
  }

  if (tab !== "dettagli") {
    await fillLocationCascade(record, options, summary);
    fillEsposizione(record, options, summary);
  }

  return summary;
}

function resolveMappingElement(
  mapping: (typeof GESTIONALE_FIELD_MAPPINGS)[0],
  record: PropertyRecord
): HTMLElement | null {
  if (mapping.key === "contract.dettaglioContratto") {
    const isAffitto = record.contract.tipoContratto === "Affitto";
    const sel = isAffitto ? "#tipo_affitto" : "#tipo_proprieta";
    const found = document.querySelector(sel);
    return found instanceof HTMLElement ? found : null;
  }
  const el = resolveElement(mapping.selector);
  return el instanceof HTMLElement ? el : null;
}

function fillEsposizione(record: PropertyRecord, options: ValueFillOptions, summary: FillSummary): void {
  ESPOSIZIONE_CHECKBOXES.forEach(({ key, selector }) => {
    const el = document.querySelector(selector);
    if (!(el instanceof HTMLInputElement) || el.type !== "checkbox") {
      return;
    }
    const value = getPropertyValueByKey(record, key) as boolean | undefined;
    pushOutcome(summary, fillCheckbox(el, value, key, options));
  });
}

async function fillLocationCascade(
  record: PropertyRecord,
  options: ValueFillOptions,
  summary: FillSummary
): Promise<void> {
  for (const key of LOCATION_CASCADE_KEYS) {
    const mapping = GESTIONALE_FIELD_MAPPINGS.find((m) => m.key === key);
    if (!mapping) {
      continue;
    }
    const el = resolveElement(mapping.selector) ?? document.querySelector(mapping.selector || "") ?? discoverSelect(mapping);
    if (!el || !(el instanceof HTMLSelectElement)) {
      summary.failed.push({ fieldKey: key, status: "failed", message: "cascade select not found" });
      continue;
    }
    await waitForSelectOptions(el, 2);
    const raw = getPropertyValueByKey(record, key);
    const tokens = crmMatchTokens(key, raw);
    const outcome = fillSelectByLabel(el, tokens[0] || (raw as string | undefined), key, options);
    pushOutcome(summary, outcome);
    if (outcome.status === "filled") {
      if (options.triggerDomEvents) {
        fireDomInputEvents(el);
      }
      await delay(450);
    }
  }
}

async function fillMappedField(
  record: PropertyRecord,
  fieldKey: string,
  mapping: (typeof GESTIONALE_FIELD_MAPPINGS)[0],
  value: unknown,
  options: ValueFillOptions
): Promise<FieldFillOutcome> {
  if (mapping.type === "radio") {
    const tokens = crmMatchTokens(fieldKey, value);
    if (tokens.length === 0) {
      return { fieldKey, status: "skipped", message: "empty value" };
    }
    if (mapping.radioName) {
      for (const token of tokens) {
        const byName = fillRadioByNameAndValue(mapping.radioName, token, fieldKey, options);
        if (byName.status === "filled") {
          return byName;
        }
      }
    }
    return fillRadioDiscovered(fieldKey, mapping, value, options);
  }

  let el = resolveMappingElement(mapping, record);
  if (!el && !mapping.selector && mapping.type === "select") {
    el = discoverSelect(mapping);
  } else if (!el && !mapping.selector && mapping.type === "checkbox") {
    el = discoverCheckbox(mapping);
  } else if (
    !el &&
    !mapping.selector &&
    (mapping.type === "text" || mapping.type === "number" || mapping.type === "textarea")
  ) {
    el = discoverTextControl(mapping);
  }
  if (!el) {
    return { fieldKey, status: "skipped", message: "field not found on page" };
  }

  if (mapping.type === "checkbox") {
    const checkboxEl =
      el instanceof HTMLInputElement && el.type === "checkbox" ? el : discoverCheckbox(mapping);
    if (!checkboxEl) {
      return { fieldKey, status: "skipped", message: "checkbox not found on page" };
    }
    return fillCheckbox(checkboxEl, value as boolean | undefined, fieldKey, options);
  }
  if (mapping.type === "select" && el instanceof HTMLSelectElement) {
    if ((LOCATION_CASCADE_KEYS as readonly string[]).includes(fieldKey)) {
      return { fieldKey, status: "skipped", message: "handled in cascade" };
    }
    const tokens = crmMatchTokens(fieldKey, value);
    const label = tokens[0] || (value as string | undefined);
    return fillSelectByLabel(el, label, fieldKey, options);
  }
  if ((mapping.type === "text" || mapping.type === "number") && el instanceof HTMLInputElement) {
    if (el.readOnly) {
      el.readOnly = false;
    }
    return fillTextInput(el, value as string | number | undefined, fieldKey, options);
  }
  if ((mapping.type === "text" || mapping.type === "number") && el instanceof HTMLTextAreaElement) {
    return fillTextInput(el, value as string | number | undefined, fieldKey, options);
  }
  if (mapping.type === "textarea" && el instanceof HTMLTextAreaElement) {
    return fillTextInput(el, value as string | undefined, fieldKey, options);
  }

  return { fieldKey, status: "failed", message: "unsupported element type" };
}

function fillRadioDiscovered(
  fieldKey: string,
  mapping: (typeof GESTIONALE_FIELD_MAPPINGS)[0],
  value: unknown,
  options: ValueFillOptions
): FieldFillOutcome {
  const tokens = crmMatchTokens(fieldKey, value);
  if (tokens.length === 0) {
    return { fieldKey, status: "skipped", message: "empty value" };
  }
  const radios = discoverRadioGroup(mapping);
  if (radios.length === 0) {
    return { fieldKey, status: "skipped", message: "radio group not found on page" };
  }
  let chosen: HTMLInputElement | undefined;
  radios.forEach((radio) => {
    if (!chosen && radioLabelMatches(tokens, radio)) {
      chosen = radio;
    }
  });
  if (!chosen) {
    return { fieldKey, status: "failed", message: `radio value not found: ${String(value)}` };
  }
  const radioEl = chosen;
  if (radioEl.disabled) {
    return { fieldKey, status: "skipped", message: "disabled" };
  }
  if (options.dontOverwriteExisting) {
    const anyChecked = radios.some((r) => r.checked);
    if (anyChecked && !radioEl.checked) {
      return { fieldKey, status: "skipped", message: "group already has selection" };
    }
  }
  radioEl.checked = true;
  if (options.triggerDomEvents) {
    fireDomInputEvents(radioEl);
  }
  return { fieldKey, status: "filled" };
}

function clearMissingHighlights(): void {
  document.querySelectorAll<HTMLElement>('[data-gi-missing="true"]').forEach((el) => {
    el.removeAttribute("data-gi-missing");
    el.style.outline = "";
    el.style.outlineOffset = "";
    el.style.backgroundColor = "";
  });
}

function highlightMissingElement(el: HTMLElement): void {
  el.setAttribute("data-gi-missing", "true");
  el.style.outline = "2px solid #f59e0b";
  el.style.outlineOffset = "1px";
  el.style.backgroundColor = "#fffbeb";
}

function maybeHighlightMissingField(
  record: PropertyRecord,
  mapping: (typeof GESTIONALE_FIELD_MAPPINGS)[0],
  outcome: FieldFillOutcome
): void {
  const isMissingValue = outcome.status === "skipped" && outcome.message === "empty value";
  const isFailed = outcome.status === "failed";
  if (!isFailed && !(isMissingValue && mapping.type !== "checkbox")) {
    return;
  }
  if (mapping.type === "radio") {
    const firstRadio = mapping.radioName
      ? document.querySelector(`input[type="radio"][name="${mapping.radioName}"]`)
      : discoverRadioGroup(mapping)[0];
    const target = firstRadio?.closest("td, .nobr, fieldset, div") || firstRadio;
    if (target instanceof HTMLElement) {
      highlightMissingElement(target);
    }
    return;
  }
  const el = resolveMappingElement(mapping, record);
  if (el) {
    highlightMissingElement(el);
  }
}

function pushOutcome(summary: FillSummary, outcome: FieldFillOutcome): void {
  if (outcome.status === "filled") {
    summary.filled.push(outcome);
  } else if (outcome.status === "failed") {
    summary.failed.push(outcome);
  } else {
    summary.skipped.push(outcome);
  }
}