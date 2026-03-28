import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { initializeEnrollment } from "@/lib/logic-engine";

const schema = z.object({ spaceId: z.string() });

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { spaceId } = schema.parse(body);

    const space = await db.space.findUnique({
      where: { id: spaceId, status: "PUBLISHED" },
    });

    if (!space) return Response.json({ error: "Espace introuvable" }, { status: 404 });
    if (space.pricingModel !== "FREE" && space.pricingModel !== "FREEMIUM") {
      return Response.json({ error: "Espace payant" }, { status: 400 });
    }

    const existing = await db.enrollment.findUnique({
      where: { userId_spaceId: { userId: user.id, spaceId } },
    });
    if (existing) return Response.json({ error: "Déjà inscrit" }, { status: 400 });

    await db.enrollment.create({ data: { userId: user.id, spaceId } });
    await db.space.update({
      where: { id: spaceId },
      data: { enrollmentCount: { increment: 1 } },
    });
    await initializeEnrollment(user.id, spaceId);

    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
