import { NextResponse } from "next/server";
import { isStandaloneEditorDisabled } from "@/lib/editor-ledger";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      app: "D-lices",
      version: "2.4.0",
      domain: process.env.NEXT_PUBLIC_APP_URL || "https://dembasolution.com",
      supportEmail: process.env.SUPPORT_EMAIL || "support@dembasolution.com",
      supportPhone: process.env.DIRECT_CASH_PHONE || "+221 70 848 42 98",
      standaloneEditorDisabled: isStandaloneEditorDisabled(),
      dembaBridgeReady: true,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
