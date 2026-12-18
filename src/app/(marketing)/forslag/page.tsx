import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { publicPageMetadata } from "@/lib/site";
import { FeedbackForm } from "./feedback-form";

export async function generateMetadata(): Promise<Metadata> {
  const [t, tMeta, locale] = await Promise.all([getTranslations("Feedback"), getTranslations("Metadata"), getLocale()]);
  return publicPageMetadata({
    path: "/forslag",
    title: t("metaTitle"),
    description: t("metaDescription"),
    locale,
    imageAlt: tMeta("ogAlt"),
  });
}

// Where anyone can tell us what MaskinGo should do better.
export default function FeedbackPage() {
  const t = useTranslations("Feedback");
  return (
    <div className="mx-auto w-full max-w-2xl [overflow-wrap:anywhere] hyphens-auto">
      <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-8 rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <FeedbackForm />
      </div>
    </div>
  );
}
