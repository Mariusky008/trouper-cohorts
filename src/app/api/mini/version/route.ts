/** 🔄 GET : la version en ligne du petit ClikMe (`src/app/m/a-jour.ts`). */
import { NextResponse } from "next/server";
import { VERSION_EN_LIGNE } from "@/lib/direct/mini-version";

export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json({ version: VERSION_EN_LIGNE }, { headers: { "cache-control": "no-store" } });
