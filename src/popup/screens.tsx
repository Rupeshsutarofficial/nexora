import React, { useState } from "react";

import { ListingPageDetection } from "src/extraction/types";
import { analyzePayload, countPopulatedFields, formatEuro } from "src/popup/analysis-stats";
import { ANALYZE_STEPS, progressPercent } from "src/popup/analyze-steps";
import { copyJsonToClipboard, JsonCodeEditor, validateJsonText } from "src/popup/JsonCodeEditor";
import { getJsonParseError } from "src/popup/json-errors";
import { siteDisplayName } from "src/popup/helpers";
import {
  IconAlertCircle,
  IconArea,
  IconArrowRight,
  IconBack,
  IconBath,
  IconBed,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconChevronUp,
  IconClear,
  IconCode,
  IconCopy,
  IconGarage,
  IconHome,
  IconRedo,
  IconReset,
  IconSpinner,
  IconStepPending,
  IconWarning,
  IconWrap,
} from "src/popup/icons";
import { PopupHeader } from "src/popup/PopupHeader";
import { PropertyRecord } from "src/property/schema";

export function AnalyzingScreen({
  listing,
  activeStep,
  savedCountLabel,
  onCancel,
  onArchive,
  onSettings,
}: {
  listing: ListingPageDetection;
  activeStep: number;
  savedCountLabel: string;
  onCancel: () => void;
  onArchive: () => void;
  onSettings: () => void;
}) {
  const site = listing.site!;
  const brandIcon = site === "immobiliare.it" ? "images/brand-immobiliare.svg" : "images/brand-idealista.svg";

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <div className="nx-analyze-bar">
        <img src={brandIcon} alt="" width={14} height={14} className="nx-analyze-bar-icon" />
        <span className="nx-analyze-bar-site">{siteDisplayName(site)}</span>
        <span className="nx-analyze-bar-detect">
          <span className="nx-detect-live" aria-hidden />
          Listing detected
        </span>
      </div>
      <main className="nx-main nx-main-analyze">
        <h2 className="nx-analyze-title">Analyzing property</h2>
        <p className="nx-analyze-sub">Reading and organizing property information…</p>
        <div className="nx-progress-track">
          <div className="nx-progress-fill" style={{ width: `${progressPercent(activeStep)}%` }} />
        </div>
        <ol className="nx-steps">
          {ANALYZE_STEPS.map((step, index) => {
            let status: "pending" | "active" | "done" = "pending";
            if (index < activeStep) {
              status = "done";
            } else if (index === activeStep) {
              status = "active";
            }
            return (
              <li key={step.id} className={`nx-step nx-step-${status}`}>
                <span className="nx-step-marker">
                  {status === "done" ? (
                    <span className="nx-step-check">
                      <IconCheck />
                    </span>
                  ) : status === "active" ? (
                    <IconSpinner size={18} className="nx-step-spinner" />
                  ) : (
                    <IconStepPending size={16} className="nx-step-pending" />
                  )}
                </span>
                <div className="nx-step-body">
                  <p className="nx-step-title">{step.title}</p>
                  <p className="nx-step-desc">{step.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <button type="button" className="nx-btn nx-btn-secondary nx-btn-block nx-cancel-btn" onClick={onCancel}>
          Cancel
        </button>
      </main>
    </>
  );
}

export function AnalyzedScreen({
  payload,
  listing,
  records,
  savedCountLabel,
  onArchive,
  onSettings,
  onSaveOnly,
  onSaveFill,
  onViewJson,
  onBack,
}: {
  payload: Record<string, unknown>;
  listing: ListingPageDetection | null;
  records: PropertyRecord[];
  savedCountLabel: string;
  onArchive: () => void;
  onSettings: () => void;
  onSaveOnly: () => void;
  onSaveFill: () => void;
  onViewJson: () => void;
  onBack: () => void;
}) {
  const stats = analyzePayload(payload, records);
  const contract = payload.contract as Record<string, unknown> | undefined;
  const location = payload.location as Record<string, unknown> | undefined;
  const measurements = payload.measurements as Record<string, unknown> | undefined;
  const ambienti = payload.ambienti as Record<string, unknown> | undefined;
  const description = payload.description as Record<string, unknown> | undefined;
  const energy = payload.energy as Record<string, unknown> | undefined;
  const comfort = payload.comfort as Record<string, unknown> | undefined;
  const livelli = payload.livelli as Record<string, unknown> | undefined;
  const statoImmobile = payload.statoImmobile as Record<string, unknown> | undefined;

  const title =
    (description?.titolo as string) || listing?.previewTitle || (payload.label as string) || "Property listing";
  const locLine =
    listing?.previewLocation || [location?.comune, location?.provincia].filter(Boolean).join(", ") || "—";
  const price = formatEuro(measurements?.prezzo as number | undefined) || listing?.previewPrice;
  const sqm = measurements?.metriQuadri as number | undefined;
  const beds = ambienti?.camere as number | undefined;
  const baths = ambienti?.bagni as number | undefined;
  const garage = ambienti?.garage as number | undefined;

  const [infoOpen, setInfoOpen] = useState(true);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(true);

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <main className="nx-main nx-main-analyzed">
        <div className="nx-analyzed-hero-card">
          <button type="button" className="nx-back-icon nx-fill-back-btn" onClick={onBack} aria-label="Back">
            <IconBack />
          </button>
          <span className="nx-fill-success-icon" aria-hidden>
            <IconCheckCircle size={18} />
          </span>
          <div className="nx-analyzed-hero-copy">
            <h2 className="nx-analyzed-title">Property analyzed</h2>
            <p className="nx-analyzed-sub">Review details before filling CRM.</p>
          </div>
          <span className="nx-badge nx-badge-ok nx-analyzed-count-pill">
            <IconCheck size={12} />
            <strong>{stats.extractedCount} fields</strong>
          </span>
        </div>

        <article className="nx-summary-card">
          <div className="nx-summary-top">
            {listing?.previewImage ? (
              <img src={listing.previewImage} alt="" className="nx-summary-thumb" />
            ) : (
              <div className="nx-summary-thumb nx-summary-thumb-ph" />
            )}
            <div className="nx-summary-meta">
              <h3 className="nx-summary-name">{title}</h3>
              <p className="nx-summary-loc">{locLine}</p>
            </div>
            {price ? <span className="nx-summary-price">{price}</span> : null}
          </div>
          {sqm || beds || baths || garage ? (
            <div className="nx-summary-specs">
              {sqm ? (
                <span className="nx-crm-stat-pill">
                  <IconArea size={13} /> {sqm} m²
                </span>
              ) : null}
              {beds ? (
                <span className="nx-crm-stat-pill">
                  <IconBed size={13} /> {beds} Beds
                </span>
              ) : null}
              {baths ? (
                <span className="nx-crm-stat-pill">
                  <IconBath size={13} /> {baths} Baths
                </span>
              ) : null}
              {garage ? (
                <span className="nx-crm-stat-pill">
                  <IconGarage size={13} /> {garage} Garage
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="nx-summary-foot">
            {stats.reviewCount > 0 ? (
              <span className="nx-badge nx-badge-warn">
                <IconWarning size={12} />
                {stats.reviewCount} need review
              </span>
            ) : (
              <span className="nx-crm-ready">
                <IconCheck size={12} />
                Ready for CRM
              </span>
            )}
            <button type="button" className="nx-json-pill-btn" onClick={onViewJson}>
              <IconCode size={13} />
              View property JSON
            </button>
          </div>
        </article>

        <div className="nx-accordions-card">
          <section className="nx-accordion">
            <button type="button" className="nx-accordion-head" onClick={() => setInfoOpen((v) => !v)}>
              <span className="nx-accordion-icon" aria-hidden>
                <IconHome size={14} />
              </span>
              <span>Property information</span>
              {infoOpen ? <IconChevronUp /> : <IconChevronDown />}
            </button>
            {infoOpen ? (
              <dl className="nx-field-grid">
                <FieldRow label="Contract" value={(contract?.tipoContratto as string) || "—"} />
                <FieldRow label="Property type" value={(contract?.tipologia as string) || "—"} />
                <FieldRow
                  label="Type detail"
                  value={(contract?.tipologiaDettagliata as string) || ""}
                  needsReview={!contract?.tipologiaDettagliata}
                  placeholder="Missing detail"
                />
                <FieldRow
                  label="Reference"
                  value={(measurements?.nRiferimento as string) || ""}
                  needsReview={!measurements?.nRiferimento}
                  placeholder="Add reference"
                />
                <FieldRow label="Address" value={(location?.indirizzoReale as string) || "—"} />
                <FieldRow label="Province" value={(location?.provincia as string) || "—"} />
                <FieldRow label="Municipality" value={(location?.comune as string) || "—"} />
                <FieldRow
                  label="Zone"
                  value={(location?.zona as string) || ""}
                  needsReview={!location?.zona}
                  placeholder="Select zone"
                />
              </dl>
            ) : null}
          </section>

          <section className="nx-accordion">
            <button type="button" className="nx-accordion-head" onClick={() => setRoomsOpen((v) => !v)}>
              <span className="nx-accordion-icon" aria-hidden>
                <IconBed size={14} />
              </span>
              <span>Rooms &amp; spaces</span>
              {roomsOpen ? <IconChevronUp /> : <IconChevronDown />}
            </button>
            {roomsOpen ? (
              <dl className="nx-field-grid">
                <FieldRow label="Rooms" value={ambienti?.numeroLocali != null ? String(ambienti.numeroLocali) : "—"} />
                <FieldRow label="Bedrooms" value={beds != null ? String(beds) : "—"} />
                <FieldRow label="Bathrooms" value={baths != null ? String(baths) : "—"} />
                <FieldRow label="Garage" value={garage != null ? String(garage) : "—"} />
                <FieldRow label="Floor" value={livelli?.pianoNumero != null ? String(livelli.pianoNumero) : "—"} />
              </dl>
            ) : null}
          </section>

          <section className="nx-accordion">
            <button type="button" className="nx-accordion-head" onClick={() => setTechOpen((v) => !v)}>
              <span className="nx-accordion-icon" aria-hidden>
                <IconArea size={14} />
              </span>
              <span>Energy &amp; building</span>
              {techOpen ? <IconChevronUp /> : <IconChevronDown />}
            </button>
            {techOpen ? (
              <dl className="nx-field-grid">
                <FieldRow label="Energy class" value={(energy?.classeEnergetica as string) || "—"} />
                <FieldRow label="Heating" value={heatingLabel(comfort)} />
                <FieldRow label="Condition" value={(statoImmobile?.statoManutenzione as string) || "—"} />
                <FieldRow
                  label="Condo fees"
                  value={
                    measurements?.speseCondominiali != null
                      ? `${measurements.speseCondominiali} €/mese`
                      : "—"
                  }
                />
                <FieldRow
                  label="Built"
                  value={measurements?.annoCostruzione != null ? String(measurements.annoCostruzione) : "—"}
                />
              </dl>
            ) : null}
          </section>
        </div>

        <div className="nx-analyzed-actions">
          <button type="button" className="nx-btn nx-btn-secondary nx-btn-half" onClick={onSaveOnly} disabled={!stats.valid}>
            Save only
          </button>
          <button type="button" className="nx-btn nx-btn-primary nx-btn-grow" onClick={onSaveFill} disabled={!stats.valid}>
            Save &amp; fill CRM
            <IconArrowRight size={16} />
          </button>
        </div>
      </main>
    </>
  );
}

function heatingLabel(comfort?: Record<string, unknown>): string {
  if (!comfort) {
    return "—";
  }
  const parts: string[] = [];
  if (comfort.riscaldamentoAutonomo) {
    parts.push("Autonomo");
  }
  if (comfort.riscaldamentoCentralizzato) {
    parts.push("Centralizzato");
  }
  if (comfort.riscaldamentoPavimento) {
    parts.push("Pavimento");
  }
  if (comfort.ariaCondizionata) {
    parts.push("A/C");
  }
  if (comfort.predisposizioneAriaCondizionata) {
    parts.push("A/C predisposizione");
  }
  return parts.length ? parts.join(", ") : "—";
}

function FieldRow({
  label,
  value,
  needsReview,
  placeholder,
}: {
  label: string;
  value: string;
  needsReview?: boolean;
  placeholder?: string;
}) {
  const showPlaceholder = needsReview && !value;
  return (
    <>
      <dt>{label}</dt>
      <dd className={showPlaceholder ? "nx-field-review" : undefined}>
        {showPlaceholder ? (
          <>
            <IconWarning size={12} className="nx-field-warn-icon" />
            <span className="nx-field-placeholder">{placeholder || "Review"}</span>
          </>
        ) : (
          value || "—"
        )}
      </dd>
    </>
  );
}

export function PropertyJsonScreen({
  jsonText,
  baselineJson,
  savedCountLabel,
  onJsonChange,
  onBack,
  onApply,
  onArchive,
  onSettings,
}: {
  jsonText: string;
  baselineJson: string;
  savedCountLabel: string;
  onJsonChange: (t: string) => void;
  onBack: () => void;
  onApply: () => void;
  onArchive: () => void;
  onSettings: () => void;
}) {
  const trimmed = jsonText.trim();
  const validation = validateJsonText(jsonText);
  const parseError = trimmed ? getJsonParseError(jsonText) : null;
  const fieldCount = validation.valid ? countPopulatedFields(JSON.parse(trimmed)) : 0;
  const [wordWrap, setWordWrap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [clearedBackup, setClearedBackup] = useState<string | null>(null);

  async function handleCopyJson() {
    if (!trimmed) {
      return;
    }
    const ok = await copyJsonToClipboard(jsonText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  }

  function handleClearJson() {
    if (!jsonText) {
      return;
    }
    setClearedBackup(jsonText);
    onJsonChange("");
  }

  function handleRestoreJson() {
    if (!clearedBackup) {
      return;
    }
    onJsonChange(clearedBackup);
    setClearedBackup(null);
  }

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <div className="nx-manual-nav">
        <button type="button" className="nx-back-icon" onClick={onBack} aria-label="Back">
          <IconBack />
        </button>
        <div>
          <h2 className="nx-manual-page-title">Property JSON</h2>
          <p className="nx-manual-page-sub">Structured property data for your CRM.</p>
        </div>
      </div>
      <main className="nx-main nx-main-manual-add">
        <div className="nx-manual-editor-card">
          <div className="nx-manual-editor-toolbar">
            <span className="nx-manual-editor-label">
              <IconCode size={14} />
              Property JSON
            </span>
            <span className="nx-manual-editor-tools">
              <button
                type="button"
                className={`nx-icon-tool${wordWrap ? " is-active" : ""}`}
                aria-label="Toggle word wrap"
                aria-pressed={wordWrap}
                title="Toggle word wrap"
                onClick={() => setWordWrap((w) => !w)}
              >
                <IconWrap size={14} />
              </button>
              <button
                type="button"
                className="nx-icon-tool"
                aria-label="Copy JSON"
                title={copied ? "Copied!" : "Copy JSON"}
                disabled={!trimmed}
                onClick={() => void handleCopyJson()}
              >
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              </button>
              {!jsonText && clearedBackup ? (
                <button
                  type="button"
                  className="nx-icon-tool"
                  aria-label="Restore JSON"
                  title="Restore JSON"
                  onClick={handleRestoreJson}
                >
                  <IconRedo size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="nx-icon-tool"
                  aria-label="Clear JSON"
                  title="Clear JSON"
                  disabled={!jsonText}
                  onClick={handleClearJson}
                >
                  <IconClear size={14} />
                </button>
              )}
            </span>
          </div>
          <div className="nx-manual-editor-body">
            {!trimmed ? <span className="nx-manual-placeholder">Paste your JSON here…</span> : null}
            <JsonCodeEditor
              value={jsonText}
              onChange={onJsonChange}
              activeLine={parseError?.line}
              wordWrap={wordWrap}
            />
          </div>
          <div className="nx-manual-editor-meta">
            <button
              type="button"
              className="nx-example-link"
              onClick={() => {
                setClearedBackup(null);
                onJsonChange(baselineJson);
              }}
            >
              <IconReset size={13} />
              Reset
            </button>
            <span className="nx-char-count">{jsonText.length} characters</span>
          </div>
        </div>

        {parseError ? (
          <div className="nx-manual-error-row" role="alert">
            <IconAlertCircle size={14} />
            <span>
              Invalid JSON{parseError.line ? ` (line ${parseError.line})` : ""}: {parseError.message}
            </span>
          </div>
        ) : validation.valid ? (
          <div className="nx-manual-valid-row">
            <span className="nx-json-valid">
              <IconCheckCircle size={14} />
              Valid JSON
            </span>
            <span className="nx-field-count">{fieldCount} fields</span>
          </div>
        ) : null}

        <div className="nx-json-footer-actions">
          <button type="button" className="nx-btn nx-btn-secondary nx-btn-half" onClick={onBack}>
            Cancel
          </button>
          <button type="button" className="nx-btn nx-btn-primary nx-btn-grow" onClick={onApply} disabled={!validation.valid}>
            Apply Changes
          </button>
        </div>
      </main>
    </>
  );
}