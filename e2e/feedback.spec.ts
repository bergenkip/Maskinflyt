import { expect, test } from "@playwright/test";
import { locales, newPage, resendStub, shootAllWidths } from "./helpers";

const texts = {
  nb: { title: "Forslag til forbedringer", send: "Send forslag", required: "Skriv forslaget ditt.", sent: "Takk for forslaget!" },
  en: { title: "Suggest an improvement", send: "Send suggestion", required: "Write your suggestion.", sent: "Thank you for the suggestion!" },
  lt: { title: "Pasiūlymai, kaip patobulinti", send: "Siųsti pasiūlymą", required: "Parašykite savo pasiūlymą.", sent: "Ačiū už pasiūlymą!" },
} as const;

// The suggestion form (Li, 2026-12-18): empty and with errors in every language and width,
// and sent (that part needs Supabase, so it runs in the e2e-auth CI job).
for (const locale of locales) {
  test(`feedback form ${locale}`, async ({ browser, baseURL }) => {
    const { context, page } = await newPage(browser, baseURL!, locale);
    const t = texts[locale];
    await page.goto("/forslag");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
    await shootAllWidths(page, "feedback", locale);

    // Nothing written: the error is at the field, and nothing is sent.
    const main = page.getByRole("main");
    await main.getByRole("button", { name: t.send }).click();
    await expect(main.getByText(t.required)).toBeVisible();
    await expect(main.locator("#feedback-message")).toHaveAttribute("aria-invalid", "true");
    await shootAllWidths(page, "feedback-errors", locale);
    await context.close();
  });

  test(`feedback sent ${locale}`, async ({ browser, baseURL }) => {
    test.skip(!process.env.NEXT_PUBLIC_SUPABASE_URL, "needs Supabase: run in the e2e-auth CI job");
    const { context, page } = await newPage(browser, baseURL!, locale);
    const t = texts[locale];
    await page.goto("/forslag");
    const main = page.getByRole("main");
    const message = `E2E ${locale} ${Date.now()}: vis ukenummer i kalenderen`;
    await main.locator('input[name="kind"][value="problem"]').check();
    await main.locator("#feedback-message").fill(message);
    await main.locator("#feedback-email").fill(`kari.${locale}@nordmann.test`);
    await main.getByRole("button", { name: t.send }).click();
    await expect(main.getByRole("status")).toContainText(t.sent);
    await shootAllWidths(page, "feedback-sent", locale);

    // The team is told by e-mail (the test inbox in test mode); a reply goes to the sender.
    const emails = (await (await page.request.get(`${resendStub}/emails`)).json()) as {
      to: string[]; subject: string; text: string; reply_to?: string[];
    }[];
    const email = emails.find((sent) => sent.text.includes(message));
    expect(email).toBeDefined();
    expect(email!.to).toEqual(["delivered@resend.dev"]);
    expect(email!.subject.startsWith("TEST: Noe virker ikke: ")).toBe(true);
    expect(email!.reply_to).toEqual([`kari.${locale}@nordmann.test`]);
    await context.close();
  });
}

test("the footer links to the suggestion form", async ({ browser, baseURL }) => {
  const { context, page } = await newPage(browser, baseURL!, "nb");
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Forslag" }).click();
  await expect(page).toHaveURL(/\/forslag$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts.nb.title);
  await context.close();
});
