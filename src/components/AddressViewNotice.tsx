"use client";

import { useEffect } from "react";

/** Tell the realtor when a signed-in investor opens a street address. */
export function AddressViewNotice({
  dealId,
  dealType,
}: {
  dealId: string;
  dealType: "property" | "land";
}) {
  useEffect(() => {
    const key = `reip-address-view:${dealType}:${dealId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Private mode can block sessionStorage; still notify once for this mount.
    }
    void fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dealId,
        dealType,
        source: "signed-in-view",
        deliverImmediately: true,
      }),
    });
  }, [dealId, dealType]);

  return null;
}
