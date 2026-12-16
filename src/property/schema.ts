import { z } from "zod";

import { PROPERTY_SCHEMA_VERSION } from "src/property/constants";

const tipoContrattoSchema = z.enum(["Vendita", "Affitto"]);
const classificazioneEnergeticaSchema = z.enum(["APE", "APE-2015"]);
const radioCountSchema = z.enum(["0", "1", "2", "3", "più di 3"]);
const ripostigliCountSchema = z.enum(["0", "1", "2", "più di 2"]);

const optionalString = z.string().optional().or(z.literal(""));
const optionalNumber = z.number().finite().optional();
const optionalBool = z.boolean().optional();

const contractSchema = z.object({
  tipoIncarico: optionalString,
  tipoContratto: tipoContrattoSchema.optional(),
  asta: optionalBool,
  cantiereResidenza: optionalString,
  dettaglioContratto: optionalString,
  statoAlRogito: optionalString,
  destinazioneUso: optionalString,
  tipologia: optionalString,
  tipologiaDettagliata: optionalString,
  immobileAReddito: optionalBool,
});

const locationSchema = z.object({
  nazione: optionalString,
  provincia: optionalString,
  comune: optionalString,
  zona: optionalString,
  indirizzoReale: optionalString,
  civico: optionalString,
  interno: optionalString,
  indirizzoPortali: optionalString,
});

const measurementsSchema = z.object({
  nRiferimento: optionalString,
  prezzo: optionalNumber,
  prezzoPortali: optionalNumber,
  metriQuadri: optionalNumber,
  metriQuadriPortali: optionalNumber,
  annoCostruzione: optionalNumber,
  speseCondominiali: optionalNumber,
  unitaAbitative: optionalNumber,
  consegna: optionalString,
  imposte: optionalString,
});

const descriptionSchema = z.object({
  esposizione: z
    .object({
      nord: optionalBool,
      est: optionalBool,
      sud: optionalBool,
      ovest: optionalBool,
      noNord: optionalBool,
    })
    .optional(),
  finiture: optionalString,
  titolo: z.string().max(85).optional().or(z.literal("")),
  descrizione: optionalString,
  descrizioneRidotta: optionalString,
  noteNascoste: optionalString,
  noteNascosteGruppo: optionalString,
});

const energySchema = z.object({
  classeEnergetica: optionalString,
  classificazioneEnergetica: classificazioneEnergeticaSchema.optional(),
  epglNren: optionalNumber,
  epglRen: optionalNumber,
  prestazioneInverno: optionalString,
  prestazioneEstate: optionalString,
  edificioEnergiaQuasiZero: optionalBool,
});

const publicationSchema = z.object({
  vacanza: optionalBool,
  mare: optionalBool,
  montagna: optionalBool,
  lago: optionalBool,
  terme: optionalBool,
  collina: optionalBool,
  campagna: optionalBool,
  visibilitaImmobiliare: optionalString,
  visibilitaZonaCasa: optionalString,
});

const ambientiSchema = z.object({
  soggiorno: optionalBool,
  soggConAngCott: optionalBool,
  cucina: optionalBool,
  mansarda: optionalBool,
  taverna: optionalBool,
  soffitta: optionalBool,
  cantina: optionalBool,
  lavanderia: optionalBool,
  giardino: optionalBool,
  giardinoCondominiale: optionalBool,
  porticato: optionalBool,
  soppalco: optionalBool,
  sottotetto: optionalBool,
  camere: optionalNumber,
  bagni: optionalNumber,
  garage: optionalNumber,
  garageDoppio: optionalNumber,
  postoAuto: optionalNumber,
  numeroLocali: optionalNumber,
  terrazzi: radioCountSchema.optional(),
  poggioliBalconi: radioCountSchema.optional(),
  ripostigli: ripostigliCountSchema.optional(),
  mqGiardino: optionalNumber,
  mqSuperficieLotto: optionalNumber,
});

const livelliSchema = z.object({
  pianoInterrato: optionalBool,
  pianoSemiInterrato: optionalBool,
  pianoTerra: optionalBool,
  pianoRialzato: optionalBool,
  primoPiano: optionalBool,
  pianoIntermedio: optionalBool,
  ultimoPiano: optionalBool,
  pianoNumero: optionalNumber,
  totalePianiEdificio: optionalNumber,
  totalePianiUnita: optionalNumber,
});

const comfortSchema = z.object({
  arredo: optionalBool,
  cucinaArredata: optionalBool,
  forno: optionalBool,
  frigorifero: optionalBool,
  lavastoviglie: optionalBool,
  lavatrice: optionalBool,
  televisione: optionalBool,
  vascaIdromassaggio: optionalBool,
  vasca: optionalBool,
  ariaCondizionata: optionalBool,
  caldaiaCondensazione: optionalBool,
  camino: optionalBool,
  contacalorie: optionalBool,
  predisposizioneAriaCondizionata: optionalBool,
  raffreddamentoPavimento: optionalBool,
  riscaldamentoPavimento: optionalBool,
  riscaldamentoAutonomo: optionalBool,
  riscaldamentoCentralizzato: optionalBool,
  riscaldamentoSemiAutonomo: optionalBool,
  riscaldamentoTermopompa: optionalBool,
  impiantoGeotermico: optionalBool,
  pannelliFotovoltaici: optionalBool,
  pannelliSolariTermici: optionalBool,
  connettivita: optionalString,
  impiantoElettrico: optionalString,
  tendeDaSole: optionalString,
  accessoDisabili: optionalBool,
  allarme: optionalBool,
  animaliAmmessi: optionalBool,
  areaFitness: optionalBool,
  ascensore: optionalBool,
  cannaFumaria: optionalBool,
  cassaforte: optionalBool,
  domotica: optionalBool,
  ingressoIndip: optionalBool,
  piscina: optionalBool,
  portaBlindata: optionalBool,
  portineria: optionalBool,
  postoSpiaggia: optionalBool,
  predisposizioneAllarme: optionalBool,
  tapparelleMotorizzate: optionalBool,
  zanzariere: optionalBool,
  numeroAccessiCarrai: radioCountSchema.optional(),
  numeroPortoni: radioCountSchema.optional(),
});

const statoImmobileSchema = z.object({
  nuovo: optionalBool,
  grezzo: optionalBool,
  statoManutenzione: optionalString,
});

const altroSchema = z.object({
  annuncioPrestigio: optionalBool,
  chiaviInAgenzia: optionalBool,
  immobileGarantito: optionalBool,
  riservatoResidentiTrentino: optionalBool,
  panorama: optionalString,
  cartello: optionalString,
  distanzaMareLago: optionalNumber,
  numeroChiavi: optionalNumber,
});

/** Full property record persisted in Chrome storage. */
export const propertyRecordSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  label: optionalString,
  sourceUrl: optionalString,
  agenteAbbinato: optionalString,
  proprietariInquilini: optionalString,
  contract: contractSchema.default({}),
  location: locationSchema.default({}),
  measurements: measurementsSchema.default({}),
  description: descriptionSchema.default({}),
  energy: energySchema.default({}),
  publication: publicationSchema.default({}),
  ambienti: ambientiSchema.default({}),
  livelli: livelliSchema.default({}),
  comfort: comfortSchema.default({}),
  statoImmobile: statoImmobileSchema.default({}),
  altro: altroSchema.default({}),
  notaImportante: optionalString,
});

export type PropertyRecord = z.infer<typeof propertyRecordSchema>;

/** Lenient import row before normalization into PropertyRecord. */
export const propertyImportRowSchema = z.record(z.unknown());

export type PropertyImportRow = Record<string, unknown>;

export const propertiesExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  properties: z.array(propertyRecordSchema),
});

export function createEmptyPropertyRecord(): PropertyRecord {
  const now = new Date().toISOString();
  return propertyRecordSchema.parse({
    id: generatePropertyId(),
    schemaVersion: PROPERTY_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    contract: {},
    location: { nazione: "Italia" },
    measurements: {},
    description: { esposizione: {} },
    energy: {},
    publication: {},
    ambienti: {},
    livelli: {},
    comfort: {},
    statoImmobile: {},
    altro: {},
  });
}

export function generatePropertyId(): string {
  return `prop_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

/** Merge partial/stale storage rows with defaults so UI and PDF export never crash. */
export function normalizePropertyRecord(input: unknown): PropertyRecord | null {
  if (!input || typeof input !== "object") {
    return null;
  }
  const raw = input as Partial<PropertyRecord>;
  if (!raw.id || typeof raw.id !== "string") {
    return null;
  }
  const empty = createEmptyPropertyRecord();
  const merged = {
    ...empty,
    ...raw,
    schemaVersion: PROPERTY_SCHEMA_VERSION,
    contract: { ...empty.contract, ...raw.contract },
    location: { ...empty.location, ...raw.location },
    measurements: { ...empty.measurements, ...raw.measurements },
    description: {
      ...empty.description,
      ...raw.description,
      esposizione: { ...empty.description.esposizione, ...raw.description?.esposizione },
    },
    energy: { ...empty.energy, ...raw.energy },
    publication: { ...empty.publication, ...raw.publication },
    ambienti: { ...empty.ambienti, ...raw.ambienti },
    livelli: { ...empty.livelli, ...raw.livelli },
    comfort: { ...empty.comfort, ...raw.comfort },
    statoImmobile: { ...empty.statoImmobile, ...raw.statoImmobile },
    altro: { ...empty.altro, ...raw.altro },
  };
  const parsed = propertyRecordSchema.safeParse(merged);
  return parsed.success ? parsed.data : null;
}

export function getPropertyDisplayName(record: PropertyRecord | undefined | null): string {
  if (!record) {
    return "Unknown property";
  }
  if (record.label && record.label.trim()) {
    return record.label.trim();
  }
  const ref = record.measurements?.nRiferimento;
  const comune = record.location?.comune;
  const parts = [ref, comune].filter((p) => p && String(p).trim());
  if (parts.length > 0) {
    return parts.join(" · ");
  }
  if (record.id) {
    return record.id.slice(0, 8);
  }
  return "Unknown property";
}

/** Validate titolo length and basic numeric fields. Returns human-readable errors. */
export function validatePropertyForSave(record: PropertyRecord): string[] {
  const errors: string[] = [];
  const parsed = propertyRecordSchema.safeParse(record);
  if (!parsed.success) {
    parsed.error.issues.forEach((issue) => {
      errors.push(`${issue.path.join(".")}: ${issue.message}`);
    });
  }
  return errors;
}