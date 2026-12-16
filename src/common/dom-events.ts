export type FillableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function fireDomInputEvents(element: FillableElement, includeClick = true): void {
  const events = includeClick ? ["input", "click", "change", "blur"] : ["input", "change", "blur"];
  events.forEach((eventName) => {
    element.dispatchEvent(new Event(eventName, { bubbles: true, cancelable: true }));
  });
}

export function isElementVisible(element: HTMLElement): boolean {
  const el = element as FillableElement & { offsetWidth?: number; offsetHeight?: number };
  if (!el.offsetHeight && !el.offsetWidth) {
    return false;
  }
  if (window.getComputedStyle(element).visibility === "hidden") {
    return false;
  }
  return true;
}

export function hasExistingValue(element: FillableElement): boolean {
  if (element instanceof HTMLSelectElement) {
    return element.selectedIndex > 0 && element.value.trim().length > 0;
  }
  if (element instanceof HTMLInputElement) {
    if (element.type === "checkbox" || element.type === "radio") {
      return element.checked;
    }
    return element.value.trim().length > 0;
  }
  if (element instanceof HTMLTextAreaElement) {
    return element.value.trim().length > 0;
  }
  return false;
}