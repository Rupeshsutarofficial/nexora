/**
 * Run: npx ts-node -r tsconfig-paths/register src/extraction/immobiliare-next-data.spec.ts
 */
import { extractFromImmobiliareNextData } from "src/extraction/immobiliare-next-data";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

const sampleNext = {
  props: {
    pageProps: {
      detailData: {
        realEstate: {
          id: 133901719,
          title: "Trilocale via Martiri della Libertà 32, Garda",
          contract: "sale",
          typology: { name: "Appartamento" },
          properties: [
            {
              price: 645000,
              surfaceValue: 110,
              rooms: 3,
              bedRoomsNumber: 2,
              bathrooms: 2,
              floor: { name: "Terra" },
              description: "In zona centralissima a Garda.",
              location: {
                city: "Garda",
                province: "Verona",
                macrozone: "Centro",
              },
              energy: { class: { name: "E" }, heatingType: "Autonomo, a radiatori" },
              reference: { code: "61291034" },
              typologyValue: "Trilocale | Intera proprietà",
              kitchenStatus: "Cucina abitabile",
              garage: "1 in box privato/box in garage",
              buildingYear: 2002,
              costs: { condominiumExpenses: "€ 200/mese" },
              ga4features: ["arredato", "giardino privato"],
              ga4Heating: "Autonomo",
              features: [{ name: "Box/Garage" }],
            },
          ],
        },
      },
    },
  },
};

const fakeDoc = {
  getElementById(id: string) {
    if (id === "__NEXT_DATA__") {
      return { textContent: JSON.stringify(sampleNext) };
    }
    return null;
  },
  querySelector() {
    return null;
  },
} as unknown as Document;

const data = extractFromImmobiliareNextData(fakeDoc);
assert(data?.price === 645000, "price");
assert(data?.sqm === 110, "sqm");
assert(data?.rooms === 3, "rooms");
assert(data?.bathrooms === 2, "bathrooms");
assert(data?.municipality === "Garda", "comune");
assert(data?.province === "Verona", "provincia");
assert(data?.zone === "Centro", "zona");
assert(data?.contractType === "Vendita", "contract");
assert(data?.hasGarage === true, "garage");
assert(data?.propertyType === "Appartamento", "tipologia");
assert(data?.propertyTypeDetail === "Trilocale | Intera proprietà", "tipologia detail");
assert(data?.reference === "61291034", "reference");
assert(data?.heating?.includes("radiatori") === true, "heating");
assert(data?.condoFees === 200, "condo fees");
assert(data?.buildingYear === 2002, "anno");
assert(data?.furnished === true, "arredato");
assert(data?.kitchenStatus === "Cucina abitabile", "cucina");
assert(data?.energyClass === "E", "energy");

// eslint-disable-next-line no-console
console.log("immobiliare-next-data.spec: OK");