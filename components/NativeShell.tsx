"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

interface Plugins { StatusBar?: { setStyle(options: { style: "DARK" | "LIGHT" }): Promise<void> } }

/** In the iPhone app the clock and the battery need the colour that fits the theme. */
export default function NativeShell() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const { Capacitor } = window as unknown as { Capacitor?: { Plugins?: Plugins } };
    void Capacitor?.Plugins?.StatusBar?.setStyle({ style: resolvedTheme === "light" ? "LIGHT" : "DARK" });
  }, [resolvedTheme]);
  return null;
}
