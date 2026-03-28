import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  type: z
    .enum(["LEARNING", "REFLECTION", "ACTION", "QUIZ", "PRODUCTION", "DECISION", "COACHING"])
    .default("LEARNING"),
  isFree: z.boolean().default(false),
  isOptional: z.boolean().default(false),
  durationMin: z.number().int().optional(),
  objective: z.string().optional(),
  unlockConditions: z.any().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireCreator();
    const { id: spaceId } = await params;

    const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    const space = await db.space.findFirst({
      where: { id: spaceId, creatorId: profile?.id },
    });
    if (!space) return Response.json({ error: "Introuvable" }, { status: 404 });

    const body = await req.json();
    const data = createSchema.parse(body);

    const count = await db.module.count({ where: { spaceId } });

    const module = await db.module.create({
      data: { ...data, spaceId, order: count + 1 },
    });

    return Response.json(module, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
