import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const attemptTracker = new Map<string, { count: number; lockedUntil: number }>();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, pin, expectedPin } = body ?? {};
    if (!userId || !pin) {
      return NextResponse.json(
        { ok: false, error: "Identifiant collaborateur et clé d'accès requis." },
        { status: 400 }
      );
    }

    const now = Date.now();
    const tracker = attemptTracker.get(userId) || { count: 0, lockedUntil: 0 };
    if (tracker.lockedUntil > now) {
      const remainingMin = Math.ceil((tracker.lockedUntil - now) / 60000);
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          error: `Accès temporairement verrouillé après trop d'essais (anti-intrusion). Réessayez dans ${remainingMin} min.`,
        },
        { status: 429 }
      );
    }

    const a = Buffer.from(String(pin).trim(), "utf8");
    const b = Buffer.from(String(expectedPin || "").trim(), "utf8");
    const isValid = a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);

    if (!isValid) {
      const nextCount = tracker.count + 1;
      const lockedUntil = nextCount >= 5 ? now + 15 * 60 * 1000 : 0;
      attemptTracker.set(userId, { count: nextCount, lockedUntil });
      return NextResponse.json(
        {
          ok: false,
          attemptsRemaining: Math.max(0, 5 - nextCount),
          error:
            nextCount >= 5
              ? "Compte verrouillé 15 minutes suite à 5 tentatives échouées."
              : `Clé d'accès / PIN incorrect (${5 - nextCount} essais restants).`,
        },
        { status: 401 }
      );
    }

    attemptTracker.delete(userId);
    const sessionToken = crypto.randomBytes(24).toString("hex");
    return NextResponse.json({
      ok: true,
      sessionToken,
      verifiedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Erreur de vérification d'accès." }, { status: 500 });
  }
}
