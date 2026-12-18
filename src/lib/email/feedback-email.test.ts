import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { feedbackEmail } = await import("./feedback-email");

describe("feedback e-mail", () => {
  it("shows the suggestion, escapes it and lets the team reply to the sender", () => {
    const email = feedbackEmail(
      { kind: "idea", message: "Vis <b>uke</b>\r\nBcc: x@y.test", name: "Kari\nNordmann", email: "kari@nordmann.test", locale: "nb", signedIn: false },
      { testMode: false },
    );
    expect(email.subject).toBe("Idé: Vis <b>uke</b> Bcc: x@y.test");
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.replyTo).toBe("kari@nordmann.test");
    expect(email.html).toContain("Vis &lt;b&gt;uke&lt;/b&gt;");
    expect(email.html).not.toContain("<b>uke");
    expect(email.text).toContain("Navn: Kari Nordmann");
  });

  it("says when there is no e-mail to answer and marks test e-mails", () => {
    const email = feedbackEmail(
      { kind: "problem", message: "Feil", name: null, email: null, locale: "en", signedIn: true },
      { testMode: true },
    );
    expect(email.replyTo).toBeUndefined();
    expect(email.subject).toBe("TEST: Noe virker ikke: Feil");
    expect(email.text).toContain("Avsenderen har ikke oppgitt e-post.");
    expect(email.text).toContain("Innlogget: Ja");
  });
});
