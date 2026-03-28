import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

const createSchema = z.object({
  type: z.enum(["TEXT", "VIDEO", "AUDIO", "PDF", "EMBED", "IMAGE", "DOWNLOAD"]),
  title: z.string().optional(),
  content: z.record(z.string(), z.unknown()),
});

export async function POST(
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
    const data = createSchema.parse(body);

    const count = await db.contentNode.count({ where: { moduleId } });
    const node = await db.contentNode.create({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: { ...data, content: data.content as any, moduleId, order: count + 1 },
    });

    return Response.json(node, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
