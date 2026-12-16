import React, { useRef, useState } from "react";

import { countPopulatedFields } from "src/popup/analysis-stats";
import { EXAMPLE_PROPERTY_JSON } from "src/popup/helpers";
import { copyJsonToClipboard, JsonCodeEditor, validateJsonText } from "src/popup/JsonCodeEditor";
import { getJsonParseError } from "src/popup/json-errors";
import {
  IconAlertCircle,
  IconArrowRight,
  IconBack,
  IconCheck,
  IconCheckCircle,
  IconClear,
  IconCode,
  IconCopy,
  IconRedo,
  IconWrap,
} from "src/popup/icons";
import { PopupHeader } from "src/popup/PopupHeader";

export function ManualAddPropertyScreen({
  jsonText,
  savedCountLabel,
  onJsonChange,
  onBack,
  onSaveOnly,
  onReview,
  onArchive,
  onSettings,
}: {
  jsonText: string;
  savedCountLabel: string;
  onJsonChange: (t: string) => void;
  onBack: () => void;
  onSaveOnly: () => void;
  onReview: () => void;
  onArchive: () => void;
  onSettings: () => void;
}) {
  const trimmed = jsonText.trim();
  const valid = trimmed ? validateJsonText(jsonText).valid : false;
  const parseError = trimmed ? getJsonParseError(jsonText) : null;
  const fieldCount = valid ? countPopulatedFields(JSON.parse(trimmed)) : 0;
  const charCount = jsonText.length;
  const editorWrapRef = useRef<HTMLDivElement>(null);
  const [wordWrap, setWordWrap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [clearedBackup, setClearedBackup] = useState<string | null>(null);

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

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <div className="nx-manual-nav">
        <button type="button" className="nx-back-icon" onClick={onBack} aria-label="Back">
          <IconBack />
        </button>
        <div>
          <h2 className="nx-manual-page-title">Add property manually</h2>
          <p className="nx-manual-page-sub">Paste your property JSON to review, save or fill your CRM.</p>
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
          <div ref={editorWrapRef} className="nx-manual-editor-body">
            {!trimmed ? <span className="nx-manual-placeholder">Paste your JSON here…</span> : null}
            {!trimmed ? <span className="nx-manual-hint-badge">Ctrl + V</span> : null}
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
              onClick={() => onJsonChange(EXAMPLE_PROPERTY_JSON)}
            >
              <IconCode size={12} />
              View example JSON
            </button>
            <span className="nx-char-count">{charCount} characters</span>
          </div>
        </div>

        {parseError ? (
          <div className="nx-json-error-box">
            <IconAlertCircle className="nx-json-error-icon" />
            <span>
              <strong>Invalid JSON</strong> {parseError.message}
              {parseError.line ? ` on line ${parseError.line}` : ""}.
            </span>
          </div>
        ) : valid ? (
          <div className="nx-manual-valid-row">
            <span className="nx-json-valid">
              <IconCheckCircle size={14} />
              Valid JSON
            </span>
            <span className="nx-field-count">{fieldCount} fields</span>
          </div>
        ) : null}

        <div className="nx-manual-footer-actions">
          <button type="button" className="nx-btn nx-btn-secondary nx-btn-half" onClick={onSaveOnly} disabled={!valid}>
            Save only
          </button>
          <button type="button" className="nx-btn nx-btn-primary nx-btn-grow" onClick={onReview} disabled={!valid}>
            Review property
            <IconArrowRight size={16} />
          </button>
        </div>
      </main>
    </>
  );
}