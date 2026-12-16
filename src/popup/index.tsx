import React, { useEffect, useRef, useState } from "react";
import { render } from "react-dom";

import { ListingPageDetection } from "src/extraction/types";
import { FillSummary, GestionaleTabKind } from "src/gestionale/filler";
import {
  EXTENSION_VERSION,
  SUPPORTED_SITES,
  propertyLocationLine,
  propertyTitleLine,
  recentProperties,
  siteDisplayName,
} from "src/popup/helpers";
import { ANALYZE_STEPS } from "src/popup/analyze-steps";
import {
  IconArchive,
  IconBuilding,
  IconClipboard,
  IconExternalLink,
  IconScan,
  IconScanEmpty,
  IconTrash,
} from "src/popup/icons";
import { CrmQuickFillScreen, FillCompleteScreen, PropertyArchiveScreen } from "src/popup/crm-screens";
import { ManualAddPropertyScreen } from "src/popup/manual-screens";
import { PopupHeader } from "src/popup/PopupHeader";
import { AnalyzedScreen, AnalyzingScreen, PropertyJsonScreen } from "src/popup/screens";
import { SettingsScreen } from "src/popup/settings-screens";
import { GESTIONALE_HOST_PATTERN } from "src/property/constants";
import {
  buildImportPreview,
  exportPropertiesJson,
  formatPropertyForEditor,
  parseCsvImport,
  parseJsonImport,
  parseXlsxImport,
} from "src/property/import-export";
import { commitPropertyImport } from "src/property/import-commit";
import { findPropertyBySourceUrl } from "src/property/listing-url";
import { persistImportPayload } from "src/property/persist-import";
import { createEmptyPropertyRecord, PropertyRecord } from "src/property/schema";
import {
  deleteProperty,
  ExtensionPreferences,
  getPropertyDisplayName,
  loadPreferences,
  loadProperties,
  savePreferences,
} from "src/property/storage";

import "src/popup/popup.css";

type PopupScreen = "home" | "archive" | "analyzing" | "analyzed" | "json" | "fillComplete" | "settings" | "manualAdd";

function PopupApp() {
  const [records, setRecords] = useState<PropertyRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [onGestionale, setOnGestionale] = useState(false);
  const [fillSummary, setFillSummary] = useState<FillSummary | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: "ok" | "warn" | "err" } | null>(null);
  const [jsonText, setJsonText] = useState("");
  const [prefs, setPrefs] = useState<ExtensionPreferences | null>(null);
  const [listing, setListing] = useState<ListingPageDetection | null>(null);
  const [activeTabId, setActiveTabId] = useState<number | undefined>();
  const [screen, setScreen] = useState<PopupScreen>("home");
  const [analyzeStep, setAnalyzeStep] = useState(0);
  const [analyzedPayload, setAnalyzedPayload] = useState<Record<string, unknown> | null>(null);
  const [jsonBaseline, setJsonBaseline] = useState("");
  const [jsonReturnTo, setJsonReturnTo] = useState<PopupScreen | "crm">("home");
  const [manualReturnTo, setManualReturnTo] = useState<PopupScreen | "crm">("home");
  const [analyzedReturnTo, setAnalyzedReturnTo] = useState<PopupScreen | "crm">("home");
  const [crmTab, setCrmTab] = useState<GestionaleTabKind>("unknown");
  const [isFilling, setIsFilling] = useState(false);
  const analyzeTimers = useRef<ReturnType<typeof setInterval> | null>(null);
  const analyzeCancelled = useRef(false);
  const draftSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editingPropertyIdRef = useRef<string | null>(null);

  const showDetected = listing?.supported && listing.isListingPage;
  const recents = recentProperties(records, 2);

  async function refreshRecords() {
    const list = await loadProperties();
    setRecords(list);
    return list;
  }

  function setEditingProperty(id: string | null) {
    editingPropertyIdRef.current = id;
  }

  function showAnalyzedFromRecord(
    record: PropertyRecord,
    det: ListingPageDetection | null,
    pref?: ExtensionPreferences | null
  ) {
    const draft = pref?.jsonEditorDrafts?.[record.id];
    const formatted = draft?.trim() || formatPropertyForEditor(record);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(formatted) as Record<string, unknown>;
    } catch {
      parsed = JSON.parse(formatPropertyForEditor(record)) as Record<string, unknown>;
    }
    setAnalyzedPayload(parsed);
    setEditorJson(formatted, false);
    setJsonBaseline(formatted);
    setSelectedId(record.id);
    setEditingProperty(record.id);
    if (det) {
      setListing(det);
    }
    setAnalyzedReturnTo("home");
    setScreen("analyzed");
  }

  async function persistEditingPayload(payload: Record<string, unknown>, propertyId: string) {
    const list = await loadProperties();
    const existing = list.find((r) => r.id === propertyId);
    const enriched: Record<string, unknown> = { ...payload, id: propertyId };
    if (existing?.sourceUrl && !enriched.sourceUrl) {
      enriched.sourceUrl = existing.sourceUrl;
    }
    const { records: merged, record } = await persistImportPayload(enriched, list);
    setRecords(merged);
    if (record) {
      const formatted = formatPropertyForEditor(record);
      setAnalyzedPayload(JSON.parse(formatted) as Record<string, unknown>);
      setJsonBaseline(formatted);
      const p = await loadPreferences();
      await savePreferences({
        jsonEditorDrafts: { ...p.jsonEditorDrafts, [record.id]: formatted },
        activeListingPropertyId: record.id,
      });
    }
  }

  async function syncActiveTab(isInitial = false) {
    let list = await refreshRecords();
    const p = await loadPreferences();
    setPrefs(p);

    const tabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, resolve);
    });
    const tab = tabs[0];
    const url = tab?.url || "";
    const isCrm = GESTIONALE_HOST_PATTERN.test(url);
    setOnGestionale(isCrm);
    const tabId = tab?.id;
    setActiveTabId(tabId);
    if (isCrm && tabId) {
      chrome.tabs.sendMessage(tabId, { type: "detectGestionaleTab" }, (resp) => {
        if (chrome.runtime.lastError || !resp?.tab) {
          setCrmTab("unknown");
          return;
        }
        setCrmTab(resp.tab as GestionaleTabKind);
      });
    } else {
      setCrmTab("unknown");
    }

    let det: ListingPageDetection | null = null;
    if (tabId && p.detectSupportedWebsites && !isCrm) {
      det = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "detectListingPage", data: { tabId } }, (response) => {
          if (chrome.runtime.lastError || !response) {
            resolve(null);
            return;
          }
          resolve(response as ListingPageDetection);
        });
      });
    } else if (url) {
      det = { supported: false, isListingPage: false, url };
    }
    if (det) {
      setListing(det);
    }

    if (det?.isListingPage && det.url) {
      list = await loadProperties();
      const byUrl = findPropertyBySourceUrl(list, det.url);
      if (byUrl) {
        showAnalyzedFromRecord(byUrl, det, p);
        await savePreferences({ activeListingPropertyId: byUrl.id, selectedPropertyId: byUrl.id });
        setSelectedId(byUrl.id);
        return;
      }
    }

    if (!isInitial) {
      setScreen((prev) => (prev === "fillComplete" || prev === "analyzed" ? "home" : prev));
    }

    let selId = p.selectedPropertyId || "";
    if (selId && !list.some((r) => r.id === selId)) {
      selId = list[0]?.id || "";
      await savePreferences({ selectedPropertyId: selId || null });
    }
    if (selId) {
      setSelectedId(selId);
    }
    if (isInitial) {
      setEditingProperty(null);
      if (p.jsonEditorDraft?.trim()) {
        setJsonText(p.jsonEditorDraft);
      } else if (selId) {
        const record = list.find((r) => r.id === selId);
        if (record) {
          setJsonText(formatPropertyForEditor(record));
        }
      }
    }
  }

  useEffect(() => {
    void syncActiveTab(true);
    const onActivated = () => {
      void syncActiveTab(false);
    };
    const onUpdated = (_tabId: number, changeInfo: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => {
      if (tab.active && (changeInfo.status === "complete" || changeInfo.url)) {
        void syncActiveTab(false);
      }
    };
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(onUpdated);
    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(onUpdated);
    };
  }, []);

  function persistJsonDraft(text: string) {
    if (draftSaveTimer.current) {
      clearTimeout(draftSaveTimer.current);
    }
    draftSaveTimer.current = setTimeout(() => {
      void (async () => {
        const propertyId = editingPropertyIdRef.current;
        if (propertyId) {
          const current = await loadPreferences();
          await savePreferences({
            jsonEditorDrafts: { ...current.jsonEditorDrafts, [propertyId]: text },
          });
          try {
            const rows = parseJsonImport(text);
            const row = rows[0];
            if (row && typeof row === "object") {
              await persistEditingPayload(row as Record<string, unknown>, propertyId);
            }
          } catch {
            /* invalid JSON while typing */
          }
          return;
        }
        await savePreferences({ jsonEditorDraft: text });
      })();
    }, 400);
  }

  function setEditorJson(text: string, persist = true) {
    setJsonText(text);
    if (persist) {
      persistJsonDraft(text);
    }
  }

  function showMsg(text: string, tone: "ok" | "warn" | "err" = "ok") {
    setMessage({ text, tone });
  }

  async function handleSelect(id: string) {
    setSelectedId(id);
    await savePreferences({ selectedPropertyId: id || null });
    if (id) {
      const record = records.find((r) => r.id === id);
      if (record) {
        setEditorJson(formatPropertyForEditor(record));
      }
    }
  }

  function openProperty(id: string) {
    void handleSelect(id);
    const record = records.find((r) => r.id === id);
    openManualAdd("archive", record ? formatPropertyForEditor(record) : "");
  }

  function openManualAdd(from: PopupScreen | "crm", baseline = "") {
    setManualReturnTo(from);
    setEditingProperty(null);
    const text = baseline || prefs?.jsonEditorDraft || "";
    if (text) {
      setEditorJson(text);
    } else {
      setEditorJson("");
    }
    setScreen("manualAdd");
    setMessage(null);
  }

  function openJsonEditor(from: PopupScreen | "crm", baseline?: string) {
    setJsonReturnTo(from);
    setJsonBaseline(baseline ?? jsonText);
    if (baseline !== undefined) {
      setEditorJson(baseline);
    }
    setScreen("json");
    setMessage(null);
  }

  function clearAnalyzeTimers() {
    if (analyzeTimers.current) {
      clearInterval(analyzeTimers.current);
      analyzeTimers.current = null;
    }
  }

  function getActiveCrmTab(): Promise<{ tabId?: number; onCrm: boolean }> {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs[0];
        const onCrm = GESTIONALE_HOST_PATTERN.test(tab?.url || "");
        setOnGestionale(onCrm);
        resolve({ tabId: tab?.id, onCrm });
      });
    });
  }

  function requestFill(propertyId: string): Promise<boolean> {
    if (isFilling) {
      return Promise.resolve(false);
    }
    setMessage(null);
    setFillSummary(null);
    setIsFilling(true);
    return getActiveCrmTab().then(
      ({ tabId, onCrm }) =>
        new Promise((resolve) => {
          if (!onCrm) {
            setIsFilling(false);
            showMsg("Open the GestionaleImmobiliare tab, then try again.", "warn");
            resolve(false);
            return;
          }
          if (!tabId) {
            setIsFilling(false);
            showMsg("No active tab found.", "err");
            resolve(false);
            return;
          }
          chrome.runtime.sendMessage(
            { type: "fillGestionaleProperty", data: { propertyId, tabId } },
            (response) => {
              setIsFilling(false);
              if (chrome.runtime.lastError) {
                showMsg(chrome.runtime.lastError.message || "Communication error.", "err");
                resolve(false);
                return;
              }
              if (!response?.ok) {
                showMsg(response?.error || "Fill failed.", "err");
                resolve(false);
                return;
              }
              const sum = response.summary as FillSummary;
              setFillSummary(sum);
              const filledTab =
                sum?.tab && sum.tab !== "unknown" ? sum.tab : crmTab !== "unknown" ? crmTab : null;
              if (filledTab === "info" || filledTab === "dettagli") {
                setCrmTab(filledTab);
                const prevMap = prefs?.filledTabsByProperty || {};
                const nextMap = {
                  ...prevMap,
                  [propertyId]: { ...prevMap[propertyId], [filledTab]: true },
                };
                void handlePrefChange({ filledTabsByProperty: nextMap });
              }
              if (sum?.filled?.length > 0 || (sum?.skipped?.length ?? 0) > 0) {
                setScreen("fillComplete");
                resolve(true);
                return;
              }
              showMsg("No fields filled — check data or fill options.", "warn");
              resolve(false);
            }
          );
        })
    );
  }

  function resolveImportedId(merged: PropertyRecord[], imported: PropertyRecord): string | undefined {
    const byId = merged.find((r) => r.id === imported.id);
    if (byId) {
      return byId.id;
    }
    const ref = imported.measurements.nRiferimento?.trim();
    const comune = imported.location.comune?.trim();
    if (ref && comune) {
      const byKey = merged.find(
        (r) => r.measurements.nRiferimento?.trim() === ref && r.location.comune?.trim() === comune
      );
      if (byKey) {
        return byKey.id;
      }
    }
    return merged[0]?.id;
  }

  async function runImport(rows: unknown[], options?: { fillAfterSave?: boolean }) {
    const warnDupes = prefs?.warnOnDuplicates !== false;
    let rowsToImport = rows;
    if (!prefs?.saveSourceUrl) {
      rowsToImport = rows.map((row) => {
        if (!row || typeof row !== "object") {
          return row;
        }
        const copy = { ...(row as Record<string, unknown>) };
        delete copy.sourceUrl;
        return copy;
      });
    }
    const preview = buildImportPreview(rowsToImport, records);
    if (preview.validCount === 0) {
      const firstErr = preview.rows.find((r) => !r.valid);
      showMsg(firstErr?.errors.join(" · ") || "Invalid property data.", "err");
      return;
    }
    const { records: merged, addedCount, updatedCount } = await commitPropertyImport(preview, warnDupes, records);
    setRecords(merged);

    const imported = preview.rows.find((r) => r.valid && r.record)?.record;
    const fillId = imported ? resolveImportedId(merged, imported) : undefined;
    const saved = fillId ? merged.find((r) => r.id === fillId) : imported;
    if (saved) {
      setEditorJson(formatPropertyForEditor(saved));
    }
    if (fillId) {
      setSelectedId(fillId);
      setEditingProperty(fillId);
      await savePreferences({ selectedPropertyId: fillId });
    }

    const { onCrm } = await getActiveCrmTab();
    const parts = [];
    if (addedCount) {
      parts.push(`${addedCount} added`);
    }
    if (updatedCount) {
      parts.push(`${updatedCount} updated`);
    }
    const importNote = parts.length ? `Saved (${parts.join(", ")}).` : "Saved.";
    if (fillId && onCrm && options?.fillAfterSave !== false) {
      await requestFill(fillId);
      return;
    }
    if (fillId && !onCrm) {
      showMsg(`${importNote} Open CRM and use Fill CRM.`, "ok");
      return;
    }
    showMsg(importNote, "ok");
  }

  async function saveFromCurrentJson(fillAfterSave: boolean) {
    setMessage(null);
    try {
      const text = jsonText.trim() || (analyzedPayload ? JSON.stringify(analyzedPayload, null, 2) : "");
      const rows = parseJsonImport(text);
      await runImport(rows, { fillAfterSave });
      void refreshRecords();
      if (!fillAfterSave) {
        showMsg("Property saved.", "ok");
      }
    } catch (e) {
      showMsg(e instanceof Error ? e.message : String(e), "err");
    }
  }

  async function finishAnalyze(payload: Record<string, unknown>) {
    const listingUrl = listing?.url || (typeof payload.sourceUrl === "string" ? payload.sourceUrl : "");
    const enriched: Record<string, unknown> = listingUrl ? { ...payload, sourceUrl: listingUrl } : payload;
    try {
      const list = await loadProperties();
      const { records: merged, record } = await persistImportPayload(enriched, list);
      setRecords(merged);
      if (!record) {
        setScreen("home");
        showMsg("Could not save extracted property.", "err");
        return;
      }
      const formatted = formatPropertyForEditor(record);
      const parsed = JSON.parse(formatted) as Record<string, unknown>;
      setAnalyzedPayload(parsed);
      setEditorJson(formatted, false);
      setJsonBaseline(formatted);
      setSelectedId(record.id);
      setEditingProperty(record.id);
      const p = await loadPreferences();
      await savePreferences({
        selectedPropertyId: record.id,
        activeListingPropertyId: record.id,
        jsonEditorDrafts: { ...p.jsonEditorDrafts, [record.id]: formatted },
      });
      setAnalyzedReturnTo("home");
      setScreen("analyzed");
      setAnalyzeStep(0);
    } catch (e) {
      setScreen("home");
      showMsg(e instanceof Error ? e.message : String(e), "err");
    }
  }

  async function handleAnalyzeListing() {
    if (!activeTabId || !listing) {
      showMsg("No active tab found.", "err");
      return;
    }
    analyzeCancelled.current = false;
    clearAnalyzeTimers();
    setMessage(null);
    setScreen("analyzing");
    setAnalyzeStep(0);

    let stepIndex = 0;
    analyzeTimers.current = setInterval(() => {
      if (analyzeCancelled.current) {
        return;
      }
      stepIndex = Math.min(stepIndex + 1, ANALYZE_STEPS.length - 1);
      setAnalyzeStep(stepIndex);
    }, 520);

    chrome.runtime.sendMessage({ type: "analyzeListing", data: { tabId: activeTabId } }, (result) => {
      clearAnalyzeTimers();
      if (analyzeCancelled.current) {
        return;
      }
      if (chrome.runtime.lastError) {
        setScreen("home");
        showMsg(chrome.runtime.lastError.message || "Could not analyze this page.", "err");
        return;
      }
      const extraction = result as {
        ok: boolean;
        importPayload?: Record<string, unknown>;
        errors?: string[];
      };
      if (!extraction?.ok || !extraction.importPayload) {
        setScreen("home");
        showMsg(extraction?.errors?.join(" · ") || "Extraction failed.", "err");
        return;
      }
      setAnalyzeStep(ANALYZE_STEPS.length - 1);
      setTimeout(() => void finishAnalyze(extraction.importPayload!), 280);
    });
  }

  function handleCancelAnalyze() {
    analyzeCancelled.current = true;
    clearAnalyzeTimers();
    setScreen("home");
  }

  async function handlePrefChange(patch: Partial<ExtensionPreferences>) {
    if (!prefs) {
      return;
    }
    setPrefs({ ...prefs, ...patch });
    await savePreferences(patch);
  }

  async function handleDeleteProperty(id: string) {
    const record = records.find((r) => r.id === id);
    if (!record) {
      return;
    }
    // eslint-disable-next-line no-alert
    if (!window.confirm(`Delete "${getPropertyDisplayName(record)}"?`)) {
      return;
    }
    await deleteProperty(id);
    const list = await refreshRecords();
    if (selectedId === id) {
      const next = list[0]?.id || "";
      await handleSelect(next);
    }
    showMsg("Property removed.", "ok");
  }

  async function handleDeleteSelected() {
    if (!selectedId) {
      return;
    }
    await handleDeleteProperty(selectedId);
  }

  function handleExportArchive() {
    const blob = new Blob([exportPropertiesJson(records)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexora-properties.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportProperty(id: string) {
    const rec = records.find((r) => r.id === id);
    if (!rec) {
      return;
    }
    const slug = (rec.label || rec.id)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    const blob = new Blob([formatPropertyForEditor(rec)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || rec.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportArchiveFile(file: File) {
    try {
      const name = file.name.toLowerCase();
      let rows: unknown[] = [];
      if (name.endsWith(".xlsx")) {
        rows = parseXlsxImport(await file.arrayBuffer());
      } else {
        const text = await file.text();
        rows = name.endsWith(".csv") ? parseCsvImport(text) : parseJsonImport(text);
      }
      await runImport(rows, { fillAfterSave: false });
      void refreshRecords();
    } catch (e) {
      showMsg(e instanceof Error ? e.message : String(e), "err");
    }
  }

  function handleAddProperty() {
    openManualAdd("archive", formatPropertyForEditor(createEmptyPropertyRecord()));
  }

  function handleReviewManual() {
    try {
      const parsed = JSON.parse(jsonText.trim()) as Record<string, unknown>;
      setAnalyzedPayload(parsed);
      setJsonBaseline(JSON.stringify(parsed, null, 2));
      setAnalyzedReturnTo("manualAdd");
      setScreen("analyzed");
    } catch (e) {
      showMsg(e instanceof Error ? e.message : "Invalid JSON", "err");
    }
  }

  async function handleSaveManualOnly() {
    try {
      await runImport(parseJsonImport(jsonText.trim()), { fillAfterSave: false });
      showMsg("Property saved.", "ok");
    } catch (e) {
      showMsg(e instanceof Error ? e.message : String(e), "err");
    }
  }

  function handleApplyJson() {
    try {
      const parsed = JSON.parse(jsonText.trim()) as Record<string, unknown>;
      setEditorJson(JSON.stringify(parsed, null, 2));
      setJsonBaseline(JSON.stringify(parsed, null, 2));
      if (jsonReturnTo === "analyzed") {
        setAnalyzedPayload(parsed);
        const propId = editingPropertyIdRef.current;
        if (propId) {
          void persistEditingPayload(parsed, propId);
        }
        setScreen("analyzed");
        return;
      }
      setScreen(jsonReturnTo === "archive" ? "archive" : "home");
    } catch (e) {
      showMsg(e instanceof Error ? e.message : "Invalid JSON", "err");
    }
  }

  function openExternalUrl(url: string) {
    chrome.tabs.create({ url });
  }

  const savedCountLabel = `${records.length} ${records.length === 1 ? "property" : "properties"} saved`;
  const selectedRecord = selectedId ? records.find((r) => r.id === selectedId) : undefined;
  const showCrmHome = onGestionale && !showDetected;

  const headerArchive = () => setScreen("archive");
  const headerSettings = () => setScreen("settings");

  return (
    <div className="nx-popup">
      {screen === "json" ? (
        <PropertyJsonScreen
          jsonText={jsonText}
          baselineJson={jsonBaseline}
          savedCountLabel={savedCountLabel}
          onJsonChange={setEditorJson}
          onBack={() => {
            if (jsonReturnTo === "analyzed") {
              setScreen("analyzed");
              return;
            }
            if (jsonReturnTo === "archive") {
              setScreen("archive");
              return;
            }
            setScreen("home");
          }}
          onApply={handleApplyJson}
          onArchive={headerArchive}
          onSettings={headerSettings}
        />
      ) : screen === "analyzing" && listing ? (
        <AnalyzingScreen
          listing={listing}
          activeStep={analyzeStep}
          savedCountLabel={savedCountLabel}
          onCancel={handleCancelAnalyze}
          onArchive={headerArchive}
          onSettings={headerSettings}
        />
      ) : screen === "analyzed" && analyzedPayload ? (
        <AnalyzedScreen
          payload={analyzedPayload}
          listing={listing}
          records={records}
          savedCountLabel={savedCountLabel}
          onArchive={headerArchive}
          onSettings={headerSettings}
          onSaveOnly={() => void saveFromCurrentJson(false)}
          onSaveFill={() => void saveFromCurrentJson(true)}
          onViewJson={() => openJsonEditor("analyzed", jsonText)}
          onBack={() => {
            if (analyzedReturnTo === "manualAdd") {
              setScreen("manualAdd");
              return;
            }
            setScreen(analyzedReturnTo === "crm" ? "home" : analyzedReturnTo);
          }}
        />
      ) : screen === "fillComplete" && fillSummary ? (
        <FillCompleteScreen
          summary={fillSummary}
          savedCountLabel={savedCountLabel}
          onBack={() => setScreen("home")}
          onArchive={headerArchive}
          onSettings={headerSettings}
        />
      ) : screen === "settings" && prefs ? (
        <SettingsScreen
          prefs={prefs}
          savedCountLabel={savedCountLabel}
          onBack={() => setScreen("home")}
          onArchive={headerArchive}
          onSettings={headerSettings}
          onPrefChange={(p) => void handlePrefChange(p)}
        />
      ) : screen === "manualAdd" ? (
        <ManualAddPropertyScreen
          jsonText={jsonText}
          savedCountLabel={savedCountLabel}
          onJsonChange={setEditorJson}
          onBack={() => setScreen(manualReturnTo === "crm" ? "home" : manualReturnTo)}
          onSaveOnly={() => void handleSaveManualOnly()}
          onReview={handleReviewManual}
          onArchive={headerArchive}
          onSettings={headerSettings}
        />
      ) : screen === "archive" ? (
        <PropertyArchiveScreen
          records={records}
          savedCountLabel={savedCountLabel}
          onBack={() => setScreen("home")}
          onArchive={headerArchive}
          onSettings={headerSettings}
          onOpenProperty={openProperty}
          onAddProperty={handleAddProperty}
          onImportFile={(f) => void handleImportArchiveFile(f)}
          onExport={handleExportArchive}
          onMenuAction={(id, action) => {
            if (action === "export") {
              handleExportProperty(id);
              return;
            }
            void handleSelect(id).then(() => handleDeleteSelected());
          }}
        />
      ) : showCrmHome ? (
        <CrmQuickFillScreen
          records={records}
          selectedId={selectedId}
          selectedRecord={selectedRecord}
          prefs={prefs}
          crmTab={crmTab}
          isFilling={isFilling}
          tabStatus={selectedId ? prefs?.filledTabsByProperty?.[selectedId] : undefined}
          savedCountLabel={savedCountLabel}
          onSelect={(id) => void handleSelect(id)}
          onFill={() => selectedId && void requestFill(selectedId)}
          onArchive={headerArchive}
          onSettings={headerSettings}
          onViewJson={() => openJsonEditor("crm", jsonText || formatPropertyForEditor(selectedRecord))}
          onManualAdd={() => openManualAdd("crm")}
          onEditProperty={(id) => {
            void handleSelect(id).then(() => {
              const rec = records.find((r) => r.id === id);
              openJsonEditor("crm", formatPropertyForEditor(rec));
            });
          }}
          onDeleteProperty={(id) => void handleDeleteProperty(id)}
          onDelete={() => void handleDeleteSelected()}
          onPrefChange={(p) => void handlePrefChange(p)}
        />
      ) : (
        <>
          <PopupHeader savedCountLabel={savedCountLabel} onArchive={headerArchive} onSettings={headerSettings} />
          <main className="nx-main">
            {showDetected && listing?.site ? (
              <DetectedHome
                listing={listing}
                onAnalyze={() => void handleAnalyzeListing()}
                onManual={() => openManualAdd("home", prefs?.jsonEditorDraft || "")}
              />
            ) : (
              <EmptyHome
                onViewArchive={() => setScreen("archive")}
                onManual={() => openManualAdd("home", prefs?.jsonEditorDraft || "")}
                onOpenUrl={openExternalUrl}
              />
            )}

            {recents.length > 0 ? (
              <section className="nx-recents">
                <h2 className="nx-recents-title">Recent properties</h2>
                <ul className="nx-recents-list">
                  {recents.map((r) => (
                    <li key={r.id} className="nx-recent-item">
                      <button type="button" className="nx-recent-row" onClick={() => openProperty(r.id)}>
                        <span className="nx-recent-icon">
                          <IconBuilding size={17} />
                        </span>
                        <span className="nx-recent-text">
                          <span className="nx-recent-name">{propertyTitleLine(r)}</span>
                          <span className="nx-recent-loc">{propertyLocationLine(r)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="nx-picker-icon-btn nx-recent-delete"
                        aria-label={`Delete ${propertyTitleLine(r)}`}
                        title="Delete property"
                        onClick={() => void handleDeleteProperty(r.id)}
                      >
                        <IconTrash size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </main>
        </>
      )}

      {message ? <p className={`nx-toast nx-toast-${message.tone}`}>{message.text}</p> : null}

      {screen === "home" || screen === "archive" || screen === "manualAdd" || showCrmHome ? (
        <footer className="nx-footer">
          <span className="nx-footer-status">
            <span className="nx-footer-dot" />
            Extension active
          </span>
          <span className="nx-footer-version">v{EXTENSION_VERSION}</span>
        </footer>
      ) : null}
    </div>
  );
}

function EmptyHome({
  onViewArchive,
  onManual,
  onOpenUrl,
}: {
  onViewArchive: () => void;
  onManual: () => void;
  onOpenUrl: (url: string) => void;
}) {
  return (
  <>
      <div className="nx-empty">
        <IconScanEmpty />
        <h2 className="nx-empty-title">No property detected</h2>
        <p className="nx-empty-desc">Open a supported property listing to extract its details.</p>
      </div>

      <section className="nx-supported">
        <p className="nx-supported-label nx-supported-label-strong">Supported websites</p>
        <ul className="nx-supported-list">
          {SUPPORTED_SITES.map((site) => (
            <li key={site.id}>
              <button type="button" className="nx-supported-row" onClick={() => onOpenUrl(site.url)}>
                <img
                  src={site.icon}
                  alt=""
                  className="nx-supported-icon"
                  width={32}
                  height={32}
                  style={{ borderRadius: site.iconRadius }}
                />
                <span className="nx-supported-text">
                  <span className="nx-supported-name">{site.name}</span>
                  <span className="nx-supported-sub">{site.subtitle}</span>
                </span>
                <IconExternalLink className="nx-supported-ext" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" className="nx-btn nx-btn-primary nx-btn-block" onClick={onViewArchive}>
        <IconArchive size={18} />
        Open property archive
      </button>
      <button type="button" className="nx-btn nx-btn-secondary nx-btn-block" onClick={onManual}>
        <IconClipboard size={18} />
        Paste JSON manually
      </button>
    </>
  );
}

function DetectedHome({
  listing,
  onAnalyze,
  onManual,
}: {
  listing: ListingPageDetection;
  onAnalyze: () => void;
  onManual: () => void;
}) {
  const site = listing.site!;
  const brandIcon = site === "immobiliare.it" ? "images/brand-immobiliare.svg" : "images/brand-idealista.svg";
  const title = listing.previewTitle || "Property listing";
  const location = listing.previewLocation || "—";
  const listingLabel = listing.listingId ? `Listing #${listing.listingId}` : "Listing";

  return (
    <section className="nx-detect-card">
      <div className="nx-detect-top">
        <img src={brandIcon} alt="" className="nx-detect-favicon" width={14} height={14} />
        <span className="nx-detect-source">
          {siteDisplayName(site)} · Listing detected
          <span className="nx-detect-live" aria-hidden />
        </span>
      </div>
      <h2 className="nx-detect-heading">Property detected</h2>

      <div className="nx-detect-preview">
        {listing.previewImage ? (
          <img src={listing.previewImage} alt="" className="nx-detect-thumb" />
        ) : (
          <div className="nx-detect-thumb nx-detect-thumb-placeholder">
            <IconBuilding size={22} />
          </div>
        )}
        <div className="nx-detect-preview-text">
          <button
            type="button"
            className="nx-detect-ext"
            aria-label="Open listing"
            onClick={() => chrome.tabs.create({ url: listing.url })}
          >
            <IconExternalLink size={14} />
          </button>
          <h3 className="nx-detect-title">{title}</h3>
          <p className="nx-detect-meta">{location}</p>
          <p className="nx-detect-id">{listingLabel}</p>
        </div>
      </div>

      <p className="nx-detect-help">Extract property details from this page and prepare them for your CRM.</p>

      <button type="button" className="nx-btn nx-btn-primary nx-btn-block" onClick={onAnalyze}>
        <IconScan size={18} />
        Analyze Property
      </button>
      <button type="button" className="nx-btn nx-btn-secondary nx-btn-block" onClick={onManual}>
        <IconClipboard size={18} />
        Paste JSON manually
      </button>
    </section>
  );
}

render(<PopupApp />, document.getElementById("root"));