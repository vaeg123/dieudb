import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { initializeEnrollment } from "@/lib/logic-engine";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const { userId, spaceId } = session.metadata ?? {};

    if (!userId || !spaceId) {
      return new Response("Metadata manquantes", { status: 400 });
    }

    const space = await db.space.findUnique({ where: { id: spaceId } });
    if (!space) return new Response("Espace introuvable", { status: 404 });

    await db.$transaction(async (tx) => {
      // Créer l'achat
      await tx.purchase.create({
        data: {
          userId,
          spaceId,
          amount: session.amount_total ?? 0,
          currency: session.currency?.toUpperCase() ?? "EUR",
          status: "COMPLETED",
          stripeSessionId: session.id,
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
        },
      });

      // Créer l'enrollment
      await tx.enrollment.upsert({
        where: { userId_spaceId: { userId, spaceId } },
        create: { userId, spaceId },
        update: { status: "ACTIVE" },
      });

      // Incrémenter le compteur d'inscriptions
      await tx.space.update({
        where: { id: spaceId },
        data: { enrollmentCount: { increment: 1 } },
      });
    });

    // Initialiser la progression (hors transaction pour éviter timeout)
    await initializeEnrollment(userId, spaceId);
  }

  return new Response("OK", { status: 200 });
}
