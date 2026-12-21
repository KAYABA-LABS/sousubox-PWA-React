"use client";

import { useEffect } from "react";

/** Registers the offline service worker in production; dev builds remove any worker and cache an earlier visit left behind. */
export function SWRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // Dev CSS/JS keep their URLs while their contents change, and the worker serves cached copies first,
      // so a reload could show new markup with an old stylesheet.
      void navigator.serviceWorker.getRegistrations().then((registrations) => registrations.forEach((registration) => void registration.unregister()));
      void caches.keys().then((keys) => keys.forEach((key) => void caches.delete(key)));
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(console.error);
  }, []);

  return null;
}
