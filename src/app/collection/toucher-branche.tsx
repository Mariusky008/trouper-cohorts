"use client";

/** 👆 (4 décembre 2026) Branche « un bouton répond tout de suite » (`toucher.ts`) sur toutes les pages où il est posé. */
import { useEffect } from "react";
import { STYLES_TOUCHER, brancherLeToucher } from "./toucher";

export function ToucherBranche() {
  useEffect(() => brancherLeToucher(), []);
  return <style>{STYLES_TOUCHER}</style>;
}
