"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";

interface Props {
  spaceId: string;
  slug: string;
  isFree: boolean;
  price: number;
}

export function EnrollButton({ spaceId, slug, isFree }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleEnroll() {
    setLoading(true);

    if (isFree) {
      // Inscription directe via l'API progress (enrollment gratuit)
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });

      if (res.ok) {
        router.push(`/spaces/${slug}`);
        router.refresh();
      }
    } else {
      // Redirection vers Stripe Checkout
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    }

    setLoading(false);
  }

  return (
    <Button
      onClick={handleEnroll}
      disabled={loading}
      className="w-full bg-violet-600 hover:bg-violet-500"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          {isFree ? "S'inscrire gratuitement" : "Acheter l'accès"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </>
      )}
    </Button>
  );
}
