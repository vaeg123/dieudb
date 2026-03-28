import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/stripe";
import { Badge } from "@/components/ui/badge";
import { Users, TrendingUp, BookOpen, DollarSign } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CreatorDashboard() {
  const user = await requireCreator();
  const profile = await db.creatorProfile.findUnique({
    where: { userId: user.id },
    include: {
      spaces: {
        include: {
          _count: { select: { enrollments: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) return null;

  const purchases = await db.purchase.findMany({
    where: { space: { creatorId: profile.id }, status: "COMPLETED" },
  });

  const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
  const totalEnrollments = profile.spaces.reduce(
    (sum, s) => sum + s._count.enrollments,
    0
  );
  const publishedSpaces = profile.spaces.filter((s) => s.status === "PUBLISHED");

  const statusColors: Record<string, string> = {
    DRAFT: "bg-white/10 text-white/50 border-white/10",
    SUBMITTED: "bg-yellow-950 text-yellow-300 border-yellow-800",
    PUBLISHED: "bg-green-950 text-green-300 border-green-800",
    ARCHIVED: "bg-red-950 text-red-300 border-red-800",
  };

  const statusLabels: Record<string, string> = {
    DRAFT: "Brouillon",
    SUBMITTED: "En review",
    PUBLISHED: "Publié",
    ARCHIVED: "Archivé",
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">Dashboard</h1>
          <p className="text-white/60 mt-1">Bienvenue, {user.name}</p>
        </div>
        <Link href="/creator/spaces/new">
          <Button className="bg-violet-600 hover:bg-violet-500">
            + Nouvel espace
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          {
            label: "Revenus totaux",
            value: formatPrice(totalRevenue),
            icon: <DollarSign className="h-5 w-5 text-violet-400" />,
            sub: `${purchases.length} ventes`,
          },
          {
            label: "Inscrits",
            value: totalEnrollments,
            icon: <Users className="h-5 w-5 text-violet-400" />,
            sub: "tous espaces",
          },
          {
            label: "Espaces publiés",
            value: publishedSpaces.length,
            icon: <BookOpen className="h-5 w-5 text-violet-400" />,
            sub: `${profile.spaces.length} au total`,
          },
          {
            label: "Commission",
            value: `${(profile.commissionRate * 100).toFixed(0)}%`,
            icon: <TrendingUp className="h-5 w-5 text-violet-400" />,
            sub: profile.isFounder ? "Taux fondateur" : "Taux standard",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-5 rounded-xl border border-white/10 bg-white/[0.02]"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white/40">{stat.label}</span>
              {stat.icon}
            </div>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs text-white/30 mt-1">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Spaces */}
      <div>
        <h2 className="text-xl font-bold mb-4">Mes Knowledge Spaces</h2>
        {profile.spaces.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-white/10 rounded-xl">
            <BookOpen className="h-10 w-10 text-white/20 mx-auto mb-4" />
            <p className="text-white/40 mb-4">Aucun espace créé</p>
            <Link href="/creator/spaces/new">
              <Button className="bg-violet-600 hover:bg-violet-500">
                Créer votre premier espace
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {profile.spaces.map((space) => (
              <Link key={space.id} href={`/creator/spaces/${space.id}`}>
                <div className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-violet-500/30 transition-all cursor-pointer">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-bold">{space.title}</span>
                      <Badge className={statusColors[space.status]}>
                        {statusLabels[space.status]}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-white/40">
                      <span>{space._count.enrollments} inscrits</span>
                      {space.completionRate > 0 && (
                        <span>{space.completionRate.toFixed(0)}% complétion</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm text-white/60">
                    {space.price > 0
                      ? formatPrice(space.price, space.currency)
                      : "Gratuit"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
