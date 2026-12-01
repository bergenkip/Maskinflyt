import { describe, expect, it } from "vitest";
import { stripPrivateQuery } from "./site-analytics";

describe("stripPrivateQuery", () => {
  it("keeps utm parameters and drops everything else", () => {
    const event = stripPrivateQuery({
      type: "pageview",
      url: "https://maskingo.no/auth/confirm?token_hash=secret&utm_source=epost&utm_campaign=dec#x",
    });
    expect(event.url).toBe("https://maskingo.no/auth/confirm?utm_source=epost&utm_campaign=dec");
  });

  it("leaves a plain path unchanged", () => {
    expect(stripPrivateQuery({ type: "pageview", url: "https://maskingo.no/priser" }).url).toBe(
      "https://maskingo.no/priser",
    );
  });
});
