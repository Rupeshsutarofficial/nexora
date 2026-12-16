import { fireDomInputEvents, hasExistingValue, isElementVisible } from "src/common/dom-events";

export type FillResultStatus = "filled" | "skipped" | "failed";

export interface FieldFillOutcome {
  fieldKey: string;
  status: FillResultStatus;
  message?: string;
}

export interface ValueFillOptions {
  dontOverwriteExisting: boolean;
  triggerDomEvents: boolean;
  ignoreHiddenFields: boolean;
  highlightMissingFields?: boolean;
}

const DEFAULT_OPTIONS: ValueFillOptions = {
  dontOverwriteExisting: true,
  triggerDomEvents: true,
  ignoreHiddenFields: true,
  highlightMissingFields: false,
};

export function resolveElement(selector: string | null | undefined): Element | null {
  if (!selector || selector.startsWith("TODO")) {
    return null;
  }
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

export function fillTextInput(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string | number | undefined,
  fieldKey: string,
  options: ValueFillOptions = DEFAULT_OPTIONS
): FieldFillOutcome {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { fieldKey, status: "skipped", message: "empty value" };
  }
  if (typeof value === "number" && value === 0) {
    return { fieldKey, status: "skipped", message: "zero value (PDF: do not send defaults)" };
  }
  if (element.disabled || element.readOnly) {
    return { fieldKey, status: "skipped", message: "disabled or readonly" };
  }
  if (options.ignoreHiddenFields && !isElementVisible(element)) {
    return { fieldKey, status: "skipped", message: "hidden" };
  }
  if (options.dontOverwriteExisting && hasExistingValue(element)) {
    return { fieldKey, status: "skipped", message: "already has value" };
  }
  element.value = String(value);
  if (options.triggerDomEvents) {
    fireDomInputEvents(element);
  }
  return { fieldKey, status: "filled" };
}

export function fillCheckbox(
  element: HTMLInputElement,
  checked: boolean | undefined,
  fieldKey: string,
  options: ValueFillOptions = DEFAULT_OPTIONS
): FieldFillOutcome {
  if (checked === undefined || checked === false) {
    return { fieldKey, status: "skipped", message: "checkbox not set in data" };
  }
  if (element.disabled) {
    return { fieldKey, status: "skipped", message: "disabled" };
  }
  if (options.ignoreHiddenFields && !isElementVisible(element)) {
    return { fieldKey, status: "skipped", message: "hidden" };
  }
  if (options.dontOverwriteExisting && element.checked && !checked) {
    return { fieldKey, status: "skipped", message: "already checked" };
  }
  element.checked = checked;
  if (options.triggerDomEvents) {
    fireDomInputEvents(element);
  }
  return { fieldKey, status: "filled" };
}

export function fillSelectByLabel(
  element: HTMLSelectElement,
  optionLabel: string | undefined,
  fieldKey: string,
  options: ValueFillOptions = DEFAULT_OPTIONS
): FieldFillOutcome {
  if (!optionLabel || optionLabel.trim() === "") {
    return { fieldKey, status: "skipped", message: "empty value" };
  }
  if (element.disabled) {
    return { fieldKey, status: "skipped", message: "disabled" };
  }
  if (options.ignoreHiddenFields && !isElementVisible(element)) {
    return { fieldKey, status: "skipped", message: "hidden" };
  }
  if (options.dontOverwriteExisting && hasExistingValue(element)) {
    return { fieldKey, status: "skipped", message: "already has value" };
  }

  const tokens = optionLabel
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const primary = optionLabel.trim().toLowerCase();
  let matched = false;
  for (let i = 0; i < element.options.length; i += 1) {
    const opt = element.options[i];
    if (opt.disabled) {
      // skip
      continue;
    }
    const text = opt.text.trim().toLowerCase();
    const val = opt.value.trim().toLowerCase();
    const exact = text === primary || val === primary;
    const partial =
      tokens.length > 0 &&
      tokens.some((t) => text === t || val === t || text.includes(t) || val.includes(t) || t.includes(text));
    if (exact || partial) {
      element.selectedIndex = i;
      matched = true;
      break;
    }
  }
  if (!matched) {
    return { fieldKey, status: "failed", message: `option not found: ${optionLabel}` };
  }
  if (options.triggerDomEvents) {
    fireDomInputEvents(element);
  }
  return { fieldKey, status: "filled" };
}

export function fillRadioByNameAndValue(
  name: string,
  value: string | undefined,
  fieldKey: string,
  options: ValueFillOptions = DEFAULT_OPTIONS
): FieldFillOutcome {
  if (!value || value.trim() === "") {
    return { fieldKey, status: "skipped", message: "empty value" };
  }
  const radios = document.querySelectorAll(`input[type="radio"][name="${CSS.escape(name)}"]`);
  if (radios.length === 0) {
    return { fieldKey, status: "failed", message: `radio group not found: ${name}` };
  }
  const target = value.trim().toLowerCase();
  let chosen: HTMLInputElement | undefined;
  radios.forEach((node) => {
    const input = node as HTMLInputElement;
    const val = input.value.trim().toLowerCase();
    let labelText = "";
    if (input.id) {
      const label = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
      labelText = (label?.textContent || "").trim().toLowerCase();
    }
    if (
      val === target ||
      val.includes(target) ||
      target.includes(val) ||
      labelText.includes(target) ||
      target.includes(labelText)
    ) {
      chosen = input;
    }
  });
  if (!chosen) {
    return { fieldKey, status: "failed", message: `radio value not found: ${value}` };
  }
  const radioEl = chosen;
  if (radioEl.disabled) {
    return { fieldKey, status: "skipped", message: "disabled" };
  }
  if (options.dontOverwriteExisting) {
    const anyChecked = Array.from(radios).some((n) => (n as HTMLInputElement).checked);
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

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function waitForSelectOptions(
  element: HTMLSelectElement,
  minOptions: number,
  timeoutMs = 8000,
  pollMs = 200
): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (element.options.length >= minOptions) {
      return true;
    }
    await delay(pollMs);
  }
  return element.options.length >= minOptions;
}