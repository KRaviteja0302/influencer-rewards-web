import { describe, expect, it } from "vitest";
import { parseDraft, toDraft } from "./package-form-dialog";

const draft = { ...toDraft(null), name: " Growth ", price: "1,499.50", maxLive: "5", features: "Fast review\n\n  Daily report  " };

describe("parseDraft", () => {
  it("builds the request body in paise with trimmed features", () => {
    expect(parseDraft(draft)).toEqual({
      body: {
        name: "Growth",
        tagline: null,
        pricePaise: 149950,
        durationDays: 30,
        maxLiveCampaigns: 5,
        features: ["Fast review", "Daily report"],
        badge: null,
        theme: "VIOLET",
        sortOrder: 0,
        isActive: true,
      },
    });
  });

  it("empty limit means unlimited, and no extra lines are needed", () => {
    expect(parseDraft({ ...draft, maxLive: " ", features: "" })).toMatchObject({ body: { maxLiveCampaigns: null, features: [] } });
  });

  it("accepts a free package", () => {
    expect(parseDraft({ ...draft, price: "0" })).toMatchObject({ body: { pricePaise: 0 } });
  });

  it("reports each bad field", () => {
    const r = parseDraft({ ...draft, name: "", price: "", days: "0", maxLive: "0", sortOrder: "" });
    expect("errors" in r && Object.keys(r.errors).sort()).toEqual(["days", "maxLive", "name", "price", "sortOrder"]);
  });
});
