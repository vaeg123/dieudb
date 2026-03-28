import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recalculateSpaceProgress } from "@/lib/logic-engine";

const schema = z.object({
  moduleId: z.string(),
  action: z.enum(["START", "COMPLETE"]),
  timeSpentMin: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { moduleId, action, timeSpentMin } = schema.parse(body);

    const module = await db.module.findUnique({
      where: { id: moduleId },
      include: { space: true },
    });
    if (!module) return Response.json({ error: "Module introuvable" }, { status: 404 });

    // Vérifier enrollment
    const enrollment = await db.enrollment.findUnique({
      where: { userId_spaceId: { userId: user.id, spaceId: module.spaceId } },
    });
    if (!enrollment) {
      return Response.json({ error: "Non inscrit à cet espace" }, { status: 403 });
    }

    // Vérifier que le module est accessible
    const progress = await db.userProgress.findUnique({
      where: { userId_moduleId: { userId: user.id, moduleId } },
    });

    if (progress?.status === "LOCKED") {
      return Response.json({ error: "Module verrouillé" }, { status: 403 });
    }

    if (action === "START") {
      await db.userProgress.upsert({
        where: { userId_moduleId: { userId: user.id, moduleId } },
        create: {
          userId: user.id,
          moduleId,
          status: "IN_PROGRESS",
          startedAt: new Date(),
        },
        update: {
          status: "IN_PROGRESS",
          startedAt: progress?.startedAt ?? new Date(),
        },
      });
    } else if (action === "COMPLETE") {
      await db.userProgress.upsert({
        where: { userId_moduleId: { userId: user.id, moduleId } },
        create: {
          userId: user.id,
          moduleId,
          status: "COMPLETED",
          completedAt: new Date(),
          timeSpentMin: timeSpentMin ?? 0,
        },
        update: {
          status: "COMPLETED",
          completedAt: new Date(),
          timeSpentMin: { increment: timeSpentMin ?? 0 },
          attempts: { increment: 1 },
        },
      });

      // Mettre à jour le temps total dans l'enrollment
      if (timeSpentMin) {
        await db.enrollment.update({
          where: { userId_spaceId: { userId: user.id, spaceId: module.spaceId } },
          data: {
            totalTimeMin: { increment: timeSpentMin },
            lastAccessedAt: new Date(),
          },
        });
      }

      // Recalculer la progression → débloquer les modules suivants
      await recalculateSpaceProgress(user.id, module.spaceId);
    }

    // Retourner les nouveaux statuts
    const updatedProgress = await db.userProgress.findMany({
      where: { userId: user.id, module: { spaceId: module.spaceId } },
      include: { module: { select: { id: true, title: true, order: true } } },
    });

    return Response.json({ progress: updatedProgress });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
