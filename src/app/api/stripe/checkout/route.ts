import { NextRequest } from "next/server";
import { z } from "zod";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

const schema = z.object({ spaceId: z.string() });

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { spaceId } = schema.parse(body);

    const space = await db.space.findUnique({
      where: { id: spaceId, status: "PUBLISHED" },
      include: { creator: true },
    });

    if (!space) return Response.json({ error: "Espace introuvable" }, { status: 404 });
    if (space.pricingModel === "FREE") {
      return Response.json({ error: "Espace gratuit, pas de paiement requis" }, { status: 400 });
    }

    // Vérifier déjà enrolled
    const existing = await db.enrollment.findUnique({
      where: { userId_spaceId: { userId: user.id, spaceId } },
    });
    if (existing) {
      return Response.json({ error: "Déjà inscrit" }, { status: 400 });
    }

    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL!;
    const commissionAmount = Math.round(space.price * space.creator.commissionRate);

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: space.currency.toLowerCase(),
            product_data: {
              name: space.title,
              description: space.description ?? undefined,
              images: space.thumbnailUrl ? [space.thumbnailUrl] : undefined,
            },
            unit_amount: space.price,
          },
          quantity: 1,
        },
      ],
      success_url: `${appBaseUrl}/spaces/${space.slug}?success=true`,
      cancel_url: `${appBaseUrl}/explore/${space.slug}`,
      metadata: { userId: user.id, spaceId },
      ...(space.creator.stripeAccountId && space.creator.stripeOnboarded
        ? {
            payment_intent_data: {
              application_fee_amount: commissionAmount,
              transfer_data: { destination: space.creator.stripeAccountId },
            },
          }
        : {}),
    };

    const session = await stripe.checkout.sessions.create(sessionParams);

    return Response.json({ url: session.url });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues }, { status: 422 });
    }
    console.error(error);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
