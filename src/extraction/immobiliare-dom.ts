import { ExtractedListing } from "src/extraction/types";

function parseLabelValueRows(doc: Document, rootSelectors: string[]): Partial<ExtractedListing> {
  const out: Partial<ExtractedListing> = {};
  const roots: Element[] = [];
  rootSelectors.forEach((sel) => {
    doc.querySelectorAll(sel).forEach((el) => roots.push(el));
  });

  const setIf = (key: keyof ExtractedListing, val: string | number | undefined) => {
    if (val !== undefined && val !== "" && out[key] === undefined) {
      (out as Record<string, unknown>)[key] = val;
    }
  };

  roots.forEach((root) => {
    root.querySelectorAll("dl").forEach((dl) => {
      dl.querySelectorAll("dt").forEach((dt) => {
        const label = (dt.textContent || "").trim().toLowerCase();
        const dd = dt.nextElementSibling;
        const value = (dd?.textContent || "").trim();
        if (!label || !value) {
          return;
        }
        if (label.includes("superficie")) {
          const mq = value.match(/(\d+)/);
          if (mq) {
            setIf("sqm", Number(mq[1]));
          }
        }
        if (label.includes("locali")) {
          const n = value.match(/^(\d+)/);
          if (n) {
            setIf("rooms", Number(n[1]));
          }
        }
        if (label.includes("camere")) {
          const n = value.match(/^(\d+)/);
          if (n) {
            setIf("bedrooms", Number(n[1]));
          }
        }
        if (label.includes("bagn")) {
          const n = value.match(/^(\d+)/);
          if (n) {
            setIf("bathrooms", Number(n[1]));
          }
        }
        if (label.includes("piano")) {
          setIf("floor", value);
        }
        if (label.includes("tipolog")) {
          setIf("propertyType", value);
        }
        if (label.includes("contratto")) {
          if (/affitt/i.test(value)) {
            setIf("contractType", "Affitto");
          } else if (/vendit/i.test(value)) {
            setIf("contractType", "Vendita");
          }
        }
        if (label.includes("classe energetica") || label.includes("efficienza energetica")) {
          const c = value.match(/\b([A-G]\+?)\b/i);
          if (c) {
            setIf("energyClass", c[1].toUpperCase());
          }
        }
        if (label.includes("riscaldamento")) {
          setIf("heating", value);
        }
        if (label.includes("condominio") || label.includes("spese")) {
          const fee = value.replace(/[^\d]/g, "");
          if (fee) {
            setIf("condoFees", Number(fee));
          }
        }
        if (label.includes("anno") && label.includes("costruz")) {
          const y = value.match(/\d{4}/);
          if (y) {
            setIf("buildingYear", Number(y[0]));
          }
        }
      });
    });
  });

  return out;
}

function mapDialogLabel(label: string, value: string): Partial<ExtractedListing> {
  const patch: Partial<ExtractedListing> = {};
  const v = value.trim();
  const no = /^no$/i.test(v);
  if (label.includes("tipolog")) {
    if (v.includes("|")) {
      patch.propertyTypeDetail = v;
    } else {
      patch.propertyType = v;
    }
  } else if (label.includes("contratto")) {
    if (/affitt/i.test(v)) {
      patch.contractType = "Affitto";
    } else if (/vendit/i.test(v)) {
      patch.contractType = "Vendita";
    }
  } else if (label.includes("stato") && !label.includes("rogito")) {
    patch.condition = v;
  } else if (label.includes("disponibilit") || label.includes("stato al rogito")) {
    patch.availability = v;
  } else if (label.includes("arredat")) {
    patch.furnished = !no;
  } else if (label === "piano" || label.includes("piano")) {
    patch.floor = v;
  } else if (label.includes("superficie")) {
    const mq = v.match(/(\d+)/);
    if (mq) {
      patch.sqm = Number(mq[1]);
    }
  } else if (label.includes("locali")) {
    const n = v.match(/^(\d+)/);
    if (n) {
      patch.rooms = Number(n[1]);
    }
  } else if (label.includes("camere")) {
    const n = v.match(/^(\d+)/);
    if (n) {
      patch.bedrooms = Number(n[1]);
    }
  } else if (label.includes("bagn")) {
    const n = v.match(/^(\d+)/);
    if (n) {
      patch.bathrooms = Number(n[1]);
    }
  } else if (label.includes("cucina")) {
    patch.kitchenStatus = v;
  } else if (label.includes("balcon")) {
    patch.hasBalcony = !no;
  } else if (label.includes("terrazz")) {
    patch.hasTerrace = !no;
  } else if (label.includes("giardino")) {
    patch.hasGarden = !no;
    if (!no && !/privato|comune/i.test(v)) {
      patch.zone = v;
    }
  } else if (label.includes("box") || label.includes("posti auto") || label.includes("garage")) {
    patch.garageLabel = v;
    patch.hasGarage = !no;
  } else if (label.includes("anno") && label.includes("costruz")) {
    const y = v.match(/\d{4}/);
    if (y) {
      patch.buildingYear = Number(y[0]);
    }
  } else if (label.includes("piani edificio")) {
    const n = v.match(/^(\d+)/);
    if (n) {
      patch.buildingFloors = Number(n[1]);
    }
  } else if (label.includes("ascensore")) {
    patch.elevator = !no;
  } else if (label.includes("riscaldamento")) {
    patch.heating = v;
  } else if (label.includes("climatizz")) {
    patch.airConditioning = v;
  } else if (label.includes("classe energetica") || label.includes("efficienza energetica")) {
    const c = v.match(/\b([A-G]\+?)\b/i);
    if (c) {
      patch.energyClass = c[1].toUpperCase();
    }
  } else if (label.includes("spese") || label.includes("condominio")) {
    const fee = v.replace(/[^\d]/g, "");
    if (fee) {
      patch.condoFees = Number(fee);
    }
  } else if (label === "zona" || label.includes("quartiere")) {
    patch.zone = v;
  }
  return patch;
}

function extractDialogSections(doc: Document): Partial<ExtractedListing> {
  const merged: Partial<ExtractedListing> = {};
  const mergePatch = (patch: Partial<ExtractedListing>) => {
    (Object.keys(patch) as (keyof ExtractedListing)[]).forEach((key) => {
      const val = patch[key];
      if (val !== undefined && val !== "" && merged[key] === undefined) {
        (merged as Record<string, unknown>)[key] = val;
      }
    });
  };
  doc.querySelectorAll('[class*="DialogSection_feature"]').forEach((row) => {
    const title =
      row.querySelector('[class*="featureTitle"]')?.textContent?.trim().toLowerCase() ||
      row.querySelector("dt")?.textContent?.trim().toLowerCase();
    const desc =
      row.querySelector('[class*="description"]')?.textContent?.trim() ||
      row.querySelector("dd")?.textContent?.trim();
    if (!title || !desc) {
      return;
    }
    mergePatch(mapDialogLabel(title, desc));
  });
  return merged;
}

function zoneFromDescription(text?: string): string | undefined {
  if (!text) {
    return undefined;
  }
  const m = text.match(/\b(?:in\s+)?zona\s+([a-zàèéìòù0-9\s'-]{3,40})/i);
  if (!m) {
    return undefined;
  }
  const zone = m[1].replace(/\s+/g, " ").trim();
  const stop = zone.match(/^(.+?)(?:\s*,|\.|$)/);
  return (stop ? stop[1] : zone).trim() || undefined;
}

export function extractImmobiliareDom(doc: Document): Partial<ExtractedListing> {
  const fromGrid = parseLabelValueRows(doc, [
    '[data-cy="ad-features"]',
    '[data-cy="ad-main-features"]',
    "section#caratteristiche",
    ".in-features",
    ".in-mainFeatures",
  ]);

  const features: Partial<ExtractedListing> = {};
  doc.querySelectorAll('[data-cy="ad-features"] li, .in-mainFeatures li, .in-features li').forEach((li) => {
    const t = (li.textContent || "").toLowerCase();
    if (t.includes("garage") || t.includes("box")) {
      features.hasGarage = true;
    }
    if (t.includes("posto auto") || t.includes("parcheggio")) {
      features.hasParking = true;
    }
    if (t.includes("balcon")) {
      features.hasBalcony = true;
    }
    if (t.includes("terrazz")) {
      features.hasTerrace = true;
    }
    if (t.includes("giardino")) {
      features.hasGarden = true;
    }
    const mq = t.match(/(\d+)\s*m²|(\d+)\s*mq/);
    if (mq && !features.sqm) {
      features.sqm = Number(mq[1] || mq[2]);
    }
    const camere = t.match(/(\d+)\s*camere/);
    if (camere) {
      features.bedrooms = Number(camere[1]);
    }
    const bagni = t.match(/(\d+)\s*bagn/);
    if (bagni) {
      features.bathrooms = Number(bagni[1]);
    }
    const locali = t.match(/(\d+)\s*locali/);
    if (locali) {
      features.rooms = Number(locali[1]);
    }
    const classe = t.match(/classe\s+energetic[a]?\s*([a-g]\+?)/i);
    if (classe) {
      features.energyClass = classe[1].toUpperCase();
    }
  });

  const title =
    doc.querySelector("h1")?.textContent?.trim() ||
    doc.querySelector('[data-cy="ad-title"]')?.textContent?.trim();
  const description =
    doc.querySelector('[data-cy="ad-description"]')?.textContent?.trim() ||
    doc.querySelector('[data-cy="descriptionText"]')?.textContent?.trim();

  let price: number | undefined;
  const priceText =
    doc.querySelector('[data-cy="ad-price"]')?.textContent?.trim() ||
    doc.querySelector('[class*="price"]')?.textContent?.trim();
  if (priceText) {
    const digits = priceText.replace(/[^\d]/g, "");
    const n = Number(digits);
    if (n > 0) {
      price = n;
    }
  }

  const locationText = doc.querySelector('[data-cy="ad-location"]')?.textContent?.trim();
  let municipality: string | undefined;
  let province: string | undefined;
  if (locationText) {
    const parts = locationText.split(",").map((p) => p.trim());
    if (parts.length >= 1) {
      municipality = parts[0];
    }
    const prov = locationText.match(/\(([^)]+)\)/);
    if (prov) {
      province = prov[1];
    } else if (parts.length >= 2) {
      province = parts[parts.length - 1];
    }
  }

  const fromDialog = extractDialogSections(doc);
  const zoneGuess =
    fromDialog.zone ||
    zoneFromDescription(description) ||
    zoneFromDescription(title);

  return {
    title,
    description,
    price,
    municipality,
    province,
    ...fromGrid,
    ...features,
    ...fromDialog,
    ...(zoneGuess ? { zone: zoneGuess } : {}),
  };
}