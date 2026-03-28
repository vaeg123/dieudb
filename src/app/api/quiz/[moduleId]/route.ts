import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recalculateSpaceProgress } from "@/lib/logic-engine";

const answerSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedOptions: z.array(z.string()),
    })
  ),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ moduleId: string }> }
) {
  try {
    const user = await requireAuth();
    const { moduleId } = await params;

    const module = await db.module.findUnique({
      where: { id: moduleId },
      include: { quiz: { include: { questions: true } }, space: true },
    });

    if (!module?.quiz) {
      return Response.json({ error: "Quiz introuvable" }, { status: 404 });
    }

    const quiz = module.quiz;

    // Vérifier le nombre max de tentatives
    if (quiz.maxAttempts) {
      const attemptCount = await db.quizAttempt.count({
        where: { userId: user.id, quizId: quiz.id },
      });
      if (attemptCount >= quiz.maxAttempts) {
        return Response.json(
          { error: "Nombre maximum de tentatives atteint" },
          { status: 400 }
        );
      }
    }

    const body = await req.json();
    const { answers } = answerSchema.parse(body);

    // Calculer le score
    let totalPoints = 0;
    let earnedPoints = 0;
    const feedback: Array<{ questionId: string; correct: boolean; correctOptions: string[] }> = [];

    for (const question of quiz.questions) {
      const options = question.options as Array<{
        id: string;
        text: string;
        isCorrect: boolean;
      }>;
      const correctIds = options.filter((o) => o.isCorrect).map((o) => o.id);
      totalPoints += question.points;

      const userAnswer = answers.find((a) => a.questionId === question.id);
      const userSelected = userAnswer?.selectedOptions ?? [];

      const isCorrect =
        correctIds.length === userSelected.length &&
        correctIds.every((id) => userSelected.includes(id));

      if (isCorrect) earnedPoints += question.points;
      feedback.push({ questionId: question.id, correct: isCorrect, correctOptions: correctIds });
    }

    const score = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
    const passed = score >= quiz.passingScore;

    const attempt = await db.quizAttempt.create({
      data: {
        userId: user.id,
        moduleId,
        quizId: quiz.id,
        score,
        passed,
        answers: answers,
      },
    });

    // Si réussi → compléter le module et recalculer
    if (passed) {
      await db.userProgress.upsert({
        where: { userId_moduleId: { userId: user.id, moduleId } },
        create: { userId: user.id, moduleId, status: "COMPLETED", completedAt: new Date() },
        update: { status: "COMPLETED", completedAt: new Date() },
      });
      await recalculateSpaceProgress(user.id, module.spaceId);
    }

    return Response.json({ score, passed, feedback, attemptId: attempt.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
