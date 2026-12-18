"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Field, FieldError, FormAlert, SubmitButton } from "@/components/form";
import { CheckCircleIcon } from "@/components/icons";
import { feedbackKinds, MAX_FEEDBACK_MESSAGE_LENGTH, MAX_FEEDBACK_NAME_LENGTH } from "@/lib/feedback";
import { submitFeedback, type FeedbackState } from "./actions";

const control =
  "min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent aria-invalid:border-danger";

// A suggestion for MaskinGo: what to improve, add or fix. Only the message is
// needed; a name and an e-mail only if the sender wants an answer.
export function FeedbackForm() {
  const t = useTranslations("Feedback");
  const [state, action] = useActionState<FeedbackState, FormData>(submitFeedback, {});
  const values = state.values;
  const error = (field: keyof NonNullable<FeedbackState["fieldErrors"]>) => {
    const code = state.fieldErrors?.[field];
    return code ? t(`errors.${code}`) : undefined;
  };

  if (state.sent) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-xl border border-success/40 bg-success-soft p-4 text-success">
        <CheckCircleIcon className="mt-0.5 size-6 shrink-0" />
        <div className="grid gap-1">
          <p className="font-semibold">{t("sentTitle")}</p>
          <p className="text-foreground">{t("sentText")}</p>
        </div>
      </div>
    );
  }

  const kind = values?.kind ?? "idea";
  const kindError = error("kind");
  const messageError = error("message");
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state.error && <FormAlert kind="error">{t(`errors.${state.error}`)}</FormAlert>}

      {/* A new key renders the options again with what the action sent back. */}
      <fieldset key={kind} className="grid gap-2" aria-describedby={kindError ? "feedback-kind-error" : undefined}>
        <legend className="mb-2 font-medium">{t("kind")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {feedbackKinds.map((value) => (
            <label
              key={value}
              className="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-accent"
            >
              {/* The real radio covers the whole option (border included), so all of it is the 44px tap target. */}
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={kind === value}
                className="peer absolute -inset-px m-0 cursor-pointer appearance-none rounded-lg opacity-0"
              />
              {/* The chosen option shows a filled dot as well as the colour. */}
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-muted peer-checked:border-accent peer-checked:[&>span]:block"
              >
                <span className="hidden size-2.5 rounded-full bg-accent" />
              </span>
              <span className="font-medium">{t(`kinds.${value}`)}</span>
            </label>
          ))}
        </div>
        {kindError && <FieldError id="feedback-kind-error">{kindError}</FieldError>}
      </fieldset>

      <div className="grid min-w-0 content-start gap-1.5">
        <label htmlFor="feedback-message" className="font-medium">
          {t("message")}
        </label>
        <textarea
          id="feedback-message"
          name="message"
          rows={6}
          maxLength={MAX_FEEDBACK_MESSAGE_LENGTH}
          defaultValue={values?.message}
          required
          aria-invalid={messageError ? true : undefined}
          aria-describedby={`feedback-message-hint${messageError ? " feedback-message-error" : ""}`}
          className={`${control} py-2.5`}
        />
        <p id="feedback-message-hint" className="text-sm text-muted">
          {t("messageHint")}
        </p>
        {messageError && <FieldError id="feedback-message-error">{messageError}</FieldError>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="name"
          id="feedback-name"
          label={t("name")}
          autoComplete="name"
          maxLength={MAX_FEEDBACK_NAME_LENGTH}
          defaultValue={values?.name}
          error={error("name")}
        />
        <Field
          name="email"
          id="feedback-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          label={t("email")}
          hint={t("emailHint")}
          defaultValue={values?.email}
          error={error("email")}
        />
      </div>

      {/* For form robots only: people neither see nor reach this field. */}
      <div aria-hidden="true" className="invisible absolute size-0 overflow-hidden">
        <label htmlFor="feedback-company-website">{t("trap")}</label>
        <input id="feedback-company-website" name="company_website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <p className="text-sm text-muted">
        {t.rich("privacy", {
          link: (chunks) => (
            <Link href="/personvern" className="font-medium text-link underline underline-offset-4">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <div>
        <SubmitButton pendingLabel={t("sending")}>{t("send")}</SubmitButton>
      </div>
    </form>
  );
}
