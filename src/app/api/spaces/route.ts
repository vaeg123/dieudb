import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

const createSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  initialState: z.string().optional(),
  targetState: z.string().optional(),
  pricingModel: z.enum(["FREE", "ONE_TIME", "SUBSCRIPTION", "FREEMIUM"]).default("ONE_TIME"),
  price: z.number().int().min(0).default(0),
  category: z.string().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
});

function generateSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 7)
  );
}

export async function GET() {
  try {
    const user = await requireCreator();
    const profile = await db.creatorProfile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) {
      return Response.json({ error: "Profil créateur introuvable" }, { status: 404 });
    }

    const spaces = await db.space.findMany({
      where: { creatorId: profile.id },
      include: {
        _count: { select: { modules: true, enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(spaces);
  } catch {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireCreator();
    const profile = await db.creatorProfile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) {
      return Response.json({ error: "Profil créateur introuvable" }, { status: 404 });
    }

    const body = await req.json();
    const data = createSchema.parse(body);

    const space = await db.space.create({
      data: {
        ...data,
        slug: generateSlug(data.title),
        creatorId: profile.id,
      },
    });

    return Response.json(space, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
