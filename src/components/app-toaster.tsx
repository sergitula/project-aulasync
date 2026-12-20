"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "sonner";

const THEME_KEY = "aulasync.theme";
const THEME_EVENT = "aulasync:theme-change";

function subscribeTheme(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(THEME_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(THEME_EVENT, cb);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  try {
    return window.localStorage.getItem(THEME_KEY) === "light"
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

function getThemeServerSnapshot(): "dark" | "light" {
  return "dark";
}

export function AppToaster() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  return (
    <Toaster
      theme={theme}
      richColors
      closeButton
      position="bottom-right"
      offset={20}
      mobileOffset={{ bottom: 16, left: 16, right: 16 }}
      duration={4500}
      toastOptions={{
        className: "font-sans text-sm shadow-lg",
      }}
    />
  );
}
