import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ModulePlayer } from "@/components/learner/ModulePlayer";

export const dynamic = "force-dynamic";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ slug: string; moduleId: string }>;
}) {
  const { slug, moduleId } = await params;
  const user = await requireAuth();

  const space = await db.space.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, order: true },
      },
    },
  });

  if (!space) notFound();

  const enrollment = await db.enrollment.findUnique({
    where: { userId_spaceId: { userId: user.id, spaceId: space.id } },
  });

  if (!enrollment) redirect(`/explore/${slug}`);

  const module = await db.module.findUnique({
    where: { id: moduleId },
    include: {
      nodes: { orderBy: { order: "asc" } },
      quiz: { include: { questions: true } },
    },
  });

  if (!module || module.spaceId !== space.id) notFound();

  const progress = await db.userProgress.findUnique({
    where: { userId_moduleId: { userId: user.id, moduleId } },
  });

  if (progress?.status === "LOCKED") {
    redirect(`/spaces/${slug}`);
  }

  // Nav entre modules
  const currentIndex = space.modules.findIndex((m) => m.id === moduleId);
  const prevModule = currentIndex > 0 ? space.modules[currentIndex - 1] : null;
  const nextModule =
    currentIndex < space.modules.length - 1
      ? space.modules[currentIndex + 1]
      : null;

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-white/40 mb-6">
        <Link href={`/spaces/${slug}`} className="hover:text-white transition-colors flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" />
          {space.title}
        </Link>
        <span>/</span>
        <span className="text-white/70">{module.title}</span>
      </div>

      {/* Module header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <Badge className="bg-violet-950 text-violet-300 border-violet-800 text-xs">
            Module {currentIndex + 1}/{space.modules.length}
          </Badge>
          {progress?.status === "COMPLETED" && (
            <Badge className="bg-green-950 text-green-300 border-green-800 text-xs">
              Complété
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-black">{module.title}</h1>
        {module.description && (
          <p className="text-white/60 mt-2">{module.description}</p>
        )}
        {module.objective && (
          <div className="mt-3 p-3 rounded-lg bg-violet-950/30 border border-violet-800/30">
            <p className="text-xs text-violet-400 font-medium mb-1">Objectif de ce module</p>
            <p className="text-sm text-white/80">{module.objective}</p>
          </div>
        )}
      </div>

      {/* Module content */}
      <ModulePlayer
        module={module}
        userId={user.id}
        spaceSlug={slug}
        progress={progress}
      />

      {/* Navigation */}
      <div className="flex items-center justify-between mt-10 pt-6 border-t border-white/10">
        {prevModule ? (
          <Link href={`/spaces/${slug}/${prevModule.id}`}>
            <div className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <div>
                <p className="text-xs text-white/40">Précédent</p>
                <p className="text-sm font-medium">{prevModule.title}</p>
              </div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextModule && (
          <Link href={`/spaces/${slug}/${nextModule.id}`}>
            <div className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-right">
              <div>
                <p className="text-xs text-white/40">Suivant</p>
                <p className="text-sm font-medium">{nextModule.title}</p>
              </div>
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
