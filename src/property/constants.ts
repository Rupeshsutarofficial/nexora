/** Known enumerations from GestionaleImmobiliare Master Context — extend when CRM enums are verified. */

export const PROPERTY_SCHEMA_VERSION = 1;

export const TIPO_CONTRATTO = ["Vendita", "Affitto"] as const;

export const CLASSIFICAZIONE_ENERGETICA = ["APE", "APE-2015"] as const;

export const ESPOSIZIONE_OPTIONS = ["Nord", "Est", "Sud", "Ovest", "No-Nord"] as const;

export const RADIO_COUNT_OPTIONS = ["0", "1", "2", "3", "più di 3"] as const;

export const RIPOSTIGLI_COUNT_OPTIONS = ["0", "1", "2", "più di 2"] as const;

export const TIPOLOGIA_RESIDENTIAL = [
  "appartamento",
  "attico",
  "bifamiliare",
  "cantina",
  "casa a schiera",
  "casa singola",
  "garage",
  "loft - openspace",
  "monolocale",
  "multiproprieta",
  "palazzo",
  "posto auto",
  "quadrifamiliare",
  "rustico",
  "stanze",
  "trifamiliare",
  "villa",
] as const;

export const TIPOLOGIA_COMMERCIAL = [
  "agriturismo",
  "attività commerciale",
  "bar",
  "bed & breakfast",
  "capannone",
  "casa indipendente con attività",
  "casa vacanze",
  "cascina",
  "centro estetico",
  "coworking",
  "edicola",
  "enoteca",
  "fabbricato",
  "hotel",
  "laboratorio",
  "magazzino",
  "negozio",
  "officina",
  "pizzeria",
  "pub",
  "ristorante",
  "tabaccheria",
  "ufficio",
] as const;

export const TIPOLOGIA_OPTIONS = [...TIPOLOGIA_RESIDENTIAL, ...TIPOLOGIA_COMMERCIAL] as const;

/** Provincia → comuni (partial catalog from Master Context). */
export const PROVINCIA_COMUNI: Record<string, readonly string[]> = {
  Verona: [
    "Bardolino",
    "Garda",
    "Lazise",
    "Cavaion Veronese",
    "Costermano sul Garda",
    "Castelnuovo del Garda",
  ],
  Brescia: [
    "Gardone Riviera",
    "Gargnano",
    "Toscolano-Maderno",
    "Desenzano del Garda",
    "Pozzolengo",
    "Sirmione",
  ],
};

export const COMUNE_ZONE: Record<string, readonly string[]> = {
  Bardolino: ["Centro", "Calmasino", "Cisano"],
  "Gardone Riviera": [
    "Fasano Sopra",
    "Fasano Sotto",
    "Gardone Sopra",
    "Gardone Sotto",
    "Centro",
    "Morgnaga",
    "San Michele",
    "Supiane",
    "Tresnico",
  ],
  Gargnano: ["Bogliaco", "Centro", "Muslone", "Navazzo", "Villa", "Villavetro"],
  "Toscolano-Maderno": ["Cecina", "Gaino", "Maclino", "Maderno", "Monte Maderno", "Toscolano", "Centro"],
  "Desenzano del Garda": ["Centenaro", "Rivoltella", "San Martino", "Vaccarolo", "Centro"],
  Garda: ["Centro"],
  Pozzolengo: ["Centro"],
  Lazise: ["Lazise", "Lazise - Centro"],
  Sirmione: ["Colombare", "Lugana", "Centro"],
  "Cavaion Veronese": ["Cavaion", "Centro", "Sega"],
  "Costermano sul Garda": ["Albarè", "Castion", "Centro", "Marciaga"],
  "Castelnuovo del Garda": ["Castelnuovo", "Centro", "Cavalcaselle", "Sandrà"],
};

export const GESTIONALE_HOST_PATTERN = /^https:\/\/pannello\.gestionaleimmobiliare\.it\//;

export const STORAGE_KEYS = {
  properties: "gi_properties",
  preferences: "gi_preferences",
} as const;