"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { loadManuscripts } from "@/public/reader/js/manuscripts.js";

/** Takes over what the reader saved, for example a passage, while this page was open in another tab or in the browser's memory. */
export default function StoreSync() {
  useEffect(() => {
    const pull = () => { useAppStore.getState().restoreBooks(loadManuscripts() as ReturnType<typeof useAppStore.getState>["books"]); };
    const onStorage = (e: StorageEvent) => { if (e.key === "manuscripta-storage") pull(); };
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) pull(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("pageshow", onShow); };
  }, []);
  return null;
}
