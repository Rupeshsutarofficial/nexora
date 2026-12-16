// @ts-nocheck
async function getCurrentTabId() {
  let tab;
	let queryOptions = { active: true, lastFocusedWindow: true };
	// `tab` will either be a `tabs.Tab` instance or `undefined`.
   [tab] = await chrome.tabs.query(queryOptions);
	return tab?.id ?? -1;
}

import {
  CreateContextMenus,
  getDevAutofillSettings,
  GetMessage,
  saveDevAutofillSettings,
} from "src/common/helpers";


import { MessageRequest, IProfile, IDevAutofillSettings } from "src/types";

function sendMessageToFrame(
  tabId: number,
  frameId: number | undefined,
  message: MessageRequest
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const options = frameId === undefined ? undefined : { frameId };
    chrome.tabs.sendMessage(tabId, message, options, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

async function injectContentScripts(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    files: ["build/content-script.js"],
  });
}

async function relayToTabMainFrame(
  message: MessageRequest,
  tabIdFromCaller?: number
): Promise<unknown> {
  let tabId =
    typeof tabIdFromCaller === "number" && tabIdFromCaller >= 0 ? tabIdFromCaller : await getCurrentTabId();
  if (tabId < 0) {
    return { ok: false, error: "No active tab." };
  }

  const deliver = () =>
    new Promise<unknown>((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, { frameId: 0 }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(response);
      });
    });

  try {
    return await deliver();
  } catch {
    await injectContentScripts(tabId);
    await new Promise((r) => setTimeout(r, 150));
    return deliver();
  }
}

async function relayFillGestionale(request: MessageRequest, tabIdFromPopup?: number): Promise<unknown> {
  let tabId = typeof tabIdFromPopup === "number" && tabIdFromPopup >= 0 ? tabIdFromPopup : await getCurrentTabId();
  if (tabId < 0) {
    return { ok: false, error: "No active tab. Click the CRM page, then try again." };
  }

  const pickBestFillResponse = (responses: Array<{ frameId: number; response: FillRelayResponse }>) => {
    let best: FillRelayResponse | null = null;
    let bestScore = -1;
    responses.forEach(({ response }) => {
      if (!response || response.ok === false) {
        return;
      }
      const filled = response.summary?.filled?.length ?? 0;
      const failed = response.summary?.failed?.length ?? 0;
      const skipped = response.summary?.skipped?.length ?? 0;
      const score = filled * 10000 + failed * 100 + skipped;
      if (score > bestScore) {
        bestScore = score;
        best = response;
      }
    });
    return best;
  };

  type FillRelayResponse = {
    ok?: boolean;
    summary?: { filled?: unknown[]; skipped?: unknown[]; failed?: unknown[] };
    error?: string;
  };

  const tryDeliver = async (): Promise<unknown> => {
    const frames = await chrome.webNavigation.getAllFrames({ tabId });
    const frameList = frames?.length ? frames : [{ frameId: 0 }];
    const collected: Array<{ frameId: number; response: FillRelayResponse }> = [];
    let lastError = "Could not connect to the CRM page.";

    for (const frame of frameList) {
      try {
        const response = (await sendMessageToFrame(tabId, frame.frameId, request)) as FillRelayResponse;
        if (response?.ok !== false) {
          collected.push({ frameId: frame.frameId, response });
        } else if (response.error && !response.error.includes("not the Gestionale")) {
          collected.push({ frameId: frame.frameId, response: { ok: true, summary: { filled: [], skipped: [], failed: [] } } });
        }
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
      }
    }

    const best = pickBestFillResponse(collected);
    if (best) {
      return best;
    }
    throw new Error(lastError);
  };

  try {
    return await tryDeliver();
  } catch {
    await injectContentScripts(tabId);
    await new Promise((r) => setTimeout(r, 150));
    return tryDeliver();
  }
}

function NotifyTabsOfNewOptions(options: IDevAutofillSettings) {
  chrome.tabs.query({}, (tabs: any[]) => {
    tabs.forEach((tab: { id: any; }) => {
      if (tab && tab.id && tab.id !== chrome.tabs.TAB_ID_NONE) {
        chrome.tabs.sendMessage(
          tab.id,
          { type: "receiveNewOptions", data: { options } },
          () => chrome.runtime.lastError
        );
      }
    });
  });
}

function handleMessage(
  request: MessageRequest,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: any) => void
): boolean | null {
  switch (request.type) {
    
    case "getOptions": {
      getDevAutofillSettings().then((result) => {
        sendResponse({ options: result });
      });
      return true;
    }

    case "setProfileBadge": {
      const profile = request.data as IProfile;
      chrome.action.setBadgeText({ text: "★", tabId: sender.tab?.id });
      chrome.action.setBadgeBackgroundColor({ color: "#757575", tabId: sender.tab?.id });
      chrome.action.setTitle({
        title: `${GetMessage("actionTitle")}\n${GetMessage("matchedProfile")}: ${profile.name}`,
        tabId: sender.tab?.id,
      });
      return true;
    }

    case "clearProfileBadge": {
      chrome.action.setBadgeText({ text: "", tabId: sender.tab?.id });
      return true;
    }

    case "optionsUpdated": {
      getDevAutofillSettings().then((options) => {
        NotifyTabsOfNewOptions(options);
      });
      return true;
    }

    case "fillGestionaleProperty": {
      const requestedTabId = request.data?.tabId as number | undefined;
      relayFillGestionale(request, requestedTabId).then(sendResponse).catch((err) => {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      });
      return true;
    }

    case "detectListingPage": {
      const tabId = request.data?.tabId as number | undefined;
      relayToTabMainFrame({ type: "detectListingPage" }, tabId)
        .then(sendResponse)
        .catch((err) => {
          sendResponse({
            supported: false,
            isListingPage: false,
            url: "",
            error: err instanceof Error ? err.message : String(err),
          });
        });
      return true;
    }

    case "analyzeListing": {
      const tabId = request.data?.tabId as number | undefined;
      relayToTabMainFrame({ type: "analyzeListing" }, tabId)
        .then(sendResponse)
        .catch((err) => {
          sendResponse({ ok: false, errors: [err instanceof Error ? err.message : String(err)] });
        });
      return true;
    }

    default:
      return null;
    }
  }
 

if (chrome.sidePanel?.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

if (chrome.runtime.onInstalled) {
  chrome.runtime.onInstalled.addListener((details) => {
    if (chrome.sidePanel?.setPanelBehavior) {
      chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
    }
    if (details.reason === "update") {
      try {
        if (details.previousVersion && details.previousVersion.startsWith("3.2")) {
          getDevAutofillSettings().then((options) => {
            options.fieldMatchSettings.matchAriaLabelledBy = true;
            saveDevAutofillSettings(options);
          });
        }
      } catch (ex) {
        // eslint-disable-next-line no-alert
        window.alert(GetMessage("bgPage_errorMigratingOptions", [ex.message]));
      }
    }
  });
}

chrome.runtime.onMessage.addListener(handleMessage);

function fillAllInputs() {
  window.giDevAutofill && window.giDevAutofill.fillAllInputs();
}

function fillThisForm() {
  window.giDevAutofill.fillThisForm()
}

function fillThisInput() {
  window.giDevAutofill.fillThisInput()
}

getDevAutofillSettings().then((options) => {
  CreateContextMenus(options.enableContextMenu);
});

chrome.contextMenus.onClicked.addListener(
  async (info) => {
    if (info.menuItemId === "gi-dev-fill-all") {
      await chrome.scripting.executeScript({
       func : fillAllInputs,
       target : {
         allFrames : true,
         tabId: await getCurrentTabId()
        },
      });
    }
    if (info.menuItemId === "gi-dev-fill-form") {
      await chrome.scripting.executeScript({
        func : fillThisForm,
        target : {
          allFrames : true,
          tabId: await getCurrentTabId()
                  },
      });
    }
    if (info.menuItemId === "gi-dev-fill-input") {
      await chrome.scripting.executeScript({
        func : fillThisInput,
        target : {
          allFrames : true,
          tabId: await getCurrentTabId()          
        },
      });
    }
  }
);
    
chrome.commands.onCommand.addListener(
  async (command: string) => {
  if (command === "fill_all_inputs") {
    await chrome.scripting.executeScript({
      func : fillAllInputs,
      target : {
        allFrames : true,
        tabId: await getCurrentTabId()          
      },
    });
  }
  if (command === "fill_this_form") {
    await chrome.scripting.executeScript({
      func : fillThisForm,
      target : {
        allFrames : true,
        tabId: await getCurrentTabId()          
      },
    });
  }
  if (command === "fill_this_input") {
    await chrome.scripting.executeScript({
      func : fillThisInput,
      target : {
        allFrames : true,
        tabId: await getCurrentTabId()
      },
    });
  }
});