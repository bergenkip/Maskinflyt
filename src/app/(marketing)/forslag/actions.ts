"use server";

import { getLocale } from "next-intl/server";
import { feedbackEmail } from "@/lib/email/feedback-email";
import { invoiceEmailLive, TEST_INBOX } from "@/lib/email/invoice-email";
import { emailConfigured, sendEmail } from "@/lib/email/resend";
import { validateFeedback, type FeedbackFieldError, type FeedbackValues } from "@/lib/feedback";
import { COMPANY } from "@/lib/legal";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FeedbackState = {
  values?: FeedbackValues;
  fieldErrors?: Partial<Record<keyof FeedbackValues, FeedbackFieldError>>;
  error?: "tooMany" | "unknown";
  sent?: boolean;
};

// Anyone, signed in or not, sends a suggestion for MaskinGo. The database
// checks the fields and the limits again and keeps it; the team gets an e-mail.
export async function submitFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  // A field people never see: a form robot fills it in. It gets the same answer
  // as a person, so it does not learn to leave it empty; nothing is saved.
  if (String(formData.get("company_website") ?? "") !== "") return { sent: true };

  const { values, fieldErrors, fields } = validateFeedback(formData);
  if (!fields) return { values, fieldErrors };
  if (!getSupabaseEnv()) return { values, error: "unknown" };

  const supabase = await createClient();
  const locale = await getLocale();
  const { data: id, error } = await supabase.rpc("submit_feedback", { ...fields, feedback_locale: locale });
  if (error || !id) {
    if (error?.hint === "too_many") return { values, error: "tooMany" };
    if (error?.hint === "invalid_email") return { values, fieldErrors: { email: "emailInvalid" } };
    return { values, error: "unknown" };
  }

  // Tell the team. The suggestion is saved either way.
  if (emailConfigured()) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const testMode = !invoiceEmailLive();
    const email = feedbackEmail(
      {
        kind: fields.feedback_kind,
        message: fields.feedback_message,
        name: fields.feedback_name,
        email: fields.feedback_email,
        locale,
        signedIn: Boolean(user),
      },
      { testMode },
    );
    // In test mode (local development, CI and previews) only to Resend's test inbox.
    await sendEmail({ ...email, to: testMode ? TEST_INBOX : COMPANY.email, idempotencyKey: `feedback-${id}` });
  }
  return { sent: true };
}
