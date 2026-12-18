import { describe, expect, it } from "vitest";
import { MAX_FEEDBACK_MESSAGE_LENGTH, validateFeedback } from "./feedback";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("validateFeedback", () => {
  it("accepts a suggestion with only a kind and a message", () => {
    const { fields, fieldErrors } = validateFeedback(form({ kind: "idea", message: "  Vis ukenummer\r\ni kalenderen " }));
    expect(fieldErrors).toEqual({});
    expect(fields).toEqual({
      feedback_kind: "idea",
      feedback_message: "Vis ukenummer\ni kalenderen",
      feedback_name: null,
      feedback_email: null,
    });
  });

  it("cleans the name and the e-mail", () => {
    const { fields } = validateFeedback(
      form({ kind: "problem", message: "Feil", name: "  Kari   Nordmann ", email: " Kari@Example.TEST " }),
    );
    expect(fields?.feedback_name).toBe("Kari Nordmann");
    expect(fields?.feedback_email).toBe("kari@example.test");
  });

  it("refuses an unknown kind, an empty or too long message, a long name and a broken e-mail", () => {
    expect(validateFeedback(form({ kind: "wish", message: "x" })).fieldErrors).toEqual({ kind: "kindInvalid" });
    expect(validateFeedback(form({ kind: "idea", message: "   " })).fieldErrors).toEqual({ message: "messageRequired" });
    expect(
      validateFeedback(form({ kind: "idea", message: "a".repeat(MAX_FEEDBACK_MESSAGE_LENGTH + 1) })).fieldErrors,
    ).toEqual({ message: "messageTooLong" });
    expect(validateFeedback(form({ kind: "idea", message: "x", name: "a".repeat(101) })).fieldErrors).toEqual({
      name: "nameTooLong",
    });
    const broken = validateFeedback(form({ kind: "idea", message: "x", email: "ikke-epost" }));
    expect(broken.fieldErrors).toEqual({ email: "emailInvalid" });
    expect(broken.fields).toBeUndefined();
    // What was typed comes back, so nothing has to be written again.
    expect(broken.values.message).toBe("x");
  });
});
