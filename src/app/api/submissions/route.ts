import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth, requireCreator } from "@/lib/auth";
import { recalculateSpaceProgress } from "@/lib/logic-engine";

const createSchema = z.object({
  moduleId: z.string(),
  content: z.string().optional(),
  fileUrl: z.string().url().optional(),
  linkUrl: z.string().url().optional(),
});

const reviewSchema = z.object({
  submissionId: z.string(),
  status: z.enum(["APPROVED", "REJECTED", "NEEDS_REVISION"]),
  feedback: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createSchema.parse(body);

    const module = await db.module.findUnique({
      where: { id: data.moduleId },
      include: { space: true },
    });
    if (!module) return Response.json({ error: "Module introuvable" }, { status: 404 });

    const submission = await db.submission.create({
      data: { userId: user.id, ...data },
    });

    return Response.json(submission, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireCreator();
    const body = await req.json();
    const { submissionId, status, feedback } = reviewSchema.parse(body);

    const submission = await db.submission.update({
      where: { id: submissionId },
      data: { status, feedback, reviewedAt: new Date() },
      include: { module: { include: { space: true } } },
    });

    if (status === "APPROVED") {
      await db.userProgress.upsert({
        where: {
          userId_moduleId: {
            userId: submission.userId,
            moduleId: submission.moduleId,
          },
        },
        create: {
          userId: submission.userId,
          moduleId: submission.moduleId,
          status: "COMPLETED",
          completedAt: new Date(),
        },
        update: { status: "COMPLETED", completedAt: new Date() },
      });
      await recalculateSpaceProgress(submission.userId, submission.module.spaceId);
    }

    return Response.json(submission);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
