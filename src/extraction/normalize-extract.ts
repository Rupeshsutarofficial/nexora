import { ExtractedListing } from "src/extraction/types";

/** Map extracted listing → property JSON import shape (PDF fields only; no invented data). */
export function listingToImportPayload(listing: ExtractedListing): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    label: listing.title?.slice(0, 80) || listing.sourceSite,
    sourceUrl: listing.sourceUrl,
  };

  const contract: Record<string, unknown> = {};
  if (listing.contractType) {
    contract.tipoContratto = listing.contractType;
  }
  if (listing.propertyType) {
    contract.tipologia = listing.propertyType;
  }
  if (listing.propertyTypeDetail) {
    contract.tipologiaDettagliata = listing.propertyTypeDetail;
    const detailSegment = listing.propertyTypeDetail
      .split("|")
      .map((s) => s.trim())
      .find((s) =>
        /^(intera proprietà|nuda proprietà|usufrutto|multiproprietà|parziale proprietà|diritto di superficie|rent to buy|affitto con riscatto|transitorio|concordato|libero|studenti)$/i.test(
          s
        )
      );
    if (detailSegment) {
      contract.dettaglioContratto = detailSegment;
    }
  } else if (listing.propertyType && !contract.tipologiaDettagliata) {
    contract.tipologiaDettagliata = listing.propertyType;
  }
  if (listing.availability) {
    contract.statoAlRogito = listing.availability;
  }
  if (Object.keys(contract).length) {
    payload.contract = contract;
  }

  const location: Record<string, unknown> = { nazione: "Italia" };
  if (listing.province) {
    location.provincia = listing.province;
  }
  if (listing.municipality) {
    location.comune = listing.municipality;
  }
  if (listing.zone) {
    location.zona = listing.zone;
  }
  if (listing.address) {
    const addr = listing.address.trim();
    const civicMatch = addr.match(/^(.+?)[,\s]+(\d+\w*)$/);
    if (civicMatch) {
      location.indirizzoReale = civicMatch[1].trim();
      location.indirizzoPortali = civicMatch[1].trim();
      location.civico = civicMatch[2];
    } else {
      location.indirizzoReale = addr;
      location.indirizzoPortali = addr;
    }
  }
  payload.location = location;

  const measurements: Record<string, unknown> = {};
  if (listing.reference) {
    measurements.nRiferimento = listing.reference;
  }
  if (listing.price) {
    measurements.prezzo = listing.price;
    measurements.prezzoPortali = listing.price;
  }
  if (listing.sqm) {
    measurements.metriQuadri = listing.sqm;
    measurements.metriQuadriPortali = listing.sqm;
  }
  if (listing.buildingYear) {
    measurements.annoCostruzione = listing.buildingYear;
  }
  if (listing.condoFees) {
    measurements.speseCondominiali = listing.condoFees;
  }
  if (Object.keys(measurements).length) {
    payload.measurements = measurements;
  }

  const energy: Record<string, unknown> = {};
  if (listing.energyClass) {
    energy.classeEnergetica = listing.energyClass;
    energy.classificazioneEnergetica = listing.energyClass;
  }
  if (Object.keys(energy).length) {
    payload.energy = energy;
  }

  const description: Record<string, unknown> = {};
  if (listing.title) {
    description.titolo = listing.title.slice(0, 85);
  }
  if (listing.description) {
    description.descrizione = listing.description;
  }
  if (Object.keys(description).length) {
    payload.description = description;
  }

  const ambienti: Record<string, unknown> = {};
  if (listing.bedrooms) {
    ambienti.camere = listing.bedrooms;
  }
  if (listing.bathrooms) {
    ambienti.bagni = listing.bathrooms;
  }
  if (listing.rooms) {
    ambienti.numeroLocali = listing.rooms;
  }
  if (listing.garageLabel) {
    const garageCount = listing.garageLabel.match(/^(\d+)/);
    if (garageCount) {
      ambienti.garage = Number(garageCount[1]);
    } else if (listing.hasGarage) {
      ambienti.garage = 1;
    }
  } else if (listing.hasGarage) {
    ambienti.garage = 1;
  }
  if (listing.kitchenStatus) {
    if (/abitabil|angolo|vista|indipendente/i.test(listing.kitchenStatus)) {
      ambienti.cucina = true;
    }
  }
  if (listing.hasGarden) {
    ambienti.giardino = true;
  }
  if (listing.hasBalcony) {
    ambienti.poggioliBalconi = "1";
  }
  if (listing.hasTerrace) {
    ambienti.terrazzi = "1";
  }
  if (Object.keys(ambienti).length) {
    payload.ambienti = ambienti;
  }

  const comfort: Record<string, unknown> = {};
  const heating = listing.heating?.toLowerCase() || "";
  if (heating.includes("autonomo")) {
    comfort.riscaldamentoAutonomo = true;
  }
  if (heating.includes("centralizz")) {
    comfort.riscaldamentoCentralizzato = true;
  }
  if (heating.includes("pavimento") || heating.includes("radiant")) {
    comfort.riscaldamentoPavimento = true;
  }
  if (listing.furnished) {
    comfort.arredo = true;
  }
  const ac = listing.airConditioning?.toLowerCase() || "";
  if (ac && !ac.includes("assente") && ac !== "no") {
    if (ac.includes("predisposizione")) {
      comfort.predisposizioneAriaCondizionata = true;
    } else {
      comfort.ariaCondizionata = true;
    }
  }
  if (listing.elevator === true) {
    comfort.ascensore = true;
  }
  if (Object.keys(comfort).length) {
    payload.comfort = comfort;
  }

  const livelli: Record<string, unknown> = {};
  const floor = listing.floor?.toLowerCase() || "";
  if (floor.includes("terra") || floor === "t" || floor === "0") {
    livelli.pianoTerra = true;
  }
  if (floor.includes("rialz")) {
    livelli.pianoRialzato = true;
  }
  if (floor.includes("interr")) {
    livelli.pianoInterrato = true;
  }
  if (floor.includes("ultimo")) {
    livelli.ultimoPiano = true;
  }
  const floorNum = floor.match(/\d+/);
  if (floorNum) {
    livelli.pianoNumero = Number(floorNum[0]);
  }
  if (listing.buildingFloors) {
    livelli.totalePianiEdificio = listing.buildingFloors;
  }
  if (Object.keys(livelli).length) {
    payload.livelli = livelli;
  }

  if (listing.condition) {
    payload.statoImmobile = { statoManutenzione: listing.condition };
  }

  return payload;
}