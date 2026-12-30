import { describe, expect, it } from "vitest";
import { checkWebsite, validateEnquiry } from "./website-checks";

const good = {
  name: "Asha Rao",
  email: "asha@shop.in",
  phone: "+91 98765 43210",
  company: "",
  service: "Instagram Marketing",
  message: "Please call me about Reels.",
  website: "",
};
const empty = {
  phone: "",
  whatsapp: "",
  instagramUrl: "",
  youtubeUrl: "",
  facebookUrl: "",
  refundUrl: "",
  appUrl: "",
  heroImageUrl: "",
  aboutImageUrl: "",
};

describe("website contact form", () => {
  it("accepts a filled form; company is optional", () => {
    expect(validateEnquiry(good)).toEqual({});
  });
  it("names every wrong field", () => {
    expect(
      Object.keys(
        validateEnquiry({
          ...good,
          name: "A",
          email: "x@y",
          phone: "123",
          service: "",
          message: "hi",
        }),
      ).sort(),
    ).toEqual(["email", "message", "name", "phone", "service"]);
  });
});

describe("website settings", () => {
  it("empty boxes are allowed", () => {
    expect(checkWebsite(empty)).toEqual({});
  });
  it("links must start with https and phones look like phones", () => {
    expect(
      checkWebsite({
        ...empty,
        instagramUrl: "instagram.com/x",
        facebookUrl: "http://fb.com/x",
        phone: "12ab",
      }),
    ).toEqual({
      instagramUrl: expect.any(String),
      facebookUrl: expect.any(String),
      phone: expect.any(String),
    });
    expect(
      checkWebsite({
        ...empty,
        youtubeUrl: "https://youtube.com/@goviral",
        whatsapp: "+91 98765 43210",
      }),
    ).toEqual({});
  });
});
