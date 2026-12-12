import { describe, expect, it } from "vitest";
import { parseDraft, toDraft } from "./package-form-dialog";

const draft = { ...toDraft(null), name: " Growth ", price: "1,499.50", features: "5 campaigns\n\n  Daily report  " };

describe("parseDraft", () => {
  it("builds the request body in paise with trimmed features", () => {
    expect(parseDraft(draft)).toEqual({
      body: {
        name: "Growth",
        tagline: null,
        pricePaise: 149950,
        durationDays: 30,
        features: ["5 campaigns", "Daily report"],
        badge: null,
        theme: "VIOLET",
        sortOrder: 0,
        isActive: true,
      },
    });
  });

  it("accepts a free package", () => {
    expect(parseDraft({ ...draft, price: "0" })).toMatchObject({ body: { pricePaise: 0 } });
  });

  it("reports each bad field", () => {
    const r = parseDraft({ ...draft, name: "", price: "", days: "0", features: " \n ", sortOrder: "" });
    expect("errors" in r && Object.keys(r.errors).sort()).toEqual(["days", "features", "name", "price", "sortOrder"]);
  });
});
