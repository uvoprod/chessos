"use client";

import { useEffect } from "react";
import { withBase } from "@/lib/base-path";

/** Registers the offline service worker in production builds only. */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(withBase("/sw.js"), { scope: withBase("/") }).catch((err) => {
      console.warn("ChessOS: offline support unavailable", err);
    });
  }, []);
  return null;
}
