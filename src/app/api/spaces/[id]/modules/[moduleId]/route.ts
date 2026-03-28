import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  type: z
    .enum(["LEARNING", "REFLECTION", "ACTION", "QUIZ", "PRODUCTION", "DECISION", "COACHING"])
    .optional(),
  isFree: z.boolean().optional(),
  isOptional: z.boolean().optional(),
  durationMin: z.number().int().optional(),
  objective: z.string().optional(),
  unlockConditions: z.any().optional(),
  order: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; moduleId: string }> }
) {
  try {
    const user = await requireCreator();
    const { id: spaceId, moduleId } = await params;

    const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    const module = await db.module.findFirst({
      where: { id: moduleId, spaceId, space: { creatorId: profile?.id } },
    });
    if (!module) return Response.json({ error: "Introuvable" }, { status: 404 });

    const body = await req.json();
    const data = updateSchema.parse(body);

    const updated = await db.module.update({ where: { id: moduleId }, data });
    return Response.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; moduleId: string }> }
) {
  try {
    const user = await requireCreator();
    const { id: spaceId, moduleId } = await params;

    const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    const module = await db.module.findFirst({
      where: { id: moduleId, spaceId, space: { creatorId: profile?.id } },
    });
    if (!module) return Response.json({ error: "Introuvable" }, { status: 404 });

    await db.module.delete({ where: { id: moduleId } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
