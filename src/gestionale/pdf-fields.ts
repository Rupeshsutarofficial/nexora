/**
 * Fields from GestionaleImmobiliare_Form_Fields_Reference.pdf only.
 * Exclude publication, agency-only fields, and extras not on the screenshots.
 */

export const PDF_CONTRACT_KEYS = [
  "tipoContratto",
  "cantiereResidenza",
  "dettaglioContratto",
  "statoAlRogito",
  "immobileAReddito",
  "destinazioneUso",
  "tipologia",
  "tipologiaDettagliata",
] as const;

export const PDF_LOCATION_KEYS = [
  "nazione",
  "provincia",
  "comune",
  "zona",
  "indirizzoReale",
  "civico",
  "interno",
  "indirizzoPortali",
] as const;

export const PDF_MEASUREMENTS_KEYS = [
  "nRiferimento",
  "prezzo",
  "prezzoPortali",
  "metriQuadri",
  "metriQuadriPortali",
  "consegna",
  "annoCostruzione",
  "imposte",
  "speseCondominiali",
  "unitaAbitative",
] as const;

export const PDF_ENERGY_KEYS = ["classeEnergetica", "classificazioneEnergetica", "epglNren"] as const;

export const PDF_DESCRIPTION_KEYS = ["finiture", "titolo", "descrizione"] as const;

export const PDF_ESPOSIZIONE_KEYS = ["nord", "est", "sud", "ovest", "noNord"] as const;

export const PDF_AMBIENTI_BOOL_KEYS = [
  "soggiorno",
  "soggConAngCott",
  "cucina",
  "mansarda",
  "taverna",
  "soffitta",
  "cantina",
  "lavanderia",
  "giardino",
  "giardinoCondominiale",
  "porticato",
  "soppalco",
  "sottotetto",
] as const;

export const PDF_AMBIENTI_NUMBER_KEYS = [
  "camere",
  "bagni",
  "terrazzi",
  "poggioliBalconi",
  "ripostigli",
  "garage",
  "garageDoppio",
  "postoAuto",
  "numeroLocali",
  "mqGiardino",
  "mqSuperficieLotto",
] as const;

export const PDF_LIVELLI_BOOL_KEYS = [
  "pianoInterrato",
  "pianoSemiInterrato",
  "pianoTerra",
  "pianoRialzato",
  "primoPiano",
  "pianoIntermedio",
  "ultimoPiano",
] as const;

export const PDF_LIVELLI_OTHER_KEYS = ["pianoNumero", "totalePianiEdificio", "totalePianiUnita"] as const;

export const PDF_COMFORT_BOOL_KEYS = [
  "arredo",
  "cucinaArredata",
  "forno",
  "frigorifero",
  "lavastoviglie",
  "lavatrice",
  "televisione",
  "vascaIdromassaggio",
  "vasca",
  "ariaCondizionata",
  "caldaiaCondensazione",
  "camino",
  "contacalorie",
  "predisposizioneAriaCondizionata",
  "raffreddamentoPavimento",
  "riscaldamentoPavimento",
  "riscaldamentoAutonomo",
  "riscaldamentoCentralizzato",
  "riscaldamentoSemiAutonomo",
  "riscaldamentoTermopompa",
  "impiantoGeotermico",
  "pannelliFotovoltaici",
  "pannelliSolariTermici",
  "accessoDisabili",
  "allarme",
  "animaliAmmessi",
  "areaFitness",
  "ascensore",
  "cannaFumaria",
  "cassaforte",
  "domotica",
  "ingressoIndip",
  "piscina",
  "portaBlindata",
  "portineria",
  "postoSpiaggia",
  "predisposizioneAllarme",
  "tapparelleMotorizzate",
  "zanzariere",
] as const;

export const PDF_COMFORT_DROPDOWN_KEYS = ["connettivita", "impiantoElettrico", "tendeDaSole"] as const;

export const PDF_COMFORT_NUMBER_KEYS = ["numeroAccessiCarrai", "numeroPortoni"] as const;

export const PDF_STATO_KEYS = ["nuovo", "grezzo", "statoManutenzione"] as const;

export const PDF_ALTRO_BOOL_KEYS = [
  "annuncioPrestigio",
  "chiaviInAgenzia",
  "immobileGarantito",
  "riservatoResidentiTrentino",
] as const;

export const PDF_ALTRO_OTHER_KEYS = ["panorama", "cartello", "distanzaMareLago", "numeroChiavi"] as const;

export function pickPdfPropertyPayload(record: import("src/property/schema").PropertyRecord): Record<string, unknown> {
  const pick = <T extends Record<string, unknown>, K extends keyof T>(
    obj: T | undefined,
    keys: readonly K[]
  ) => {
    const out: Partial<T> = {};
    if (!obj) {
      return out;
    }
    keys.forEach((k) => {
      const v = obj[k];
      if (v === undefined || v === null || v === "") {
        return;
      }
      if (v === false) {
        return;
      }
      if (typeof v === "number" && v === 0) {
        return;
      }
      out[k] = v;
    });
    return out;
  };

  const esposizione = record.description?.esposizione
    ? pick(record.description.esposizione, PDF_ESPOSIZIONE_KEYS)
    : {};
  const hasEsposizione = Object.keys(esposizione).length > 0;

  const payload: Record<string, unknown> = {};
  if (record.label?.trim()) {
    payload.label = record.label;
  }
  if (record.id) {
    payload.id = record.id;
  }

  const contract = pick(record.contract ?? undefined, PDF_CONTRACT_KEYS);
  if (Object.keys(contract).length) {
    payload.contract = contract;
  }
  const location = pick(record.location ?? undefined, PDF_LOCATION_KEYS);
  if (Object.keys(location).length) {
    payload.location = location;
  }
  const measurements = pick(record.measurements ?? undefined, PDF_MEASUREMENTS_KEYS);
  if (Object.keys(measurements).length) {
    payload.measurements = measurements;
  }
  const energy = pick(record.energy ?? undefined, PDF_ENERGY_KEYS);
  if (Object.keys(energy).length) {
    payload.energy = energy;
  }

  const description: Record<string, unknown> = pick(record.description ?? undefined, PDF_DESCRIPTION_KEYS);
  if (hasEsposizione) {
    description.esposizione = esposizione;
  }
  if (Object.keys(description).length) {
    payload.description = description;
  }

  const ambienti = {
    ...pick(record.ambienti ?? undefined, PDF_AMBIENTI_BOOL_KEYS),
    ...pick(record.ambienti ?? undefined, PDF_AMBIENTI_NUMBER_KEYS),
  };
  if (Object.keys(ambienti).length) {
    payload.ambienti = ambienti;
  }

  const livelli = {
    ...pick(record.livelli ?? undefined, PDF_LIVELLI_BOOL_KEYS),
    ...pick(record.livelli ?? undefined, PDF_LIVELLI_OTHER_KEYS),
  };
  if (Object.keys(livelli).length) {
    payload.livelli = livelli;
  }

  const comfort = {
    ...pick(record.comfort ?? undefined, PDF_COMFORT_BOOL_KEYS),
    ...pick(record.comfort ?? undefined, PDF_COMFORT_DROPDOWN_KEYS),
    ...pick(record.comfort ?? undefined, PDF_COMFORT_NUMBER_KEYS),
  };
  if (Object.keys(comfort).length) {
    payload.comfort = comfort;
  }

  const statoImmobile = pick(record.statoImmobile ?? undefined, PDF_STATO_KEYS);
  if (Object.keys(statoImmobile).length) {
    payload.statoImmobile = statoImmobile;
  }

  const altro = {
    ...pick(record.altro ?? undefined, PDF_ALTRO_BOOL_KEYS),
    ...pick(record.altro ?? undefined, PDF_ALTRO_OTHER_KEYS),
  };
  if (Object.keys(altro).length) {
    payload.altro = altro;
  }

  return payload;
}