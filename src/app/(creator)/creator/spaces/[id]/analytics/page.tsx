import { notFound } from "next/navigation";
import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/stripe";
import { ArrowLeft, TrendingDown, Users, Clock, DollarSign } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SpaceAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireCreator();
  const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
  if (!profile) notFound();

  const space = await db.space.findFirst({
    where: { id, creatorId: profile.id },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          progress: true,
          _count: { select: { submissions: true, quizAttempts: true } },
        },
      },
    },
  });

  if (!space) notFound();

  const purchases = await db.purchase.findMany({
    where: { spaceId: id, status: "COMPLETED" },
  });

  const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);

  const moduleStats = space.modules.map((m) => {
    const total = m.progress.length;
    const completed = m.progress.filter(
      (p) => p.status === "COMPLETED" || p.status === "MASTERED"
    ).length;
    const avgTimeMin =
      total > 0
        ? Math.round(m.progress.reduce((sum, p) => sum + p.timeSpentMin, 0) / total)
        : 0;

    return {
      id: m.id,
      title: m.title,
      order: m.order,
      type: m.type,
      totalStarted: total,
      completed,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      avgTimeMin,
      submissions: m._count.submissions,
      quizAttempts: m._count.quizAttempts,
    };
  });

  const dropOffModule = moduleStats.length > 0
    ? moduleStats.reduce((worst, current) =>
        current.completionRate < worst.completionRate ? current : worst
      )
    : null;

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <Link href={`/creator/spaces/${id}`} className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-4">
          <ArrowLeft className="h-4 w-4" />
          Retour au builder
        </Link>
        <h1 className="text-2xl font-black">{space.title} — Analytics</h1>
      </div>

      {/* Stats rapides */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { label: "Revenus", value: formatPrice(totalRevenue), icon: <DollarSign className="h-5 w-5 text-violet-400" />, sub: `${purchases.length} ventes` },
          { label: "Inscrits", value: space.enrollmentCount, icon: <Users className="h-5 w-5 text-violet-400" />, sub: "total" },
          { label: "Taux complétion", value: `${space.completionRate.toFixed(0)}%`, icon: <TrendingDown className="h-5 w-5 text-violet-400" />, sub: "moyenne" },
          { label: "Modules", value: space.modules.length, icon: <Clock className="h-5 w-5 text-violet-400" />, sub: "dans l'espace" },
        ].map((stat) => (
          <div key={stat.label} className="p-5 rounded-xl border border-white/10 bg-white/[0.02]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white/40">{stat.label}</span>
              {stat.icon}
            </div>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs text-white/30 mt-1">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Drop-off alert */}
      {dropOffModule && dropOffModule.completionRate < 70 && dropOffModule.totalStarted > 0 && (
        <div className="mb-8 p-4 rounded-xl border border-yellow-800 bg-yellow-950/30">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="h-4 w-4 text-yellow-400" />
            <p className="font-bold text-yellow-300">Point de friction détecté</p>
          </div>
          <p className="text-sm text-yellow-400/70">
            Le module <strong className="text-yellow-300">&ldquo;{dropOffModule.title}&rdquo;</strong> a le taux de
            complétion le plus bas ({dropOffModule.completionRate}%). C&apos;est votre principal point
            d&apos;amélioration.
          </p>
        </div>
      )}

      {/* Funnel par module */}
      <div>
        <h2 className="text-xl font-bold mb-4">Entonnoir de progression</h2>
        <div className="space-y-3">
          {moduleStats.map((stat) => (
            <div key={stat.id} className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-sm font-medium">{stat.order}. {stat.title}</span>
                  <span className="text-xs text-white/30 ml-2">{stat.type}</span>
                </div>
                <div className="text-right">
                  <span className={`font-bold ${stat.completionRate >= 70 ? "text-green-400" : stat.completionRate >= 40 ? "text-yellow-400" : "text-red-400"}`}>
                    {stat.completionRate}%
                  </span>
                  <span className="text-xs text-white/30 ml-1">complétion</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${stat.completionRate >= 70 ? "bg-green-500" : stat.completionRate >= 40 ? "bg-yellow-500" : "bg-red-500"}`}
                  style={{ width: `${stat.completionRate}%` }}
                />
              </div>

              <div className="flex items-center gap-4 mt-2 text-xs text-white/30">
                <span>{stat.totalStarted} commencé(s)</span>
                <span>{stat.completed} complété(s)</span>
                {stat.avgTimeMin > 0 && <span>{stat.avgTimeMin} min en moyenne</span>}
                {stat.submissions > 0 && <span>{stat.submissions} livrable(s)</span>}
                {stat.quizAttempts > 0 && <span>{stat.quizAttempts} tentative(s) quiz</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
