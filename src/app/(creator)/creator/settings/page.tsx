import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { StripeConnectButton } from "@/components/creator/StripeConnectButton";
import { CheckCircle, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireCreator();
  const profile = await db.creatorProfile.findUnique({
    where: { userId: user.id },
  });

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-black mb-8">Paramètres</h1>

      {/* Profil */}
      <section className="mb-8">
        <h2 className="text-lg font-bold mb-4">Profil créateur</h2>
        <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-white/40">Nom</span>
            <span>{user.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/40">Email</span>
            <span>{user.email}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/40">Commission</span>
            <span className="text-violet-400">
              {((profile?.commissionRate ?? 0.15) * 100).toFixed(0)}%{" "}
              {profile?.isFounder && "(Fondateur)"}
            </span>
          </div>
        </div>
      </section>

      {/* Stripe Connect */}
      <section>
        <h2 className="text-lg font-bold mb-2">Paiements Stripe</h2>
        <p className="text-white/40 text-sm mb-4">
          Connectez votre compte Stripe pour recevoir les paiements directement.
        </p>

        <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
          {profile?.stripeOnboarded ? (
            <div className="flex items-center gap-2 text-green-400">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Stripe Connect activé</span>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 text-yellow-400 mb-4">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">Vous devez connecter Stripe pour recevoir les paiements</span>
              </div>
              <StripeConnectButton />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
