import React from "react";

import { EXTENSION_VERSION } from "src/popup/helpers";
import {
  IconAlertCircle,
  IconBack,
  IconExternalLink,
  IconLock,
  IconScan,
  IconSearch,
  IconSliders,
} from "src/popup/icons";
import { PopupHeader } from "src/popup/PopupHeader";
import { ExtensionPreferences } from "src/property/storage";

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`nx-toggle ${checked ? "is-on" : ""}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span className="nx-toggle-knob" />
    </button>
  );
}

function SettingRow({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="nx-setting-row">
      <span className="nx-setting-icon" aria-hidden>
        {icon}
      </span>
      <div className="nx-setting-text">
        <p className="nx-setting-title">{title}</p>
        <p className="nx-setting-desc">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export function SettingsScreen({
  prefs,
  savedCountLabel,
  onBack,
  onArchive,
  onSettings,
  onPrefChange,
}: {
  prefs: ExtensionPreferences;
  savedCountLabel: string;
  onBack: () => void;
  onArchive: () => void;
  onSettings: () => void;
  onPrefChange: (patch: Partial<ExtensionPreferences>) => void;
}) {

  return (
    <>
      <PopupHeader savedCountLabel={savedCountLabel} onArchive={onArchive} onSettings={onSettings} />
      <div className="nx-settings-nav">
        <button type="button" className="nx-back-icon" onClick={onBack} aria-label="Back">
          <IconBack />
        </button>
        <h2 className="nx-settings-page-title">Settings</h2>
      </div>
      <main className="nx-main nx-main-settings">
        <p className="nx-settings-section-label">EXTRACTION</p>
        <div className="nx-settings-group">
          <SettingRow
            icon={<IconScan size={14} />}
            title="Detect supported websites"
            description="Automatically recognize property listings"
            checked={prefs.detectSupportedWebsites}
            onChange={(v) => onPrefChange({ detectSupportedWebsites: v })}
          />
          <SettingRow
            icon={<IconExternalLink size={14} />}
            title="Save source URL"
            description="Keep the original listing link"
            checked={prefs.saveSourceUrl}
            onChange={(v) => onPrefChange({ saveSourceUrl: v })}
          />
          <SettingRow
            icon={<IconAlertCircle size={14} />}
            title="Duplicate detection"
            description="Warn before saving existing properties"
            checked={prefs.warnOnDuplicates}
            onChange={(v) => onPrefChange({ warnOnDuplicates: v })}
          />
        </div>

        <p className="nx-settings-section-label">CRM AUTOFILL</p>
        <div className="nx-settings-group">
          <SettingRow
            icon={<IconSliders size={14} />}
            title="Skip empty fields"
            description="Only fill available property information"
            checked={prefs.skipEmptyFieldsOnFill}
            onChange={(v) => onPrefChange({ skipEmptyFieldsOnFill: v })}
          />
          <SettingRow
            icon={<IconLock size={14} />}
            title="Protect existing values"
            description="Avoid overwriting populated CRM fields"
            checked={prefs.dontOverwriteExisting}
            onChange={(v) => onPrefChange({ dontOverwriteExisting: v })}
          />
          <SettingRow
            icon={<IconSearch size={14} />}
            title="Highlight missing fields"
            description="Show fields that need manual review"
            checked={prefs.highlightMissingFields}
            onChange={(v) => onPrefChange({ highlightMissingFields: v })}
          />
        </div>

        <p className="nx-settings-section-label">ABOUT</p>
        <div className="nx-settings-about">
          <div className="nx-settings-about-row">
            <div className="nx-settings-about-brand">
              <img className="nx-settings-about-logo" src="images/icon-48.png" alt="" width={28} height={28} />
              <div className="nx-settings-about-meta">
                <span className="nx-settings-about-name">Nexora</span>
                <span className="nx-settings-about-sub">Property Assistant</span>
              </div>
            </div>
            <span className="nx-settings-about-ver">v{EXTENSION_VERSION}</span>
          </div>
          <p className="nx-settings-privacy">
            <IconLock size={13} />
            <span>Property data is stored locally on this device</span>
          </p>
        </div>
      </main>
    </>
  );
}