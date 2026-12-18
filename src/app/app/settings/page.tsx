import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { getCurrentMembership } from "@/lib/membership";
import { canManageBilling } from "@/lib/roles";
import { createClient, getUserId } from "@/lib/supabase/server";
import { LanguageForm } from "./language-form";
import { NameForm } from "./name-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Settings");
  return { title: `${t("title")} · MaskinGo` };
}

const sectionClass = "grid gap-4 rounded-xl border border-border bg-surface p-5 sm:p-6";

export default async function SettingsPage() {
  const t = await getTranslations("Settings");
  const locale = await getLocale();
  const userId = await getUserId();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name")
    .eq("id", userId ?? "")
    .maybeSingle();
  const membership = await getCurrentMembership();

  return (
    <div className="grid max-w-xl gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <section aria-labelledby="name-title" className={sectionClass}>
        <div className="grid gap-1">
          <h2 id="name-title" className="text-lg font-semibold">
            {t("nameTitle")}
          </h2>
          <p className="text-muted">{t("nameLead")}</p>
        </div>
        <NameForm firstName={profile?.first_name ?? ""} lastName={profile?.last_name ?? ""} />
      </section>
      <section aria-labelledby="language-title" className={sectionClass}>
        <div className="grid gap-1">
          <h2 id="language-title" className="text-lg font-semibold">
            {t("languageTitle")}
          </h2>
          <p className="text-muted">{t("languageLead")}</p>
        </div>
        <LanguageForm current={locale} />
      </section>
      {membership && canManageBilling(membership) && (
        <section aria-labelledby="page-title" className={sectionClass}>
          <div className="grid gap-1">
            <h2 id="page-title" className="text-lg font-semibold">
              {t("pageTitle")}
            </h2>
            <p className="text-muted">{t("pageLead")}</p>
          </div>
          <Link
            href="/app/public-page"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 font-semibold text-link hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-fit"
          >
            {t("pageLink")}
            <ArrowRightIcon className="size-5" />
          </Link>
        </section>
      )}
      {membership && canManageBilling(membership) && (
        <section aria-labelledby="billing-title" className={sectionClass}>
          <div className="grid gap-1">
            <h2 id="billing-title" className="text-lg font-semibold">
              {t("billingTitle")}
            </h2>
            <p className="text-muted">{t("billingLead")}</p>
          </div>
          <Link
            href="/app/billing"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 font-semibold text-link hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-fit"
          >
            {t("billingLink")}
            <ArrowRightIcon className="size-5" />
          </Link>
        </section>
      )}
      <section aria-labelledby="feedback-title" className={sectionClass}>
        <div className="grid gap-1">
          <h2 id="feedback-title" className="text-lg font-semibold">
            {t("feedbackTitle")}
          </h2>
          <p className="text-muted">{t("feedbackLead")}</p>
        </div>
        <Link
          href="/forslag"
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 font-semibold text-link hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-fit"
        >
          {t("feedbackLink")}
          <ArrowRightIcon className="size-5" />
        </Link>
      </section>
    </div>
  );
}
