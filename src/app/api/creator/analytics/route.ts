import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireCreator();
    const { searchParams } = new URL(req.url);
    const spaceId = searchParams.get("spaceId");

    const profile = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    if (!profile) return Response.json({ error: "Profil introuvable" }, { status: 404 });

    if (spaceId) {
      // Analytics d'un espace spécifique
      const space = await db.space.findFirst({
        where: { id: spaceId, creatorId: profile.id },
      });
      if (!space) return Response.json({ error: "Espace introuvable" }, { status: 404 });

      const modules = await db.module.findMany({
        where: { spaceId },
        orderBy: { order: "asc" },
        include: {
          progress: true,
          _count: { select: { submissions: true, quizAttempts: true } },
        },
      });

      const moduleStats = modules.map((m) => {
        const total = m.progress.length;
        const completed = m.progress.filter(
          (p) => p.status === "COMPLETED" || p.status === "MASTERED"
        ).length;
        const avgTimeMin =
          total > 0
            ? m.progress.reduce((sum, p) => sum + p.timeSpentMin, 0) / total
            : 0;

        return {
          moduleId: m.id,
          title: m.title,
          order: m.order,
          type: m.type,
          totalStarted: total,
          completed,
          completionRate: total > 0 ? (completed / total) * 100 : 0,
          avgTimeMin: Math.round(avgTimeMin),
          submissions: m._count.submissions,
          quizAttempts: m._count.quizAttempts,
        };
      });

      // Trouver le drop-off point
      const dropOffModule = moduleStats.reduce((worst, current) =>
        current.completionRate < worst.completionRate ? current : worst,
        moduleStats[0]
      );

      // Revenue
      const purchases = await db.purchase.findMany({
        where: { spaceId, status: "COMPLETED" },
      });
      const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);

      // Enrollments timeline (30 derniers jours)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentEnrollments = await db.enrollment.findMany({
        where: { spaceId, startedAt: { gte: thirtyDaysAgo } },
        select: { startedAt: true },
        orderBy: { startedAt: "asc" },
      });

      return Response.json({
        space: { id: space.id, title: space.title, enrollmentCount: space.enrollmentCount },
        moduleStats,
        dropOffPoint: dropOffModule,
        revenue: {
          total: totalRevenue,
          purchases: purchases.length,
        },
        enrollmentTimeline: recentEnrollments.map((e) => ({
          date: e.startedAt.toISOString().split("T")[0],
        })),
      });
    }

    // Analytics globales du créateur
    const spaces = await db.space.findMany({
      where: { creatorId: profile.id },
      include: {
        _count: { select: { enrollments: true } },
      },
    });

    const purchases = await db.purchase.findMany({
      where: { space: { creatorId: profile.id }, status: "COMPLETED" },
    });

    const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
    const totalEnrollments = spaces.reduce((sum, s) => sum + s._count.enrollments, 0);

    return Response.json({
      totalSpaces: spaces.length,
      publishedSpaces: spaces.filter((s) => s.status === "PUBLISHED").length,
      totalEnrollments,
      totalRevenue,
      spaces: spaces.map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
        enrollments: s._count.enrollments,
        completionRate: s.completionRate,
      })),
    });
  } catch {
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
