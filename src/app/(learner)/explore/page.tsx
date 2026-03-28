import Link from "next/link";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/stripe";
import { Users, Star, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

async function getSpaces() {
  return db.space.findMany({
    where: { status: "PUBLISHED" },
    include: {
      creator: { include: { user: { select: { name: true, image: true } } } },
      _count: { select: { enrollments: true } },
    },
    orderBy: [{ completionRate: "desc" }, { enrollmentCount: "desc" }],
  });
}

const levelLabels = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  ADVANCED: "Avancé",
} as const;

const levelColors = {
  BEGINNER: "bg-green-950 text-green-300 border-green-800",
  INTERMEDIATE: "bg-yellow-950 text-yellow-300 border-yellow-800",
  ADVANCED: "bg-red-950 text-red-300 border-red-800",
} as const;

export default async function ExplorePage() {
  const spaces = await getSpaces();

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-10">
        <h1 className="text-4xl font-black mb-2">Explorer les Espaces</h1>
        <p className="text-white/60">
          Chaque espace est un système de transformation — pas un cours.
        </p>
      </div>

      {spaces.length === 0 ? (
        <div className="text-center py-32 text-white/40">
          <p className="text-xl mb-2">Aucun espace publié pour l&apos;instant.</p>
          <p className="text-sm">Les créateurs travaillent dessus...</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {spaces.map((space) => (
            <Link key={space.id} href={`/explore/${space.slug}`}>
              <div className="group rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-violet-500/50 transition-all overflow-hidden cursor-pointer">
                {/* Thumbnail */}
                <div className="aspect-video bg-gradient-to-br from-violet-900/40 to-pink-900/40 relative overflow-hidden">
                  {space.thumbnailUrl ? (
                    <img
                      src={space.thumbnailUrl}
                      alt={space.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-6xl font-black text-white/10">
                      {space.title.slice(0, 1)}
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <Badge className={levelColors[space.level]}>
                      {levelLabels[space.level]}
                    </Badge>
                  </div>
                  {space.completionRate > 0 && (
                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur rounded-full px-2 py-1 text-xs text-white flex items-center gap-1">
                      <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                      {space.completionRate.toFixed(0)}% complétion
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-5">
                  <p className="text-xs text-violet-400 mb-1 font-medium">
                    {space.creator.user.name}
                  </p>
                  <h3 className="font-bold text-lg leading-tight mb-2 group-hover:text-violet-300 transition-colors">
                    {space.title}
                  </h3>
                  {space.initialState && space.targetState && (
                    <p className="text-xs text-white/40 mb-3">
                      <span className="text-white/60">{space.initialState}</span>
                      {" → "}
                      <span className="text-violet-400">{space.targetState}</span>
                    </p>
                  )}
                  <p className="text-sm text-white/50 line-clamp-2 mb-4">
                    {space.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-white/40">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {space._count.enrollments}
                      </span>
                      {space.durationEstimate && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {space.durationEstimate}h
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-white">
                      {space.pricingModel === "FREE"
                        ? "Gratuit"
                        : formatPrice(space.price, space.currency)}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
