import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  initialState: z.string().optional(),
  targetState: z.string().optional(),
  pricingModel: z.enum(["FREE", "ONE_TIME", "SUBSCRIPTION", "FREEMIUM"]).optional(),
  price: z.number().int().min(0).optional(),
  category: z.string().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  status: z.enum(["DRAFT", "SUBMITTED", "PUBLISHED", "ARCHIVED"]).optional(),
  thumbnailUrl: z.string().url().optional(),
  durationEstimate: z.number().int().optional(),
  tags: z.array(z.string()).optional(),
});

async function getCreatorSpace(userId: string, spaceId: string) {
  const profile = await db.creatorProfile.findUnique({ where: { userId } });
  if (!profile) return null;
  return db.space.findFirst({
    where: { id: spaceId, creatorId: profile.id },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireCreator();
    const { id } = await params;
    const space = await db.space.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { nodes: { orderBy: { order: "asc" } }, quiz: true },
        },
        _count: { select: { enrollments: true } },
      },
    });

    if (!space) return Response.json({ error: "Introuvable" }, { status: 404 });

    // Vérifier propriété
    const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    if (space.creatorId !== profile?.id) {
      return Response.json({ error: "Accès refusé" }, { status: 403 });
    }

    return Response.json(space);
  } catch {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireCreator();
    const { id } = await params;
    const space = await getCreatorSpace(user.id, id);
    if (!space) return Response.json({ error: "Introuvable" }, { status: 404 });

    const body = await req.json();
    const data = updateSchema.parse(body);

    const updated = await db.space.update({
      where: { id },
      data: {
        ...data,
        ...(data.status === "SUBMITTED" && { submittedAt: new Date() }),
        ...(data.status === "PUBLISHED" && { publishedAt: new Date() }),
      },
    });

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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireCreator();
    const { id } = await params;
    const space = await getCreatorSpace(user.id, id);
    if (!space) return Response.json({ error: "Introuvable" }, { status: 404 });

    await db.space.update({ where: { id }, data: { status: "ARCHIVED" } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
