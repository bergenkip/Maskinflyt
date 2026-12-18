// Rules for a suggestion sent from /forslag, shared by the server action and
// its tests. public.submit_feedback checks the same limits again; the database
// is what decides.
import { normalizeEmail } from "./customers";

export const MAX_FEEDBACK_MESSAGE_LENGTH = 2000;
export const MAX_FEEDBACK_NAME_LENGTH = 100;

export const feedbackKinds = ["idea", "problem", "other"] as const;
export type FeedbackKind = (typeof feedbackKinds)[number];

export type FeedbackFieldError = "kindInvalid" | "messageRequired" | "messageTooLong" | "nameTooLong" | "emailInvalid";

export type FeedbackValues = { kind: string; message: string; name: string; email: string };

export type FeedbackFields = {
  feedback_kind: FeedbackKind;
  feedback_message: string;
  feedback_name: string | null;
  feedback_email: string | null;
};

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");

export function isFeedbackKind(value: string): value is FeedbackKind {
  return (feedbackKinds as readonly string[]).includes(value);
}

export function validateFeedback(formData: FormData): {
  values: FeedbackValues;
  fieldErrors: Partial<Record<keyof FeedbackValues, FeedbackFieldError>>;
  fields?: FeedbackFields;
} {
  const values: FeedbackValues = {
    kind: text(formData, "kind").trim(),
    message: text(formData, "message").replace(/\r\n?/g, "\n").trim(),
    name: text(formData, "name").trim().replace(/\s+/g, " "),
    email: text(formData, "email").trim(),
  };
  const fieldErrors: Partial<Record<keyof FeedbackValues, FeedbackFieldError>> = {};

  if (!isFeedbackKind(values.kind)) fieldErrors.kind = "kindInvalid";
  if (!values.message) fieldErrors.message = "messageRequired";
  else if (values.message.length > MAX_FEEDBACK_MESSAGE_LENGTH) fieldErrors.message = "messageTooLong";
  if (values.name.length > MAX_FEEDBACK_NAME_LENGTH) fieldErrors.name = "nameTooLong";
  const email = normalizeEmail(values.email);
  if (email === undefined) fieldErrors.email = "emailInvalid";

  if (Object.keys(fieldErrors).length > 0 || !isFeedbackKind(values.kind)) return { values, fieldErrors };
  return {
    values,
    fieldErrors,
    fields: {
      feedback_kind: values.kind,
      feedback_message: values.message,
      feedback_name: values.name || null,
      feedback_email: email ?? null,
    },
  };
}
