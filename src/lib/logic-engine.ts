/**
 * DIEU Logic Engine — Le cœur différenciateur
 *
 * Évalue les conditions de déblocage de chaque module
 * et recalcule la progression d'un utilisateur dans un espace.
 */

import { db } from "@/lib/db";
import { ProgressStatus } from "@/generated/prisma/client";

// ─────────────────────────────────────────
// Types des conditions (stockées en JSON)
// ─────────────────────────────────────────

export type Condition =
  | { type: "MODULE_COMPLETED"; moduleId: string }
  | { type: "QUIZ_PASSED"; moduleId: string; minScore: number }
  | { type: "TIME_DELAY"; hours: number; afterModuleId: string }
  | { type: "SUBMISSION_APPROVED"; moduleId: string }
  | { type: "PROFILE_FIELD"; field: string; value: string };

export type ConditionGroup = {
  operator: "AND" | "OR";
  conditions: (Condition | ConditionGroup)[];
};

// ─────────────────────────────────────────
// Évaluateurs atomiques
// ─────────────────────────────────────────

async function evalModuleCompleted(
  userId: string,
  moduleId: string
): Promise<boolean> {
  const progress = await db.userProgress.findUnique({
    where: { userId_moduleId: { userId, moduleId } },
  });
  return (
    progress?.status === "COMPLETED" || progress?.status === "MASTERED" || false
  );
}

async function evalQuizPassed(
  userId: string,
  moduleId: string,
  minScore: number
): Promise<boolean> {
  const attempt = await db.quizAttempt.findFirst({
    where: { userId, moduleId, passed: true },
    orderBy: { score: "desc" },
  });
  return attempt !== null && attempt.score >= minScore;
}

async function evalTimeDelay(
  userId: string,
  afterModuleId: string,
  hours: number
): Promise<boolean> {
  const progress = await db.userProgress.findUnique({
    where: { userId_moduleId: { userId, moduleId: afterModuleId } },
  });
  if (!progress?.completedAt) return false;
  const elapsed =
    (Date.now() - progress.completedAt.getTime()) / (1000 * 60 * 60);
  return elapsed >= hours;
}

async function evalSubmissionApproved(
  userId: string,
  moduleId: string
): Promise<boolean> {
  const sub = await db.submission.findFirst({
    where: { userId, moduleId, status: "APPROVED" },
  });
  return sub !== null;
}

// ─────────────────────────────────────────
// Évaluateur récursif (AND/OR imbriqués)
// ─────────────────────────────────────────

async function evaluateCondition(
  condition: Condition | ConditionGroup,
  userId: string
): Promise<boolean> {
  // ConditionGroup
  if ("operator" in condition) {
    const results = await Promise.all(
      condition.conditions.map((c) => evaluateCondition(c, userId))
    );
    return condition.operator === "AND"
      ? results.every(Boolean)
      : results.some(Boolean);
  }

  // Atomic conditions
  switch (condition.type) {
    case "MODULE_COMPLETED":
      return evalModuleCompleted(userId, condition.moduleId);

    case "QUIZ_PASSED":
      return evalQuizPassed(userId, condition.moduleId, condition.minScore);

    case "TIME_DELAY":
      return evalTimeDelay(userId, condition.afterModuleId, condition.hours);

    case "SUBMISSION_APPROVED":
      return evalSubmissionApproved(userId, condition.moduleId);

    case "PROFILE_FIELD":
      // Extensible : vérifier un champ de profil diagnostic
      return true;

    default:
      return false;
  }
}

// ─────────────────────────────────────────
// Évaluation d'accès à un module
// ─────────────────────────────────────────

export async function evaluateModuleAccess(
  userId: string,
  moduleId: string
): Promise<ProgressStatus> {
  const [module, progress] = await Promise.all([
    db.module.findUnique({ where: { id: moduleId } }),
    db.userProgress.findUnique({
      where: { userId_moduleId: { userId, moduleId } },
    }),
  ]);

  if (!module) return "LOCKED";

  // Déjà complété ou en cours → conserver l'état
  if (
    progress?.status === "COMPLETED" ||
    progress?.status === "MASTERED" ||
    progress?.status === "IN_PROGRESS"
  ) {
    return progress.status;
  }

  // Pas de conditions → disponible
  if (!module.unlockConditions) return "AVAILABLE";

  const conditionGroup = module.unlockConditions as ConditionGroup;
  const unlocked = await evaluateCondition(conditionGroup, userId);

  return unlocked ? "AVAILABLE" : "LOCKED";
}

// ─────────────────────────────────────────
// Recalcul complet d'un espace
// ─────────────────────────────────────────

export async function recalculateSpaceProgress(
  userId: string,
  spaceId: string
): Promise<void> {
  const modules = await db.module.findMany({
    where: { spaceId },
    orderBy: { order: "asc" },
  });

  await Promise.all(
    modules.map(async (module) => {
      const newStatus = await evaluateModuleAccess(userId, module.id);

      // Mettre à jour uniquement si le statut a changé (et pas déjà complété)
      const current = await db.userProgress.findUnique({
        where: { userId_moduleId: { userId, moduleId: module.id } },
      });

      const canUpdate =
        !current ||
        (current.status === "LOCKED" && newStatus === "AVAILABLE") ||
        (current.status === "AVAILABLE" && newStatus === "IN_PROGRESS");

      if (canUpdate) {
        await db.userProgress.upsert({
          where: { userId_moduleId: { userId, moduleId: module.id } },
          create: { userId, moduleId: module.id, status: newStatus },
          update: { status: newStatus },
        });
      }
    })
  );

  // Vérifier si l'espace entier est complété
  const allProgress = await db.userProgress.findMany({
    where: {
      userId,
      module: { spaceId, isOptional: false },
    },
  });

  const allCompleted = allProgress.every(
    (p) => p.status === "COMPLETED" || p.status === "MASTERED"
  );

  if (allCompleted && allProgress.length > 0) {
    await db.enrollment.updateMany({
      where: { userId, spaceId, status: "ACTIVE" },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  }
}

// ─────────────────────────────────────────
// Initialisation d'un enrollment
// ─────────────────────────────────────────

export async function initializeEnrollment(
  userId: string,
  spaceId: string
): Promise<void> {
  const modules = await db.module.findMany({
    where: { spaceId },
    orderBy: { order: "asc" },
  });

  // Créer le statut LOCKED pour tous les modules
  await Promise.all(
    modules.map((module) =>
      db.userProgress.upsert({
        where: { userId_moduleId: { userId, moduleId: module.id } },
        create: { userId, moduleId: module.id, status: "LOCKED" },
        update: {},
      })
    )
  );

  // Puis recalculer (le premier module sans conditions sera AVAILABLE)
  await recalculateSpaceProgress(userId, spaceId);
}
