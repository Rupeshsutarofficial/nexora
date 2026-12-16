import React from "react";
import { Link } from "react-router-dom";

const ChangeLogPage = () => {
  return (
    <div>
      <h2>Nexora — Note di versione</h2>
      <p>
        <Link to="/">← Archivio</Link>
      </p>
      <h3 className="h5">1.0.0</h3>
      <ul>
        <li>Archivio immobili locale (Chrome Storage)</li>
        <li>Import/export JSON, CSV, XLSX</li>
        <li>Compilazione GestionaleImmobiliare (mappatura campi in aggiornamento)</li>
        <li>Popup e impostazioni compilazione CRM</li>
      </ul>
    </div>
  );
};

export default ChangeLogPage;