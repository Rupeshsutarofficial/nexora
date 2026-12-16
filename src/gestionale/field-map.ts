/**
 * CRM fill mapping — GestionaleImmobiliare_Form_Fields_Reference.pdf only.
 * Info tab: verified selectors on immobile_edit.html; Dettagli tabs: label discovery (selector null).
 */

export type CrmFieldType = "text" | "number" | "textarea" | "select" | "checkbox" | "radio";

export interface CrmFieldMapping {
  key: string;
  label: string;
  type: CrmFieldType;
  selector: string | null;
  radioName?: string | null;
  tab?: "Info" | "Ambienti" | "Livelli" | "Comfort" | "Stato" | "Altro";
}

/** PDF section 1 — Info (field order 1–33). */
const INFO_MAPPINGS: CrmFieldMapping[] = [
  {
    key: "contract.tipoContratto",
    label: "Tipo di contratto",
    type: "radio",
    selector: null,
    radioName: "tipo_contratto",
    tab: "Info",
  },
  {
    key: "contract.cantiereResidenza",
    label: "Cantiere / Residence",
    type: "text",
    selector: "#gestionale_cantieri_name",
    tab: "Info",
  },
  { key: "contract.dettaglioContratto", label: "Dettaglio contratto", type: "select", selector: "#tipo_proprieta", tab: "Info" },
  { key: "contract.statoAlRogito", label: "Stato al rogito", type: "select", selector: "#stato_rogito", tab: "Info" },
  { key: "contract.immobileAReddito", label: "Immobile a reddito", type: "checkbox", selector: "#immobile_reddito", tab: "Info" },
  { key: "contract.destinazioneUso", label: "Destinazione d'uso", type: "select", selector: "select[name='destinazione_uso']", tab: "Info" },
  { key: "contract.tipologia", label: "Tipologia", type: "select", selector: "#annunci_categorie_id", tab: "Info" },
  { key: "contract.tipologiaDettagliata", label: "Tipologia dettagliata", type: "select", selector: "#annunci_categorie_micro_id", tab: "Info" },
  { key: "location.nazione", label: "Nazione", type: "select", selector: "#ind_stati_id", tab: "Info" },
  { key: "location.provincia", label: "Provincia", type: "select", selector: "#ind_province_id", tab: "Info" },
  { key: "location.comune", label: "Comune", type: "select", selector: "#ind_comuni_id", tab: "Info" },
  { key: "location.zona", label: "Zona", type: "select", selector: "#ind_zone_id", tab: "Info" },
  { key: "location.indirizzoReale", label: "Indirizzo reale", type: "text", selector: "#indirizzo", tab: "Info" },
  { key: "location.civico", label: "civico", type: "text", selector: "#civico", tab: "Info" },
  { key: "location.interno", label: "interno", type: "text", selector: "#civico_interno", tab: "Info" },
  { key: "location.indirizzoPortali", label: "Indirizzo per i portali", type: "text", selector: "#indirizzo_xml", tab: "Info" },
  { key: "energy.classeEnergetica", label: "classe energetica", type: "select", selector: "#info_inserite_55", tab: "Info" },
  {
    key: "energy.classificazioneEnergetica",
    label: "Classificazione Energetica",
    type: "radio",
    selector: null,
    radioName: "ape_version",
    tab: "Info",
  },
  { key: "energy.epglNren", label: "EPgl, nren", type: "number", selector: "#ipe", tab: "Info" },
  { key: "measurements.nRiferimento", label: "N. Riferimento", type: "text", selector: "#agency_code", tab: "Info" },
  { key: "measurements.prezzo", label: "Prezzo", type: "number", selector: "#price", tab: "Info" },
  { key: "measurements.prezzoPortali", label: "Prezzo per i portali", type: "number", selector: "#price_xml", tab: "Info" },
  { key: "measurements.metriQuadri", label: "Metri quadri", type: "number", selector: "#mq_hidden", tab: "Info" },
  { key: "measurements.metriQuadriPortali", label: "Metri quadri per i portali", type: "number", selector: "#mq", tab: "Info" },
  { key: "measurements.consegna", label: "Consegna", type: "text", selector: "input[name='consegna']", tab: "Info" },
  { key: "measurements.annoCostruzione", label: "Anno di costruzione", type: "number", selector: "input[name='age']", tab: "Info" },
  { key: "measurements.imposte", label: "Imposte", type: "select", selector: "select[name='imposte']", tab: "Info" },
  { key: "measurements.speseCondominiali", label: "Spese Condominiali", type: "number", selector: "#spese_condominiali", tab: "Info" },
  { key: "measurements.unitaAbitative", label: "Unità abitative", type: "number", selector: "input[name='unita_abitative']", tab: "Info" },
  { key: "description.finiture", label: "Finiture", type: "textarea", selector: "#finiture", tab: "Info" },
  { key: "description.titolo", label: "Titolo", type: "text", selector: "#seo_title_it", tab: "Info" },
  { key: "description.descrizione", label: "Descrizione", type: "textarea", selector: "#description_it", tab: "Info" },
];

/** PDF section 2 — Ambienti (dettagli tab). */
const AMBIENTI_MAPPINGS: CrmFieldMapping[] = [
  { key: "ambienti.soggiorno", label: "soggiorno", type: "checkbox", selector: "#info_inserite_4", tab: "Ambienti" },
  { key: "ambienti.soggConAngCott", label: "sogg. con ang.cott.", type: "checkbox", selector: "#info_inserite_22", tab: "Ambienti" },
  { key: "ambienti.cucina", label: "cucina", type: "checkbox", selector: "#info_inserite_3", tab: "Ambienti" },
  { key: "ambienti.mansarda", label: "mansarda", type: "checkbox", selector: "#info_inserite_11", tab: "Ambienti" },
  { key: "ambienti.taverna", label: "taverna", type: "checkbox", selector: "#info_inserite_12", tab: "Ambienti" },
  { key: "ambienti.soffitta", label: "soffitta", type: "checkbox", selector: "#info_inserite_44", tab: "Ambienti" },
  { key: "ambienti.cantina", label: "cantina", type: "checkbox", selector: "#info_inserite_8", tab: "Ambienti" },
  { key: "ambienti.lavanderia", label: "lavanderia", type: "checkbox", selector: "#info_inserite_26", tab: "Ambienti" },
  { key: "ambienti.giardino", label: "giardino", type: "checkbox", selector: "#info_inserite_17", tab: "Ambienti" },
  { key: "ambienti.giardinoCondominiale", label: "giardino condominiale", type: "checkbox", selector: "#info_inserite_43", tab: "Ambienti" },
  { key: "ambienti.porticato", label: "porticato", type: "checkbox", selector: "#info_inserite_67", tab: "Ambienti" },
  { key: "ambienti.soppalco", label: "soppalco", type: "checkbox", selector: "#info_inserite_68", tab: "Ambienti" },
  { key: "ambienti.sottotetto", label: "sottotetto", type: "checkbox", selector: "#info_inserite_69", tab: "Ambienti" },
  { key: "ambienti.camere", label: "camere", type: "select", selector: "#info_inserite_2", tab: "Ambienti" },
  { key: "ambienti.bagni", label: "bagni", type: "select", selector: "#info_inserite_1", tab: "Ambienti" },
  { key: "ambienti.terrazzi", label: "terrazzi", type: "radio", selector: "input[name='info_inserite_24']", radioName: "info_inserite_24", tab: "Ambienti" },
  { key: "ambienti.poggioliBalconi", label: "poggioli/balconi", type: "radio", selector: "input[name='info_inserite_25']", radioName: "info_inserite_25", tab: "Ambienti" },
  { key: "ambienti.ripostigli", label: "ripostigli", type: "radio", selector: "input[name='info_inserite_7']", radioName: "info_inserite_7", tab: "Ambienti" },
  { key: "ambienti.garage", label: "garage", type: "select", selector: "#info_inserite_5", tab: "Ambienti" },
  { key: "ambienti.garageDoppio", label: "garage doppio", type: "select", selector: "#info_inserite_19", tab: "Ambienti" },
  { key: "ambienti.postoAuto", label: "posto auto", type: "select", selector: "#info_inserite_20", tab: "Ambienti" },
  { key: "ambienti.numeroLocali", label: "numero locali", type: "select", selector: "#info_inserite_65", tab: "Ambienti" },
  { key: "ambienti.mqGiardino", label: "mq giardino", type: "number", selector: "#dati_inseriti_4", tab: "Ambienti" },
  { key: "ambienti.mqSuperficieLotto", label: "mq superficie lotto", type: "number", selector: "#dati_inseriti_19", tab: "Ambienti" },
];

/** PDF section 3 — Livelli. */
const LIVELLI_MAPPINGS: CrmFieldMapping[] = [
  { key: "livelli.pianoInterrato", label: "piano interrato", type: "checkbox", selector: "#info_inserite_27", tab: "Livelli" },
  { key: "livelli.pianoSemiInterrato", label: "piano semi interrato", type: "checkbox", selector: "#info_inserite_63", tab: "Livelli" },
  { key: "livelli.pianoTerra", label: "piano terra", type: "checkbox", selector: "#info_inserite_28", tab: "Livelli" },
  { key: "livelli.pianoRialzato", label: "piano rialzato", type: "checkbox", selector: "#info_inserite_64", tab: "Livelli" },
  { key: "livelli.primoPiano", label: "primo piano", type: "checkbox", selector: "#info_inserite_29", tab: "Livelli" },
  { key: "livelli.pianoIntermedio", label: "piano intermedio", type: "checkbox", selector: "#info_inserite_30", tab: "Livelli" },
  { key: "livelli.ultimoPiano", label: "ultimo piano", type: "checkbox", selector: "#info_inserite_31", tab: "Livelli" },
  { key: "livelli.pianoNumero", label: "piano numero", type: "select", selector: "#info_inserite_33", tab: "Livelli" },
  { key: "livelli.totalePianiEdificio", label: "totale piani edificio", type: "select", selector: "#info_inserite_32", tab: "Livelli" },
  { key: "livelli.totalePianiUnita", label: "totale piani unità", type: "number", selector: "#dati_inseriti_29", tab: "Livelli" },
];

/** PDF section 4 — Comfort. */
const COMFORT_MAPPINGS: CrmFieldMapping[] = [
  { key: "comfort.arredo", label: "arredo", type: "checkbox", selector: "#info_inserite_15", tab: "Comfort" },
  { key: "comfort.cucinaArredata", label: "cucina arredata", type: "checkbox", selector: "#info_inserite_86", tab: "Comfort" },
  { key: "comfort.forno", label: "forno", type: "checkbox", selector: "#info_inserite_80", tab: "Comfort" },
  { key: "comfort.frigorifero", label: "frigorifero", type: "checkbox", selector: "#info_inserite_73", tab: "Comfort" },
  { key: "comfort.lavastoviglie", label: "lavastoviglie", type: "checkbox", selector: "#info_inserite_75", tab: "Comfort" },
  { key: "comfort.lavatrice", label: "lavatrice", type: "checkbox", selector: "#info_inserite_74", tab: "Comfort" },
  { key: "comfort.televisione", label: "televisione", type: "checkbox", selector: "#info_inserite_79", tab: "Comfort" },
  { key: "comfort.vascaIdromassaggio", label: "vasca idromassaggio", type: "checkbox", selector: "#info_inserite_81", tab: "Comfort" },
  { key: "comfort.vasca", label: "vasca", type: "checkbox", selector: "#info_inserite_98", tab: "Comfort" },
  { key: "comfort.ariaCondizionata", label: "aria condizionata", type: "checkbox", selector: "#info_inserite_14", tab: "Comfort" },
  { key: "comfort.caldaiaCondensazione", label: "caldaia a condensazione", type: "checkbox", selector: "#info_inserite_82", tab: "Comfort" },
  { key: "comfort.camino", label: "camino", type: "checkbox", selector: "#info_inserite_46", tab: "Comfort" },
  { key: "comfort.contacalorie", label: "contacalorie", type: "checkbox", selector: "#info_inserite_91", tab: "Comfort" },
  { key: "comfort.predisposizioneAriaCondizionata", label: "predisposizione aria condizionata", type: "checkbox", selector: "#info_inserite_47", tab: "Comfort" },
  { key: "comfort.raffreddamentoPavimento", label: "raffreddamento a pavimento", type: "checkbox", selector: "#info_inserite_85", tab: "Comfort" },
  { key: "comfort.riscaldamentoPavimento", label: "riscald. a pavimento", type: "checkbox", selector: "#info_inserite_21", tab: "Comfort" },
  { key: "comfort.riscaldamentoAutonomo", label: "riscald. autonomo", type: "checkbox", selector: "#info_inserite_16", tab: "Comfort" },
  { key: "comfort.riscaldamentoCentralizzato", label: "riscald. centralizzato", type: "checkbox", selector: "#info_inserite_34", tab: "Comfort" },
  { key: "comfort.riscaldamentoSemiAutonomo", label: "riscald. semi-autonomo", type: "checkbox", selector: "#info_inserite_83", tab: "Comfort" },
  { key: "comfort.riscaldamentoTermopompa", label: "riscald. termopompa", type: "checkbox", selector: "#info_inserite_84", tab: "Comfort" },
  { key: "comfort.impiantoGeotermico", label: "impianto geotermico", type: "checkbox", selector: "#info_inserite_51", tab: "Comfort" },
  { key: "comfort.pannelliFotovoltaici", label: "pannelli fotovoltaici", type: "checkbox", selector: "#info_inserite_50", tab: "Comfort" },
  { key: "comfort.pannelliSolariTermici", label: "pannelli solari termici", type: "checkbox", selector: "#info_inserite_49", tab: "Comfort" },
  { key: "comfort.connettivita", label: "connettività", type: "select", selector: "#info_inserite_104", tab: "Comfort" },
  { key: "comfort.impiantoElettrico", label: "impianto elettrico", type: "select", selector: "#info_inserite_101", tab: "Comfort" },
  { key: "comfort.tendeDaSole", label: "tende da sole", type: "select", selector: "#info_inserite_100", tab: "Comfort" },
  { key: "comfort.accessoDisabili", label: "accesso disabili", type: "checkbox", selector: "#info_inserite_71", tab: "Comfort" },
  { key: "comfort.allarme", label: "allarme", type: "checkbox", selector: "#info_inserite_23", tab: "Comfort" },
  { key: "comfort.animaliAmmessi", label: "animali ammessi", type: "checkbox", selector: "#info_inserite_78", tab: "Comfort" },
  { key: "comfort.areaFitness", label: "area fitness", type: "checkbox", selector: "#info_inserite_72", tab: "Comfort" },
  { key: "comfort.ascensore", label: "ascensore", type: "checkbox", selector: "#info_inserite_13", tab: "Comfort" },
  { key: "comfort.cannaFumaria", label: "canna fumaria", type: "checkbox", selector: "#info_inserite_103", tab: "Comfort" },
  { key: "comfort.cassaforte", label: "cassaforte", type: "checkbox", selector: "#info_inserite_77", tab: "Comfort" },
  { key: "comfort.domotica", label: "domotica", type: "checkbox", selector: "#info_inserite_88", tab: "Comfort" },
  { key: "comfort.ingressoIndip", label: "ingresso indip.", type: "checkbox", selector: "#info_inserite_18", tab: "Comfort" },
  { key: "comfort.numeroAccessiCarrai", label: "numero accessi carrai", type: "radio", selector: "input[name='info_inserite_95']", radioName: "info_inserite_95", tab: "Comfort" },
  { key: "comfort.numeroPortoni", label: "numero portoni", type: "radio", selector: "input[name='info_inserite_94']", radioName: "info_inserite_94", tab: "Comfort" },
  { key: "comfort.piscina", label: "piscina", type: "checkbox", selector: "#info_inserite_66", tab: "Comfort" },
  { key: "comfort.portaBlindata", label: "porta blindata", type: "checkbox", selector: "#info_inserite_90", tab: "Comfort" },
  { key: "comfort.portineria", label: "portineria", type: "checkbox", selector: "#info_inserite_87", tab: "Comfort" },
  { key: "comfort.postoSpiaggia", label: "posto spiaggia", type: "checkbox", selector: "#info_inserite_76", tab: "Comfort" },
  { key: "comfort.predisposizioneAllarme", label: "predisposizione allarme", type: "checkbox", selector: "#info_inserite_48", tab: "Comfort" },
  { key: "comfort.tapparelleMotorizzate", label: "tapparelle motorizzate", type: "checkbox", selector: "#info_inserite_89", tab: "Comfort" },
  { key: "comfort.zanzariere", label: "zanzariere", type: "checkbox", selector: "#info_inserite_99", tab: "Comfort" },
];

/** PDF section 5 — Stato immobile. */
const STATO_MAPPINGS: CrmFieldMapping[] = [
  { key: "statoImmobile.nuovo", label: "nuovo", type: "checkbox", selector: "#info_inserite_41", tab: "Stato" },
  { key: "statoImmobile.grezzo", label: "grezzo", type: "checkbox", selector: "#info_inserite_45", tab: "Stato" },
  { key: "statoImmobile.statoManutenzione", label: "stato manutenzione", type: "select", selector: "#info_inserite_57", tab: "Stato" },
];

/** PDF section 6 — Altro. */
const ALTRO_MAPPINGS: CrmFieldMapping[] = [
  { key: "altro.annuncioPrestigio", label: "annuncio di prestigio", type: "checkbox", selector: "#info_inserite_42", tab: "Altro" },
  { key: "altro.panorama", label: "panorama", type: "select", selector: "#info_inserite_62", tab: "Altro" },
  { key: "altro.chiaviInAgenzia", label: "chiavi in agenzia", type: "checkbox", selector: "#info_inserite_70", tab: "Altro" },
  { key: "altro.immobileGarantito", label: "immobile garantito", type: "checkbox", selector: "#flag_garantito", tab: "Altro" },
  { key: "altro.cartello", label: "cartello", type: "select", selector: "#info_inserite_96", tab: "Altro" },
  { key: "altro.distanzaMareLago", label: "distanza mare / lago", type: "number", selector: "#dati_inseriti_8", tab: "Altro" },
  { key: "altro.numeroChiavi", label: "numero chiavi", type: "text", selector: "#dati_inseriti_17", tab: "Altro" },
  {
    key: "altro.riservatoResidentiTrentino",
    label: "Riservato residenti Trentino-Alto Adige",
    type: "checkbox",
    selector: "#flag_riservato_residenti_trentino",
    tab: "Altro",
  },
];

export const GESTIONALE_FIELD_MAPPINGS: CrmFieldMapping[] = [
  ...INFO_MAPPINGS,
  ...AMBIENTI_MAPPINGS,
  ...LIVELLI_MAPPINGS,
  ...COMFORT_MAPPINGS,
  ...STATO_MAPPINGS,
  ...ALTRO_MAPPINGS,
];

export const LOCATION_CASCADE_KEYS = [
  "location.nazione",
  "location.provincia",
  "location.comune",
  "location.zona",
] as const;

/** PDF Esposizione (fields 30) — filled via checkboxes on Info tab only. */
export const ESPOSIZIONE_CHECKBOXES: { key: string; selector: string }[] = [
  { key: "description.esposizione.nord", selector: "#nord" },
  { key: "description.esposizione.est", selector: "#est" },
  { key: "description.esposizione.sud", selector: "#sud" },
  { key: "description.esposizione.ovest", selector: "#ovest" },
  { key: "description.esposizione.noNord", selector: "#no_nord" },
];

export function getMappedFieldCount(): { mapped: number; total: number } {
  const total = GESTIONALE_FIELD_MAPPINGS.length;
  const mapped = GESTIONALE_FIELD_MAPPINGS.filter((f) => f.selector && !f.selector.startsWith("TODO")).length;
  return { mapped, total };
}