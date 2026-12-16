import React, { useMemo, useRef, useState } from "react";

import { FillSummary, GestionaleTabKind } from "src/gestionale/filler";
import { buildAttentionItems, formatAttentionCount, formatFieldLabel, formatSkipReason } from "src/popup/fill-report";
import {
  listingRefLine,
  propertyLocationLine,
  propertyPriceLine,
  propertyTitleLine,
} from "src/popup/helpers";
import {
  IconArea,
  IconBack,
  IconBath,
  IconBed,
  IconBuilding,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconClipboard,
  IconChevronUp,
  IconCode,
  IconDownload,
  IconKebab,
  IconLock,
  IconMinus,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSend,
  IconSliders,
  IconTrash,
  IconUpload,
  IconWarning,
} from "src/popup/icons";
import { PopupHeader } from "src/popup/PopupHeader";
import { ExtensionPreferences } from "src/property/storage";
import { PropertyRecord } from "src/property/schema";
import { searchProperties } from "src/property/storage";

function CrmStrip() {
  return (
    <div className="nx-crm-strip">
      <img src="images/brand-gestionale.svg" alt="" width={14} height={14} className="nx-analyze-bar-icon" style={{ borderRadius: 6 }} />
      <span className="nx-crm-strip-name">GestionaleImmobiliare</span>
      <span className="nx-crm-strip-dot" aria-hidden />
      <span className="nx-crm-strip-connected">Connected</span>
    </div>
  );
}

export function CrmQuickFillScreen({
  records,
  selectedId,
  selectedRecord,
  prefs,
  crmTab,
  isFilling,
  tabStatus,
  savedCountLabel,
  onSelect,
  onFill,
  onArchive,
  onSettings,
  onViewJson,
  onManualAdd,
  onEditProperty,
  onDeleteProperty,
  onDelete,
  onPrefChange,
}: {
  records: PropertyRecord[];
  selectedId: string;
  selectedRecord?: PropertyRecord;
  prefs: ExtensionPreferences | null;
  crmTab: GestionaleTabKind;
  isFilling: boolean;
  tabStatus?: { info?: boolean; dettagli?: boolean };
  savedCountLabel: string;
  onSelect: (id: string) => void;
  onFill: () => void;
  onArchive: () => void;
  onSettings: () => void;
  onViewJson: () => void;
  onManualAdd: () => void;
  onEditProperty: (id: string) => void;
  onDeleteProperty: (id: string) => void;
  onDelete: () => void;
  onPrefChange: (patch: Partial<ExtensionPreferences>) => void;
}) {
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const filtered = useMemo(() => {
    const list = searchProperties(records, query);
    return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [records, query]);

  const record = selectedRecord;
  const price = record ? propertyPriceLine(record) : undefined;
  const refLine = record ? listingRefLine(record) : undefined;
  const sqm = record?.measurements.metriQuadri;
  const beds = record?.ambienti.camere;
  const baths = record?.ambienti.bagni;
  const fillLabel = isFilling
    ? "Filling…"
    : crmTab === "info"
      ? tabStatus?.info
        ? "Fill Info Again"
        : "Fill Info"
      : crmTab === "dettagli"
        ? tabStatus?.dettagli
          ? "Fill Dettagli Again"
          : "Fill Dettagli"
        : "Fill Data";

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <CrmStrip />
      <main className="nx-main nx-main-crm">
        <header className="nx-crm-intro">
          <h2 className="nx-crm-title">CRM quick fill</h2>
          <p className="nx-crm-sub">Pick a saved property or paste JSON, then fill the open CRM form.</p>
        </header>

        <div className="nx-search-wrap nx-search-wrap-crm">
          <IconSearch className="nx-search-icon" />
          <input
            type="text"
            className="nx-search-input"
            placeholder={records.length ? "Search saved properties…" : "No saved properties yet"}
            value={query}
            disabled={records.length === 0}
            onChange={(e) => {
              setQuery(e.target.value);
              setPickerOpen(true);
            }}
            onFocus={() => records.length > 0 && setPickerOpen(true)}
          />
          {records.length > 0 ? (
            <button type="button" className="nx-search-chevron" aria-label="Show list" onClick={() => setPickerOpen((v) => !v)}>
              <IconChevronDown />
            </button>
          ) : null}
        </div>
        {pickerOpen && filtered.length > 0 ? (
          <ul className="nx-picker-list nx-picker-list-crm">
            {filtered.slice(0, 6).map((r) => (
              <li key={r.id} className={`nx-picker-row ${r.id === selectedId ? "is-selected" : ""}`}>
                <button
                  type="button"
                  className="nx-picker-item"
                  onClick={() => {
                    onSelect(r.id);
                    setPickerOpen(false);
                    setQuery(propertyTitleLine(r));
                  }}
                >
                  <span className="nx-picker-name">{propertyTitleLine(r)}</span>
                  <span className="nx-picker-loc">{propertyLocationLine(r)}</span>
                </button>
                <div className="nx-picker-actions">
                  <button
                    type="button"
                    className="nx-picker-icon-btn"
                    aria-label={`Edit ${propertyTitleLine(r)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditProperty(r.id);
                      setPickerOpen(false);
                    }}
                  >
                    <IconPencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="nx-picker-icon-btn nx-picker-icon-btn-danger"
                    aria-label={`Delete ${propertyTitleLine(r)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProperty(r.id);
                    }}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="nx-crm-slot">
          {record ? (
            <article className="nx-crm-preview">
              <div className="nx-crm-preview-top">
                <div className="nx-crm-preview-thumb">
                  <IconBuilding size={18} />
                </div>
                <div className="nx-crm-preview-head">
                  <h3 className="nx-crm-preview-title">{propertyTitleLine(record)}</h3>
                  <p className="nx-crm-preview-loc">{propertyLocationLine(record)}</p>
                </div>
                {price ? <span className="nx-crm-preview-price">{price}</span> : null}
              </div>

              {sqm || beds || baths ? (
                <div className="nx-crm-preview-stats">
                  {sqm ? (
                    <span className="nx-crm-stat-pill">
                      <IconArea size={13} />
                      {sqm} m²
                    </span>
                  ) : null}
                  {beds ? (
                    <span className="nx-crm-stat-pill">
                      <IconBed size={13} />
                      {beds} Beds
                    </span>
                  ) : null}
                  {baths ? (
                    <span className="nx-crm-stat-pill">
                      <IconBath size={13} />
                      {baths} Baths
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="nx-crm-preview-foot">
                <div className="nx-crm-preview-status">
                  <span className={`nx-crm-tab-pill ${tabStatus?.info ? "is-done" : ""}`}>
                    {tabStatus?.info ? <IconCheck size={11} /> : <span className="nx-tab-dot" />}
                    Info
                  </span>
                  <span className={`nx-crm-tab-pill ${tabStatus?.dettagli ? "is-done" : ""}`}>
                    {tabStatus?.dettagli ? <IconCheck size={11} /> : <span className="nx-tab-dot" />}
                    Dettagli
                  </span>
                  {refLine ? <span className="nx-crm-ref">{refLine}</span> : null}
                </div>
                <button type="button" className="nx-crm-json-link" onClick={onViewJson}>
                  <IconCode size={13} />
                  Edit JSON
                </button>
              </div>
            </article>
          ) : (
            <div className="nx-crm-empty" role="status">
              <IconBuilding size={20} className="nx-crm-empty-icon" aria-hidden />
              <p className="nx-crm-empty-title">No property selected</p>
              <p className="nx-crm-empty-desc">
                {records.length
                  ? "Search above or paste JSON to add data and fill the CRM."
                  : "Paste JSON manually or import properties from the archive."}
              </p>
            </div>
          )}
        </div>

        <div className="nx-crm-cta-row">
          <button type="button" className="nx-btn nx-btn-secondary nx-crm-paste-btn" onClick={onManualAdd}>
            <IconClipboard size={15} />
            Paste JSON
          </button>
          <button
            type="button"
            className="nx-btn nx-btn-primary nx-crm-fill-btn"
            onClick={onFill}
            disabled={!selectedId || isFilling}
          >
            <IconSend size={16} />
            {fillLabel}
          </button>
        </div>

        <section className="nx-crm-more">
          <button type="button" className="nx-crm-more-toggle" onClick={() => setMoreOpen((v) => !v)}>
            <IconSliders size={15} />
            <span>Details & fill options</span>
            {moreOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
          </button>
          {moreOpen ? (
            <div className="nx-crm-more-panel">
              {record ? (
                <dl className="nx-field-grid nx-field-grid-compact nx-crm-detail-grid">
                  <dt>Contract</dt>
                  <dd>{record.contract.tipoContratto || "—"}</dd>
                  <dt>Type</dt>
                  <dd>{record.contract.tipologia || "—"}</dd>
                  <dt>Location</dt>
                  <dd>{propertyLocationLine(record)}</dd>
                </dl>
              ) : (
                <p className="nx-crm-more-hint">Select a property to see details.</p>
              )}
              {prefs ? (
                <div className="nx-settings-group nx-crm-settings-group">
                  <div className="nx-setting-row">
                    <span className="nx-setting-icon" aria-hidden>
                      <IconLock size={14} />
                    </span>
                    <div className="nx-setting-text">
                      <p className="nx-setting-title">Protect existing values</p>
                      <p className="nx-setting-desc">Do not overwrite populated CRM fields</p>
                    </div>
                    <button
                      type="button"
                      className={`nx-toggle ${prefs.dontOverwriteExisting ? "is-on" : ""}`}
                      role="switch"
                      aria-checked={prefs.dontOverwriteExisting}
                      aria-label="Do not overwrite existing CRM values"
                      onClick={() => onPrefChange({ dontOverwriteExisting: !prefs.dontOverwriteExisting })}
                    >
                      <span className="nx-toggle-knob" />
                    </button>
                  </div>
                  <div className="nx-setting-row">
                    <span className="nx-setting-icon" aria-hidden>
                      <IconSliders size={14} />
                    </span>
                    <div className="nx-setting-text">
                      <p className="nx-setting-title">Fire input/change events</p>
                      <p className="nx-setting-desc">Trigger CRM validation and listeners</p>
                    </div>
                    <button
                      type="button"
                      className={`nx-toggle ${prefs.triggerDomEvents ? "is-on" : ""}`}
                      role="switch"
                      aria-checked={prefs.triggerDomEvents}
                      aria-label="Fire input/change events"
                      onClick={() => onPrefChange({ triggerDomEvents: !prefs.triggerDomEvents })}
                    >
                      <span className="nx-toggle-knob" />
                    </button>
                  </div>
                </div>
              ) : null}
              <button type="button" className="nx-delete-row nx-delete-row-compact" onClick={onDelete} disabled={!selectedId}>
                <IconTrash className="nx-delete-icon" size={14} />
                Delete selected property
              </button>
            </div>
          ) : null}
        </section>
      </main>
    </>
  );
}

export function FillCompleteScreen({
  summary,
  savedCountLabel,
  onBack,
  onArchive,
  onSettings,
}: {
  summary: FillSummary;
  savedCountLabel: string;
  onBack: () => void;
  onArchive: () => void;
  onSettings: () => void;
}) {
  const attention = buildAttentionItems(summary);
  const needAttention = attention.length || summary.failed.length;
  const [activeTab, setActiveTab] = useState<"filled" | "skipped" | "attention">(
    needAttention > 0 ? "attention" : "filled"
  );

  const tabTitle =
    activeTab === "filled" ? "Filled fields" : activeTab === "skipped" ? "Skipped fields" : "Fields requiring attention";
  const tabCount =
    activeTab === "filled" ? summary.filled.length : activeTab === "skipped" ? summary.skipped.length : needAttention;

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <CrmStrip />
      <main className="nx-main nx-main-fill-done">
        <div className="nx-fill-success">
          <button type="button" className="nx-back-icon nx-fill-back-btn" onClick={onBack} aria-label="Back">
            <IconBack />
          </button>
          <span className="nx-fill-success-icon" aria-hidden>
            <IconCheckCircle size={18} />
          </span>
          <div className="nx-fill-success-copy">
            <h2 className="nx-fill-success-title">Form filled successfully</h2>
            <p className="nx-fill-success-sub">Tap any category below to inspect field details.</p>
          </div>
        </div>

        <div className="nx-stat-grid nx-stat-grid-fill" role="tablist" aria-label="Fill summary categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "filled"}
            className={`nx-stat-cell nx-stat-ok ${activeTab === "filled" ? "is-active" : ""}`}
            onClick={() => setActiveTab("filled")}
          >
            <IconCheck size={13} />
            <span className="nx-stat-num">{formatAttentionCount(summary.filled.length)}</span>
            <span className="nx-stat-label">Fields filled</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "skipped"}
            className={`nx-stat-cell nx-stat-muted ${activeTab === "skipped" ? "is-active" : ""}`}
            onClick={() => setActiveTab("skipped")}
          >
            <IconMinus size={13} />
            <span className="nx-stat-num">{formatAttentionCount(summary.skipped.length)}</span>
            <span className="nx-stat-label">Fields skipped</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "attention"}
            className={`nx-stat-cell nx-stat-warn ${activeTab === "attention" ? "is-active" : ""}`}
            onClick={() => setActiveTab("attention")}
          >
            <IconWarning size={13} />
            <span className="nx-stat-num">{formatAttentionCount(needAttention)}</span>
            <span className="nx-stat-label">Need attention</span>
          </button>
        </div>

        <section className="nx-fill-list-card" role="tabpanel" aria-label={tabTitle}>
          <div className="nx-fill-list-head">
            <h3 className="nx-attention-title">{tabTitle}</h3>
            <span className={`nx-fill-list-badge is-${activeTab}`}>{tabCount}</span>
          </div>

          {activeTab === "filled" ? (
            summary.filled.length > 0 ? (
              <ul className="nx-fill-list">
                {summary.filled.map((item) => (
                  <li key={item.fieldKey} className="nx-fill-list-row">
                    <span className="nx-fill-row-badge is-filled" aria-hidden>
                      <IconCheck size={12} />
                    </span>
                    <span className="nx-attention-text">
                      <span className="nx-attention-name">{formatFieldLabel(item.fieldKey)}</span>
                      <span className="nx-attention-detail">{item.fieldKey}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="nx-fill-list-empty">No fields were filled on this tab.</p>
            )
          ) : activeTab === "skipped" ? (
            summary.skipped.length > 0 ? (
              <ul className="nx-fill-list">
                {summary.skipped.map((item) => (
                  <li key={item.fieldKey} className="nx-fill-list-row">
                    <span className="nx-fill-row-badge is-skipped" aria-hidden>
                      <IconMinus size={12} />
                    </span>
                    <span className="nx-attention-text">
                      <span className="nx-attention-name">{formatFieldLabel(item.fieldKey)}</span>
                      <span className="nx-attention-detail">{formatSkipReason(item.message)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="nx-fill-list-empty">No fields were skipped.</p>
            )
          ) : attention.length > 0 ? (
            <ul className="nx-fill-list">
              {attention.map((item) => (
                <li key={item.fieldKey} className="nx-fill-list-row">
                  <span className="nx-fill-row-badge is-attention" aria-hidden>
                    <IconWarning size={12} />
                  </span>
                  <span className="nx-attention-text">
                    <span className="nx-attention-name">{item.title}</span>
                    <span className="nx-attention-detail">{item.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="nx-fill-all-clear">
              <IconCheckCircle size={15} />
              <span>All mapped fields filled cleanly</span>
            </div>
          )}
        </section>

        <div className="nx-fill-actions">
          <p className="nx-fill-note">
            <IconLock size={12} />
            <span>Safe mode · Form not submitted yet</span>
          </p>
        </div>
      </main>
    </>
  );
}

export function PropertyArchiveScreen({
  records,
  savedCountLabel,
  onBack,
  onArchive,
  onSettings,
  onOpenProperty,
  onAddProperty,
  onImportFile,
  onExport,
  onMenuAction,
}: {
  records: PropertyRecord[];
  savedCountLabel: string;
  onBack: () => void;
  onArchive: () => void;
  onSettings: () => void;
  onOpenProperty: (id: string) => void;
  onAddProperty: () => void;
  onImportFile: (file: File) => void;
  onExport: () => void;
  onMenuAction: (id: string, action: "export" | "delete") => void;
}) {
  const [query, setQuery] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const sorted = useMemo(() => {
    const list = searchProperties(records, query);
    return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [records, query]);

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <div className="nx-archive-head">
        <button type="button" className="nx-back-icon" onClick={onBack} aria-label="Back">
          <IconBack />
        </button>
        <div className="nx-archive-head-text">
          <h2 className="nx-archive-title">Property archive</h2>
          <p className="nx-archive-sub">Browse and manage your saved properties.</p>
        </div>
      </div>
      <main className="nx-main nx-main-archive">
        <div className="nx-search-wrap nx-search-wrap-block">
          <IconSearch className="nx-search-icon" />
          <input
            type="text"
            className="nx-search-input"
            placeholder="Search properties…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {sorted.length > 0 ? (
          <ul className="nx-archive-list">
            {sorted.map((r) => {
              const price = propertyPriceLine(r);
              return (
                <li key={r.id} className="nx-archive-item">
                  <button type="button" className="nx-archive-row" onClick={() => onOpenProperty(r.id)}>
                    <span className="nx-archive-thumb">
                      <IconBuilding size={18} />
                    </span>
                    <span className="nx-archive-info">
                      <span className="nx-archive-name">{propertyTitleLine(r)}</span>
                      <span className="nx-archive-loc">{propertyLocationLine(r)}</span>
                    </span>
                    {price ? <span className="nx-archive-price">{price}</span> : null}
                  </button>
                  <div className="nx-archive-menu-wrap">
                    <button
                      type="button"
                      className="nx-kebab"
                      aria-label="Actions"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId(openMenuId === r.id ? null : r.id);
                      }}
                    >
                      <IconKebab />
                    </button>
                    {openMenuId === r.id ? (
                      <div className="nx-kebab-menu">
                        <button type="button" onClick={() => { onMenuAction(r.id, "export"); setOpenMenuId(null); }}>
                          Export JSON
                        </button>
                        <button type="button" className="danger" onClick={() => { onMenuAction(r.id, "delete"); setOpenMenuId(null); }}>
                          Delete
                        </button>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="nx-archive-empty" role="status">
            <span className="nx-archive-empty-icon" aria-hidden>
              {query.trim() ? <IconSearch size={22} /> : <IconBuilding size={22} />}
            </span>
            <p className="nx-archive-empty-title">
              {query.trim() ? "No properties match your search" : "No saved properties yet"}
            </p>
            <p className="nx-archive-empty-desc">
              {query.trim()
                ? "Try another keyword or clear the search field."
                : "Add a property manually or import a JSON, CSV, or XLSX file."}
            </p>
          </div>
        )}

        <div className="nx-archive-actions">
          <button type="button" className="nx-btn nx-btn-primary nx-archive-add" onClick={onAddProperty}>
            <IconPlus />
            Add property
          </button>
          <button type="button" className="nx-btn nx-btn-secondary nx-archive-io" onClick={() => fileRef.current?.click()}>
            <IconUpload />
            Import
          </button>
          <button type="button" className="nx-btn nx-btn-secondary nx-archive-io" onClick={onExport}>
            <IconDownload />
            Export
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.csv,.xlsx,application/json"
          className="nx-hidden-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportFile(file);
            }
            e.target.value = "";
          }}
        />
      </main>
    </>
  );
}