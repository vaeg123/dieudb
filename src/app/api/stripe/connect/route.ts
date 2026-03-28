import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

export async function POST() {
  try {
    const user = await requireCreator();
    const profile = await db.creatorProfile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) return Response.json({ error: "Profil introuvable" }, { status: 404 });

    let accountId = profile.stripeAccountId;

    if (!accountId) {
      const account = await stripe.accounts.create({
        type: "express",
        email: user.email ?? undefined,
        capabilities: { transfers: { requested: true } },
      });
      accountId = account.id;
      await db.creatorProfile.update({
        where: { id: profile.id },
        data: { stripeAccountId: accountId },
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${appUrl}/creator/settings?stripe=refresh`,
      return_url: `${appUrl}/creator/settings?stripe=success`,
      type: "account_onboarding",
    });

    return Response.json({ url: accountLink.url });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Erreur Stripe" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireCreator();
    const profile = await db.creatorProfile.findUnique({
      where: { userId: user.id },
    });
    if (!profile?.stripeAccountId) {
      return Response.json({ connected: false });
    }

    const account = await stripe.accounts.retrieve(profile.stripeAccountId);
    const onboarded = account.charges_enabled && account.details_submitted;

    if (onboarded && !profile.stripeOnboarded) {
      await db.creatorProfile.update({
        where: { id: profile.id },
        data: { stripeOnboarded: true },
      });
    }

    return Response.json({ connected: onboarded, account: { id: account.id } });
  } catch {
    return Response.json({ error: "Erreur" }, { status: 500 });
  }
}
