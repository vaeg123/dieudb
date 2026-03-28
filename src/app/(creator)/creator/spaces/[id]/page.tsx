import { notFound } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { SpaceBuilder } from "@/components/creator/SpaceBuilder";

export const dynamic = "force-dynamic";

export default async function SpaceBuilderPage({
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
          nodes: { orderBy: { order: "asc" } },
          quiz: { include: { questions: true } },
          _count: { select: { progress: true } },
        },
      },
    },
  });

  if (!space) notFound();

  return <SpaceBuilder space={space} />;
}
