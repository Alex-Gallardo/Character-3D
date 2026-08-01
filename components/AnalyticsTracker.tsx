"use client";

import { useEffect } from "react";

type Props = {
  event: "collection_view" | "item_view" | "viewer_open";
  collectionId?: string;
  itemId?: string;
};

export default function AnalyticsTracker({ event, collectionId, itemId }: Props) {
  useEffect(() => {
    const body = JSON.stringify({
      event,
      collectionId,
      itemId,
      route: window.location.pathname,
      referrer: document.referrer || null,
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
      return;
    }

    void fetch("/api/analytics", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
      keepalive: true,
    });
  }, [collectionId, event, itemId]);

  return null;
}
