# Nexora

Chrome extension to **store property records locally** and **autofill** forms on [GestionaleImmobiliare](https://pannello.gestionaleimmobiliare.it/). Based on the open-source form-filler engine; repurposed for real estate data entry. Property data never leaves your browser except when you export files.

## Features

- Property archive (create, edit, duplicate, delete, search)
- Import/export JSON, CSV, XLSX
- Popup and options UI for CRM autofill
- Local storage only (`chrome.storage.local`)

## Build

```bash
npm install --ignore-scripts
npm run build-dev
```

Load the `dist/` folder as an unpacked extension in Chrome.

## CRM field mapping

Selectors for the live CRM are maintained in `src/gestionale/field-map.ts` and require authenticated HTML from the GestionaleImmobiliare panel.

## Developer autofill (optional)

Context-menu shortcuts can still fill the current page with **placeholder data** for testing forms (`gi-dev-fill-*` menus). This is separate from property autofill.