import React from "react";

import { IconArchive, IconClear, IconSettings } from "src/popup/icons";

export function PopupHeader({
  savedCountLabel,
  onArchive,
  onSettings,
}: {
  savedCountLabel: string;
  onArchive: () => void;
  onSettings: () => void;
}) {
  return (
    <header className="nx-header">
      <div className="nx-header-brand">
        <img className="nx-logo" src="images/icon-48.png" alt="" width={36} height={36} />
        <div>
          <h1 className="nx-title">Nexora</h1>
          <p className="nx-subtitle">{savedCountLabel}</p>
        </div>
      </div>
      <div className="nx-header-actions">
        <button
          type="button"
          className="nx-icon-btn"
          aria-label="Property archive"
          title="Property archive"
          onClick={onArchive}
        >
          <IconArchive />
        </button>
        <button type="button" className="nx-icon-btn" aria-label="Settings" title="Settings" onClick={onSettings}>
          <IconSettings />
        </button>
        <button
          type="button"
          className="nx-icon-btn nx-close-btn"
          aria-label="Close panel"
          title="Close panel"
          onClick={() => window.close()}
        >
          <IconClear size={15} />
        </button>
      </div>
    </header>
  );
}