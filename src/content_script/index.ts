import DevAutofillEngine from "src/common/dev-autofill-engine";
import { detectPage, runExtraction } from "src/extraction/run";
import { detectGestionaleTab, fillGestionaleProperty, FillSummary } from "src/gestionale/filler";
import { GESTIONALE_HOST_PATTERN } from "src/property/constants";
import { getPropertyById, loadPreferences } from "src/property/storage";
import { IDevAutofillSettings, MessageRequest } from "src/types";

declare global {
  interface Window {
    giDevAutofill: DevAutofillEngine;
    __giContentScriptBootstrapped?: boolean;
  }
}

function initializeDevAutofill(options: IDevAutofillSettings) {
  chrome.runtime.sendMessage({ type: "clearProfileBadge" }, () => chrome.runtime.lastError);
  window.giDevAutofill = new DevAutofillEngine(options, -1);
}

function handleMessage(request: MessageRequest): boolean | null {
  switch (request.type) {
    case "receiveNewOptions": {
      const options = request.data.options as IDevAutofillSettings;
      initializeDevAutofill(options);
      return true;
    }

    default:
      return null;
  }
}

async function analyzeWithExpandedFeatures() {
  const featureSel = '[class*="DialogSection_feature"]';
  const alreadyOpen = Boolean(document.querySelector(featureSel));
  let openedModal = false;

  if (!alreadyOpen) {
    const candidates = Array.from(document.querySelectorAll('button, [role="button"], a'));
    const expandBtn = candidates.find((el) =>
      /^(vedi|mostra)\s+tutte\s+le\s+caratteristiche$/i.test((el.textContent || "").trim())
    );
    if (expandBtn instanceof HTMLElement) {
      expandBtn.click();
      openedModal = true;
      await new Promise<void>((resolve) => {
        if (document.querySelector(featureSel)) {
          resolve();
          return;
        }
        let settled = false;
        const finish = () => {
          if (settled) {
            return;
          }
          settled = true;
          observer.disconnect();
          clearTimeout(timer);
          resolve();
        };
        const observer = new MutationObserver(() => {
          if (document.querySelector(featureSel)) {
            finish();
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        const timer = setTimeout(finish, 800);
      });
    }
  }

  try {
    return runExtraction(document, location.href);
  } finally {
    if (openedModal) {
      const closeBtn = document.querySelector(
        '[role="dialog"] button[aria-label*="chiudi" i], [role="dialog"] button[aria-label*="close" i], [role="dialog"] button[class*="close" i]'
      );
      if (closeBtn instanceof HTMLElement) {
        closeBtn.click();
      } else {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      }
    }
  }
}

async function handleGestionaleFill(propertyId: string): Promise<{
  ok: boolean;
  error?: string;
  summary?: FillSummary;
}> {
  if (!GESTIONALE_HOST_PATTERN.test(window.location.href)) {
    return { ok: false, error: "This page is not the GestionaleImmobiliare panel." };
  }
  const record = await getPropertyById(propertyId);
  if (!record) {
    return { ok: false, error: "Property not found in local storage." };
  }
  const prefs = await loadPreferences();
  const summary = await fillGestionaleProperty(record, {
    dontOverwriteExisting: prefs.dontOverwriteExisting,
    triggerDomEvents: prefs.triggerDomEvents,
    ignoreHiddenFields: false,
    highlightMissingFields: prefs.highlightMissingFields,
  });
  const filledCount = summary.filled.length;
  return {
    ok: filledCount > 0 || document.querySelectorAll("select, input, textarea").length > 0,
    summary,
    error: filledCount === 0 ? "no fields filled in this frame" : undefined,
  };
}

if (!window.__giContentScriptBootstrapped) {
  window.__giContentScriptBootstrapped = true;

  document.addEventListener("mousedown", (event) => {
    if (event.button === 2 && window.giDevAutofill) {
      window.giDevAutofill.setClickedElement(event.target as HTMLElement);
    }
  });

  chrome.runtime.sendMessage({ type: "getOptions" }, (response) => {
    if (response?.options) {
      initializeDevAutofill(response.options as IDevAutofillSettings);
    }
  });

  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.type === "fillGestionaleProperty") {
      const propertyId = request.data?.propertyId as string;
      handleGestionaleFill(propertyId).then((result) => {
        sendResponse(result);
      });
      return true;
    }
    if (request.type === "detectGestionaleTab") {
      if (window.top !== window.self) {
        return false;
      }
      sendResponse({ tab: detectGestionaleTab(document) });
      return false;
    }
    if (request.type === "detectListingPage") {
      if (window.top !== window.self) {
        sendResponse({ supported: false, isListingPage: false, url: location.href });
        return false;
      }
      sendResponse(detectPage(location.href, document));
      return false;
    }
    if (request.type === "analyzeListing") {
      if (window.top !== window.self) {
        sendResponse({ ok: false, errors: ["Run analysis on the main listing page."] });
        return false;
      }
      analyzeWithExpandedFeatures().then((result) => {
        sendResponse(result);
      });
      return true;
    }
    const handled = handleMessage(request as MessageRequest);
    return handled ?? false;
  });
}