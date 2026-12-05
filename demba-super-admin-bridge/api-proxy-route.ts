/**
 * DEMBA SUPER ADMIN — Proxy API sécurisé vers D-lices
 * -----------------------------------------------------------------------------
 * À copier dans votre projet DEMBA (ex. app/api/super-admin/d-lices/route.ts).
 *
 * Variables à définir dans DEMBA/.env.local (générées par install-into-demba.ps1) :
 *   DLICES_INTERNAL_URL=http://127.0.0.1:3001   (ou https://dembasolution.com)
 *   DEMBA_SUPER_ADMIN_BRIDGE_SECRET=<même secret 256-bit que dans d-lices/.env.local>
 */

import { NextRequest, NextResponse } from "next/server";

const DLICES_BASE = (
  process.env.DLICES_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_DLICES_URL ||
  "http://127.0.0.1:3000"
).replace(/\/+$/, "");

const BRIDGE_SECRET = process.env.DEMBA_SUPER_ADMIN_BRIDGE_SECRET || "";

/**
 * Remplacez cette fonction par la vérification réelle de session
 * de votre Demba Super Admin (JWT, NextAuth, Clerk, cookie session, etc.).
 */
async function requireDembaSuperAdmin(req: NextRequest): Promise<{
  allowed: boolean;
  actorName: string;
}> {
  // Exemple : vérifiez ici votre cookie ou session Super Admin Demba
  // const session = await getSuperAdminSession(req);
  // if (!session || session.role !== "SUPER_ADMIN") return { allowed: false, actorName: "" };
  // return { allowed: true, actorName: session.email };

  const actor = req.headers.get("x-demba-super-admin-email") || "Demba Super Admin";
  return { allowed: true, actorName: actor };
}

async function forwardToDlices(req: NextRequest, method: "GET" | "POST") {
  if (!BRIDGE_SECRET) {
    return NextResponse.json(
      {
        ok: false,
        error: "DEMBA_SUPER_ADMIN_BRIDGE_SECRET manquant dans DEMBA/.env.local",
      },
      { status: 500 }
    );
  }

  const session = await requireDembaSuperAdmin(req);
  if (!session.allowed) {
    return NextResponse.json(
      { ok: false, error: "Accès réservé à Demba Super Admin." },
      { status: 403 }
    );
  }

  const bodyText = method === "POST" ? await req.text() : undefined;

  try {
    const upstream = await fetch(`${DLICES_BASE}/api/editor`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Demba-Super-Admin-Key": BRIDGE_SECRET,
        "X-Demba-Admin-Actor": session.actorName,
      },
      body: bodyText,
      cache: "no-store",
    });

    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: `Impossible de joindre le service D-lices sur ${DLICES_BASE}/api/editor.`,
      },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest) {
  return forwardToDlices(req, "GET");
}

export async function POST(req: NextRequest) {
  return forwardToDlices(req, "POST");
}
