import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/stripe";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Lock, Clock, Users, ArrowRight, Zap } from "lucide-react";
import { EnrollButton } from "@/components/learner/EnrollButton";

export const dynamic = "force-dynamic";

async function getSpace(slug: string) {
  return db.space.findUnique({
    where: { slug, status: "PUBLISHED" },
    include: {
      creator: { include: { user: { select: { name: true, image: true } } } },
      modules: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, type: true, isFree: true, durationMin: true, order: true },
      },
      _count: { select: { enrollments: true } },
    },
  });
}

const moduleTypeLabels = {
  LEARNING: "Apprentissage",
  REFLECTION: "Réflexion",
  ACTION: "Action",
  QUIZ: "Quiz",
  PRODUCTION: "Livrable",
  DECISION: "Décision",
  COACHING: "Coaching",
} as const;

const moduleTypeColors = {
  LEARNING: "bg-blue-950 text-blue-300 border-blue-800",
  REFLECTION: "bg-purple-950 text-purple-300 border-purple-800",
  ACTION: "bg-orange-950 text-orange-300 border-orange-800",
  QUIZ: "bg-yellow-950 text-yellow-300 border-yellow-800",
  PRODUCTION: "bg-green-950 text-green-300 border-green-800",
  DECISION: "bg-pink-950 text-pink-300 border-pink-800",
  COACHING: "bg-violet-950 text-violet-300 border-violet-800",
} as const;

export default async function SpaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [space, user] = await Promise.all([getSpace(slug), getCurrentUser()]);

  if (!space) notFound();

  const enrollment = user
    ? await db.enrollment.findUnique({
        where: { userId_spaceId: { userId: user.id, spaceId: space.id } },
      })
    : null;

  const isEnrolled = !!enrollment;
  const isFree = space.pricingModel === "FREE";

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="grid lg:grid-cols-3 gap-12">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Header */}
          <div className="mb-8">
            <p className="text-violet-400 text-sm font-medium mb-2">
              par {space.creator.user.name}
            </p>
            <h1 className="text-4xl font-black mb-4">{space.title}</h1>

            {space.initialState && space.targetState && (
              <div className="flex items-center gap-3 mb-4">
                <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/60">
                  {space.initialState}
                </div>
                <ArrowRight className="h-4 w-4 text-violet-400 shrink-0" />
                <div className="px-3 py-1.5 rounded-lg bg-violet-950 border border-violet-800 text-sm text-violet-300">
                  {space.targetState}
                </div>
              </div>
            )}

            <p className="text-white/70 text-lg leading-relaxed">{space.description}</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: "Inscrits", value: space._count.enrollments, icon: <Users className="h-4 w-4" /> },
              { label: "Modules", value: space.modules.length, icon: <Zap className="h-4 w-4" /> },
              { label: "Durée estimée", value: space.durationEstimate ? `${space.durationEstimate}h` : "—", icon: <Clock className="h-4 w-4" /> },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-xl border border-white/10 bg-white/[0.02] text-center">
                <div className="flex justify-center text-violet-400 mb-2">{stat.icon}</div>
                <div className="text-2xl font-black">{stat.value}</div>
                <div className="text-xs text-white/40">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Modules */}
          <div>
            <h2 className="text-xl font-bold mb-4">Structure de l&apos;espace</h2>
            <div className="space-y-2">
              {space.modules.map((module, i) => (
                <div
                  key={module.id}
                  className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-white/[0.02]"
                >
                  <div className="text-xs text-white/30 w-6 text-center font-mono">{i + 1}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{module.title}</span>
                      {module.isFree && (
                        <Badge className="bg-green-950 text-green-300 border-green-800 text-xs">
                          Gratuit
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs ${moduleTypeColors[module.type]}`}>
                        {moduleTypeLabels[module.type]}
                      </Badge>
                      {module.durationMin && (
                        <span className="text-xs text-white/30">{module.durationMin} min</span>
                      )}
                    </div>
                  </div>
                  {isEnrolled || module.isFree ? (
                    <CheckCircle className="h-4 w-4 text-violet-400 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 text-white/20 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar CTA */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-xl border border-white/10 bg-white/[0.02] p-6">
            {space.thumbnailUrl && (
              <img
                src={space.thumbnailUrl}
                alt={space.title}
                className="w-full aspect-video object-cover rounded-lg mb-4"
              />
            )}

            <div className="text-3xl font-black mb-1">
              {isFree ? "Gratuit" : formatPrice(space.price, space.currency)}
            </div>
            <p className="text-white/40 text-sm mb-6">Accès complet à l&apos;espace</p>

            {isEnrolled ? (
              <Link href={`/spaces/${space.slug}`}>
                <Button className="w-full bg-violet-600 hover:bg-violet-500">
                  Continuer <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : user ? (
              <EnrollButton spaceId={space.id} slug={space.slug} isFree={isFree} price={space.price} />
            ) : (
              <Link href={`/register?redirectTo=/explore/${slug}`}>
                <Button className="w-full bg-violet-600 hover:bg-violet-500">
                  Commencer <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}

            <div className="mt-6 space-y-3">
              {[
                "Progression adaptive à votre profil",
                "Logic Engine — déblocage conditionnel",
                "Rapport de transformation à la fin",
                "Accès à vie",
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-sm text-white/60">
                  <CheckCircle className="h-4 w-4 text-violet-400 shrink-0" />
                  {feature}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
