"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Keeps only utm_* parameters (to see which e-mail or campaign brought the
// visitor). Everything else in the query, such as login codes or tokens on
// /auth links, is dropped before the page view leaves the browser.
export function stripPrivateQuery(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  for (const key of [...url.searchParams.keys()]) {
    if (!key.startsWith("utm_")) url.searchParams.delete(key);
  }
  url.hash = "";
  return { ...event, url: url.toString() };
}

// Vercel Web Analytics: anonymous page views, no cookies. Only sends data on
// Vercel deployments where Web Analytics is enabled for the project.
export function SiteAnalytics() {
  return <Analytics beforeSend={stripPrivateQuery} />;
}
