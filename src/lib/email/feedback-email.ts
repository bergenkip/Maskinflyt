import "server-only";
import type { FeedbackKind } from "../feedback";
import { escapeHtml } from "./invoice-email";

// The e-mail that tells the MaskinGo team about a new suggestion from /forslag.
// Everything the sender wrote is data: escaped in the HTML and kept out of the
// headers except as plain text on one line.

export const FEEDBACK_FROM_ADDRESS = "forslag@maskingo.no";

export type FeedbackForEmail = {
  kind: FeedbackKind;
  message: string;
  name: string | null;
  email: string | null;
  locale: string;
  signedIn: boolean;
};

const kindNames: Record<FeedbackKind, string> = { idea: "Idé", problem: "Noe virker ikke", other: "Annet" };
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

export function feedbackEmail(feedback: FeedbackForEmail, options: { testMode: boolean }) {
  const facts: [string, string][] = [
    ["Type", kindNames[feedback.kind]],
    ["Navn", feedback.name ? oneLine(feedback.name) : "Ikke oppgitt"],
    ["E-post", feedback.email ?? "Ikke oppgitt"],
    ["Innlogget", feedback.signedIn ? "Ja" : "Nei"],
    ["Språk", feedback.locale],
  ];
  const test = options.testMode ? "TEST: Denne e-posten er sendt fra et testmiljø i MaskinGo." : null;
  const reply = feedback.email ? "Svarer du på denne e-posten, går svaret direkte til avsenderen." : "Avsenderen har ikke oppgitt e-post.";

  const text = [
    ...(test ? [test, ""] : []),
    "Nytt forslag til MaskinGo:",
    "",
    ...facts.map(([label, value]) => `${label}: ${value}`),
    "",
    "Forslag:",
    feedback.message,
    "",
    reply,
  ].join("\n");

  const row = ([label, value]: [string, string]) =>
    `<tr><td style="padding:4px 16px 4px 0;color:#5b6472;vertical-align:top">${escapeHtml(label)}</td><td style="padding:4px 0;font-weight:600">${escapeHtml(value)}</td></tr>`;
  const html = `<!doctype html>
<html lang="nb"><body style="margin:0;padding:24px;background:#f5f6f8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1b2430">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dfe3e8;border-radius:12px;padding:24px">
${test ? `<p style="margin:0 0 16px;padding:12px;border-radius:8px;background:#fff4d6;color:#6b4e00;font-weight:600">${escapeHtml(test)}</p>` : ""}
<p style="margin:0 0 16px">Nytt forslag til MaskinGo:</p>
<table role="presentation" style="border-collapse:collapse;margin:0 0 16px">${facts.map(row).join("")}</table>
<p style="margin:0 0 4px;color:#5b6472">Forslag</p>
<p style="margin:0 0 16px;white-space:pre-line">${escapeHtml(feedback.message)}</p>
<p style="margin:0">${escapeHtml(reply)}</p>
</div>
</body></html>`;

  const preview = oneLine(feedback.message).slice(0, 60);
  return {
    from: `"MaskinGo forslag" <${FEEDBACK_FROM_ADDRESS}>`,
    replyTo: feedback.email ?? undefined,
    subject: `${options.testMode ? "TEST: " : ""}${kindNames[feedback.kind]}: ${preview}`.slice(0, 200),
    text,
    html,
  };
}
