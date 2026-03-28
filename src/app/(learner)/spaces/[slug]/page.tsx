import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, Lock, Play, Clock, ArrowRight, Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

const statusIcons = {
  LOCKED: <Lock className="h-4 w-4 text-white/20" />,
  AVAILABLE: <Play className="h-4 w-4 text-violet-400" />,
  IN_PROGRESS: <Play className="h-4 w-4 text-yellow-400" />,
  COMPLETED: <CheckCircle className="h-4 w-4 text-green-400" />,
  MASTERED: <Trophy className="h-4 w-4 text-yellow-400" />,
};

const statusLabels = {
  LOCKED: "Verrouillé",
  AVAILABLE: "Disponible",
  IN_PROGRESS: "En cours",
  COMPLETED: "Complété",
  MASTERED: "Maîtrisé",
};

const moduleTypeLabels = {
  LEARNING: "Apprentissage",
  REFLECTION: "Réflexion",
  ACTION: "Action",
  QUIZ: "Quiz",
  PRODUCTION: "Livrable",
  DECISION: "Décision",
  COACHING: "Coaching",
} as const;

export default async function SpaceLearnerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuth();

  const space = await db.space.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { nodes: { orderBy: { order: "asc" } } },
      },
      creator: { include: { user: { select: { name: true } } } },
    },
  });

  if (!space) notFound();

  const enrollment = await db.enrollment.findUnique({
    where: { userId_spaceId: { userId: user.id, spaceId: space.id } },
  });

  if (!enrollment) redirect(`/explore/${slug}`);

  const progress = await db.userProgress.findMany({
    where: { userId: user.id, module: { spaceId: space.id } },
  });

  const progressMap = new Map(progress.map((p) => [p.moduleId, p.status]));

  const completedCount = progress.filter(
    (p) => p.status === "COMPLETED" || p.status === "MASTERED"
  ).length;
  const totalCount = space.modules.filter((m) => !m.isOptional).length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const nextModule = space.modules.find((m) => {
    const status = progressMap.get(m.id);
    return status === "AVAILABLE" || status === "IN_PROGRESS";
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="text-violet-400 text-sm mb-1">par {space.creator.user.name}</p>
        <h1 className="text-3xl font-black mb-4">{space.title}</h1>

        {/* Progress bar */}
        <div className="mb-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/60">
              {completedCount}/{totalCount} modules complétés
            </span>
            <span className="text-sm font-bold text-violet-400">
              {progressPercent.toFixed(0)}%
            </span>
          </div>
          <Progress value={progressPercent} className="h-2 bg-white/10" />
        </div>

        {enrollment.status === "COMPLETED" && (
          <div className="mt-4 p-4 rounded-xl bg-green-950 border border-green-800 flex items-center gap-3">
            <Trophy className="h-5 w-5 text-green-400" />
            <div>
              <p className="font-bold text-green-300">Espace complété !</p>
              <p className="text-sm text-green-400/70">Félicitations pour votre transformation.</p>
            </div>
          </div>
        )}
      </div>

      {/* Continue CTA */}
      {nextModule && (
        <div className="mb-8 p-4 rounded-xl border border-violet-500/30 bg-violet-950/20">
          <p className="text-sm text-violet-400 mb-1">Continuer où vous en étiez</p>
          <div className="flex items-center justify-between">
            <p className="font-bold">{nextModule.title}</p>
            <Link href={`/spaces/${slug}/${nextModule.id}`}>
              <Button size="sm" className="bg-violet-600 hover:bg-violet-500">
                Continuer <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Modules list */}
      <div className="space-y-3">
        {space.modules.map((module, i) => {
          const status = progressMap.get(module.id) ?? "LOCKED";
          const isAccessible = status !== "LOCKED";

          const content = (
            <div
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                isAccessible
                  ? "border-white/10 bg-white/[0.02] hover:bg-white/[0.05] cursor-pointer"
                  : "border-white/5 bg-white/[0.01] opacity-60"
              } ${status === "IN_PROGRESS" ? "border-yellow-500/30 bg-yellow-950/10" : ""}`}
            >
              <div className="text-xs text-white/30 w-6 text-center font-mono shrink-0">
                {i + 1}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`font-medium truncate ${status === "COMPLETED" ? "line-through text-white/40" : ""}`}>
                    {module.title}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="text-xs bg-white/5 border-white/10 text-white/40">
                    {moduleTypeLabels[module.type]}
                  </Badge>
                  {module.durationMin && (
                    <span className="text-xs text-white/30 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {module.durationMin} min
                    </span>
                  )}
                  <span className={`text-xs ${
                    status === "COMPLETED" ? "text-green-400" :
                    status === "IN_PROGRESS" ? "text-yellow-400" :
                    status === "AVAILABLE" ? "text-violet-400" :
                    "text-white/20"
                  }`}>
                    {statusLabels[status]}
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                {statusIcons[status] ?? statusIcons.LOCKED}
              </div>
            </div>
          );

          return isAccessible ? (
            <Link key={module.id} href={`/spaces/${slug}/${module.id}`}>
              {content}
            </Link>
          ) : (
            <div key={module.id}>{content}</div>
          );
        })}
      </div>
    </div>
  );
}
